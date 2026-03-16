import { Test, TestingModule } from '@nestjs/testing';
import { AuthService } from '@modules/auth/auth.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { RefreshToken } from '@modules/auth/entities/refresh-token.entity';
import { MfaSecret } from '@modules/auth/entities/mfa-secret.entity';
import { LoginAttempt } from '@modules/auth/entities/login-attempt.entity';

describe('AuthService', () => {
  let service: AuthService;
  let mockJwtService: any;
  let mockConfigService: any;
  let mockRefreshTokenRepository: any;
  let mockMfaSecretRepository: any;
  let mockLoginAttemptRepository: any;
  let mockRedisClient: any;

  beforeEach(async () => {
    mockJwtService = {
      sign: jest.fn().mockReturnValue('test-token'),
      verify: jest.fn().mockReturnValue({ sub: 'user-1', email: 'test@example.com' }),
    };

    mockConfigService = {
      get: jest.fn((key) => {
        const config: { [key: string]: string | number } = {
          MAX_LOGIN_ATTEMPTS: 5,
          JWT_ISSUER: 'edu-platform-auth',
          MFA_ISSUER: 'EducationalPlatform',
        };
        return config[key];
      }),
    };

    mockRefreshTokenRepository = {
      create: jest.fn(),
      save: jest.fn(),
      findOne: jest.fn(),
      find: jest.fn(),
      update: jest.fn(),
    };

    mockMfaSecretRepository = {
      create: jest.fn(),
      save: jest.fn(),
      findOne: jest.fn(),
      remove: jest.fn(),
    };

    mockLoginAttemptRepository = {
      create: jest.fn(),
      save: jest.fn(),
    };

    mockRedisClient = {
      incr: jest.fn().mockResolvedValue(1),
      expire: jest.fn(),
      del: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        {
          provide: JwtService,
          useValue: mockJwtService,
        },
        {
          provide: ConfigService,
          useValue: mockConfigService,
        },
        {
          provide: getRepositoryToken(RefreshToken),
          useValue: mockRefreshTokenRepository,
        },
        {
          provide: getRepositoryToken(MfaSecret),
          useValue: mockMfaSecretRepository,
        },
        {
          provide: getRepositoryToken(LoginAttempt),
          useValue: mockLoginAttemptRepository,
        },
        {
          provide: 'REDIS_CLIENT',
          useValue: mockRedisClient,
        },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  describe('register', () => {
    it('should register a new user', async () => {
      const registerDto = {
        email: 'test@example.com',
        password: 'Password123!',
        firstName: 'John',
        lastName: 'Doe',
      };

      const result = await service.register(registerDto);

      expect(result).toEqual({ message: 'User registered successfully' });
    });
  });

  describe('setupMfa', () => {
    it('should setup MFA and return secret and QR code', async () => {
      mockMfaSecretRepository.findOne.mockResolvedValue(null);
      mockMfaSecretRepository.create.mockReturnValue({});

      const result = await service.setupMfa('user-1');

      expect(result).toHaveProperty('secret');
      expect(result).toHaveProperty('qrCode');
      expect(result).toHaveProperty('backupCodes');
      expect(result.backupCodes.length).toBe(10);
    });
  });

  describe('getSessions', () => {
    it('should return user sessions', async () => {
      const mockSessions = [
        {
          id: 'session-1',
          userId: 'user-1',
          isRevoked: false,
        },
      ];

      mockRefreshTokenRepository.find.mockResolvedValue(mockSessions);

      const result = await service.getSessions('user-1');

      expect(result).toEqual(mockSessions);
    });
  });

  describe('logout', () => {
    it('should logout user', async () => {
      const result = await service.logout('user-1');

      expect(result).toEqual({ message: 'Logged out successfully' });
    });
  });
});
