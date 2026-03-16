import { Injectable, UnauthorizedException, BadRequestException, ConflictException, Inject, Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, LessThan } from 'typeorm';
import { ConfigService } from '@nestjs/config';
import { HttpService } from '@nestjs/axios';
import * as speakeasy from 'speakeasy';
import * as QRCode from 'qrcode';
import * as Redis from 'ioredis';

import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { MfaVerifyDto } from './dto/mfa-verify.dto';
import { RefreshToken } from './entities/refresh-token.entity';
import { MfaSecret } from './entities/mfa-secret.entity';
import { LoginAttempt } from './entities/login-attempt.entity';
import { JwtPayload } from './interfaces/jwt-payload.interface';
import { TokenResponse } from './interfaces/token-response.interface';
import { EncryptionUtil } from '@common/utils/encryption.util';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private jwtService: JwtService,
    private configService: ConfigService,
    private httpService: HttpService,
    @InjectRepository(RefreshToken)
    private refreshTokenRepository: Repository<RefreshToken>,
    @InjectRepository(MfaSecret)
    private mfaSecretRepository: Repository<MfaSecret>,
    @InjectRepository(LoginAttempt)
    private loginAttemptRepository: Repository<LoginAttempt>,
    @Inject('REDIS_CLIENT')
    private redisClient: Redis.Redis,
  ) {}

  async login(loginDto: LoginDto, ipAddress: string): Promise<TokenResponse> {
    const { email, password } = loginDto;
    this.logger.log(`Login attempt for email: ${email}`);

    // Check rate limiting
    await this.checkRateLimit(email, ipAddress);

    // In a real scenario, fetch user from User Service
    // For this scaffold, we'll simulate user validation
    const user = await this.validateUser(email, password);

    if (!user) {
      await this.recordFailedLoginAttempt(email, ipAddress, 'Invalid credentials');
      throw new UnauthorizedException('Invalid email or password');
    }

    this.logger.log(`User validated: ${JSON.stringify(user)}`);
    await this.recordSuccessfulLoginAttempt(email, ipAddress);

    // Generate tokens
    const accessToken = this.generateAccessToken(user);
    const refreshToken = this.generateRefreshToken(user);
    
    this.logger.log(`Access token generated: ${accessToken.substring(0, 30)}...`);

    // Store refresh token
    await this.storeRefreshToken(user.id, refreshToken, ipAddress);

    return {
      accessToken,
      refreshToken,
      expiresIn: this.getAccessTokenExpiration(),
      tokenType: 'Bearer',
    };
  }

  async register(registerDto: RegisterDto): Promise<{ message: string }> {
    const { email, password, firstName, lastName } = registerDto;

    // Check if user already exists (in real scenario, call User Service)
    const existingUser = await this.getUserByEmail(email);
    if (existingUser) {
      throw new ConflictException('User with this email already exists');
    }

    // Hash password
    const passwordHash = await EncryptionUtil.hashPassword(password);

    // Create user (in real scenario, emit event to User Service)
    const user = {
      id: 'user-' + Date.now(), // Placeholder
      email,
      firstName,
      lastName,
      passwordHash,
      mfaEnabled: false,
      isActive: true,
    };

    // Emit auth.user.registered event
    this.emitEvent('auth.user.registered', user);

    this.logger.log(`User registered: ${email}`);

    return { message: 'User registered successfully' };
  }

  async refresh(refreshToken: string): Promise<TokenResponse> {
    try {
      const payload = this.jwtService.verify(refreshToken) as JwtPayload;

      // Verify refresh token is not revoked
      const storedToken = await this.refreshTokenRepository.findOne({
        where: { userId: payload.sub, isRevoked: false },
      });

      if (!storedToken) {
        throw new UnauthorizedException('Invalid refresh token');
      }

      const hashedToken = EncryptionUtil.hashToken(refreshToken);
      if (storedToken.tokenHash !== hashedToken) {
        throw new UnauthorizedException('Invalid refresh token');
      }

      // Generate new tokens
      const newAccessToken = this.generateAccessToken({ id: payload.sub, email: payload.email });
      const newRefreshToken = this.generateRefreshToken({ id: payload.sub, email: payload.email });

      // Mark old token as replaced
      storedToken.replacedBy = 'new-token-id';
      await this.refreshTokenRepository.save(storedToken);

      // Store new refresh token
      await this.storeRefreshToken(payload.sub, newRefreshToken, storedToken.deviceInfo?.ip || '');

      return {
        accessToken: newAccessToken,
        refreshToken: newRefreshToken,
        expiresIn: this.getAccessTokenExpiration(),
        tokenType: 'Bearer',
      };
    } catch (error) {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }
  }

  async logout(userId: string, refreshToken?: string): Promise<{ message: string }> {
    if (refreshToken) {
      await this.revokeRefreshToken(userId, refreshToken);
    }

    // Emit auth.user.logged_out event
    this.emitEvent('auth.user.logged_out', { userId });

    this.logger.log(`User logged out: ${userId}`);

    return { message: 'Logged out successfully' };
  }

  async setupMfa(userId: string, deviceName?: string): Promise<{ secret: string; qrCode: string; backupCodes: string[] }> {
    // Check if MFA already setup
    const existingSecret = await this.mfaSecretRepository.findOne({
      where: { userId, isVerified: true },
    });

    if (existingSecret) {
      throw new BadRequestException('MFA already enabled for this user');
    }

    // Generate TOTP secret
    const secret = speakeasy.generateSecret({
      name: `${this.configService.get('MFA_ISSUER')} (${userId})`,
      issuer: this.configService.get('MFA_ISSUER'),
      length: 32,
    });

    // Generate backup codes
    const backupCodes = Array.from({ length: 10 }, () =>
      EncryptionUtil.generateRandomToken(4),
    );

    // Hash backup codes
    const hashedBackupCodes = await Promise.all(
      backupCodes.map((code) => EncryptionUtil.hashPassword(code)),
    );

    // Generate QR code
    const qrCode = await QRCode.toDataURL(secret.otpauth_url || '');

    // Store MFA secret (unverified)
    const mfaSecret = this.mfaSecretRepository.create({
      userId,
      secret: secret.base32,
      backupCodes: hashedBackupCodes,
      isVerified: false,
    });

    await this.mfaSecretRepository.save(mfaSecret);

    return {
      secret: secret.base32,
      qrCode,
      backupCodes,
    };
  }

  async verifyMfa(userId: string, verifyDto: MfaVerifyDto): Promise<{ message: string }> {
    const { code } = verifyDto;

    const mfaSecret = await this.mfaSecretRepository.findOne({
      where: { userId, isVerified: false },
    });

    if (!mfaSecret) {
      throw new BadRequestException('MFA setup not found or already verified');
    }

    // Verify TOTP code
    const isValid = speakeasy.totp.verify({
      secret: mfaSecret.secret,
      encoding: 'base32',
      token: code,
      window: 2,
    });

    if (!isValid) {
      throw new UnauthorizedException('Invalid MFA code');
    }

    // Mark MFA as verified
    mfaSecret.isVerified = true;
    await this.mfaSecretRepository.save(mfaSecret);

    // Emit auth.mfa.enabled event
    this.emitEvent('auth.mfa.enabled', { userId });

    this.logger.log(`MFA enabled for user: ${userId}`);

    return { message: 'MFA enabled successfully' };
  }

  async disableMfa(userId: string, mfaCode: string): Promise<{ message: string }> {
    const mfaSecret = await this.mfaSecretRepository.findOne({
      where: { userId, isVerified: true },
    });

    if (!mfaSecret) {
      throw new BadRequestException('MFA not enabled for this user');
    }

    // Verify TOTP code
    const isValid = speakeasy.totp.verify({
      secret: mfaSecret.secret,
      encoding: 'base32',
      token: mfaCode,
      window: 2,
    });

    if (!isValid) {
      throw new UnauthorizedException('Invalid MFA code');
    }

    await this.mfaSecretRepository.remove(mfaSecret);

    this.logger.log(`MFA disabled for user: ${userId}`);

    return { message: 'MFA disabled successfully' };
  }

  async getSessions(userId: string): Promise<RefreshToken[]> {
    return this.refreshTokenRepository.find({
      where: { userId, isRevoked: false },
    });
  }

  async revokeSession(userId: string, sessionId: string): Promise<{ message: string }> {
    const session = await this.refreshTokenRepository.findOne({
      where: { id: sessionId, userId },
    });

    if (!session) {
      throw new BadRequestException('Session not found');
    }

    session.isRevoked = true;
    session.revokedAt = new Date();
    await this.refreshTokenRepository.save(session);

    // Emit auth.session.revoked event
    this.emitEvent('auth.session.revoked', { userId, sessionId });

    return { message: 'Session revoked successfully' };
  }

  async revokeAllSessions(userId: string): Promise<{ message: string }> {
    await this.refreshTokenRepository.update(
      { userId, isRevoked: false },
      { isRevoked: true, revokedAt: new Date() },
    );

    this.logger.log(`All sessions revoked for user: ${userId}`);

    return { message: 'All sessions revoked successfully' };
  }

  async validateSession(token: string): Promise<{ isAuthenticated: boolean; user?: any }> {
    try {
      this.logger.log(`Validating token: ${token.substring(0, 20)}...`);
      
      // Use JwtService to verify token (uses configured JWT_ACCESS_SECRET)
      const payload = this.jwtService.verify(token) as JwtPayload;
      this.logger.log(`Token verified successfully. Payload:`, payload);

      // Get user details from user-service
      const user = await this.getUserById(payload.sub);
      this.logger.log(`User fetched from service:`, user);

      if (!user) {
        this.logger.warn(`User not found for ID: ${payload.sub}`);
        return { isAuthenticated: false };
      }

      return {
        isAuthenticated: true,
        user: {
          id: user.id,
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName,
        },
      };
    } catch (error) {
      const errorMsg = (error instanceof Error) ? error.message : String(error);
      this.logger.error(`Session validation error: ${errorMsg}`, error);
      return { isAuthenticated: false };
    }
  }

  // Private helper methods

  private async validateUser(email: string, password: string): Promise<any> {
    try {
      const userServiceUrl = this.configService.get<string>(
        'USER_SERVICE_URL',
        'http://localhost:3002',
      );

      // Call user-service to get user by email
      const response = await this.httpService
        .get(`${userServiceUrl}/api/v1/users`, {
          params: { search: email },
        })
        .toPromise();

      if (!response?.data?.data || response.data.data.length === 0) {
        return null;
      }

      // Find user with matching email
      const user = response.data.data.find(
        (u: any) => u.email.toLowerCase() === email.toLowerCase(),
      );

      if (!user) {
        return null;
      }

      // For now, validate password against a password hash stored in auth DB
      // In production, store password hash when user is created via register endpoint
      // For testing: accept any password for now (remove this in production!)
      if (process.env.NODE_ENV !== 'production') {
        // Dev mode: just accept the user exists
        // IMPORTANT: Use user.id (the UUID from user-service), not authId
        // user.id is the primary key that user-service expects for lookups
        const userId = user.id;
        if (!userId) {
          this.logger.error('User object missing ID field:', user);
          return null;
        }
        this.logger.log(`Dev mode: User validated - id: ${userId}, authId: ${user.authId}, email: ${user.email}`);
        return { 
          id: userId,  // This is the user.id from user-service (UUID)
          email: user.email, 
          mfaEnabled: false 
        };
      }

      // Production: implement proper password verification
      return null;
    } catch (error) {
      const errorMsg = (error instanceof Error) ? error.message : String(error);
      this.logger.error(`Error validating user: ${errorMsg}`);
      return null;
    }
  }

  private async getUserByEmail(email: string): Promise<any> {
    // Placeholder
    return null;
  }

  private async getUserById(userId: string): Promise<any> {
    try {
      const userServiceUrl = this.configService.get<string>(
        'USER_SERVICE_URL',
        'http://localhost:3002',
      );

      this.logger.log(`Fetching user from service: ${userServiceUrl}/api/v1/users/${userId}`);
      const response = await this.httpService
        .get(`${userServiceUrl}/api/v1/users/${userId}`)
        .toPromise();

      this.logger.log(`User service response:`, response?.data);
      return response?.data || null;
    } catch (error) {
      const errorMsg = (error instanceof Error) ? error.message : String(error);
      this.logger.error(`Error fetching user by id: ${errorMsg}`);
      // Try alternative endpoint structure if first attempt fails
      return null;
    }
  }

  private async checkRateLimit(email: string, ipAddress: string): Promise<void> {
    const key = `login_attempts:${email}:${ipAddress}`;
    const attempts = await this.redisClient.incr(key);

    if (attempts === 1) {
      await this.redisClient.expire(key, 60); // 1 minute window
    }

    const maxAttempts = this.configService.get<number>('MAX_LOGIN_ATTEMPTS', 5);
    if (attempts > maxAttempts) {
      throw new UnauthorizedException('Too many login attempts. Please try again later.');
    }
  }

  private async recordFailedLoginAttempt(
    email: string,
    ipAddress: string,
    reason: string,
  ): Promise<void> {
    const attempt = this.loginAttemptRepository.create({
      email,
      ipAddress,
      attemptedAt: new Date(),
      wasSuccessful: false,
      failureReason: reason,
    });

    await this.loginAttemptRepository.save(attempt);
  }

  private async recordSuccessfulLoginAttempt(email: string, ipAddress: string): Promise<void> {
    const attempt = this.loginAttemptRepository.create({
      email,
      ipAddress,
      attemptedAt: new Date(),
      wasSuccessful: true,
    });

    await this.loginAttemptRepository.save(attempt);

    // Clear rate limiting key
    const key = `login_attempts:${email}:${ipAddress}`;
    await this.redisClient.del(key);
  }

  private generateAccessToken(user: any): string {
    const payload: JwtPayload = {
      sub: user.id,
      email: user.email,
      iat: Math.floor(Date.now() / 1000),
      exp: Math.floor(Date.now() / 1000) + 900, // 15 minutes
      iss: this.configService.get('JWT_ISSUER', 'edu-platform-auth'),
      mfaEnabled: user.mfaEnabled || false,
    };

    return this.jwtService.sign(payload);
  }

  private generateRefreshToken(user: any): string {
    const payload: JwtPayload = {
      sub: user.id,
      email: user.email,
      iat: Math.floor(Date.now() / 1000),
      exp: Math.floor(Date.now() / 1000) + 604800, // 7 days
      iss: this.configService.get('JWT_ISSUER', 'edu-platform-auth'),
    };

    return this.jwtService.sign(payload);
  }

  private getAccessTokenExpiration(): number {
    // Returns expiration time in seconds (15 minutes)
    return 900;
  }

  private async storeRefreshToken(
    userId: string,
    token: string,
    ipAddress: string,
  ): Promise<void> {
    const hashedToken = EncryptionUtil.hashToken(token);
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days

    const refreshToken = this.refreshTokenRepository.create({
      userId,
      tokenHash: hashedToken,
      deviceInfo: {
        ip: ipAddress,
      },
      expiresAt,
    });

    await this.refreshTokenRepository.save(refreshToken);
  }

  private async revokeRefreshToken(userId: string, token: string): Promise<void> {
    const hashedToken = EncryptionUtil.hashToken(token);

    await this.refreshTokenRepository.update(
      { userId, tokenHash: hashedToken },
      { isRevoked: true, revokedAt: new Date() },
    );
  }

  private emitEvent(eventName: string, data: any): void {
    // Placeholder for RabbitMQ event emission
    this.logger.log(`Event emitted: ${eventName}`, data);
  }
}
