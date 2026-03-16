import { MiddlewareConsumer, Module, NestModule, OnModuleInit } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { PassportModule } from '@nestjs/passport';
import { HttpModule } from '@nestjs/axios';

import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { RefreshToken } from './entities/refresh-token.entity';
import { MfaSecret } from './entities/mfa-secret.entity';
import { LoginAttempt } from './entities/login-attempt.entity';
import { JwtStrategy } from './strategies/jwt.strategy';
import { JwtRefreshStrategy } from './strategies/jwt-refresh.strategy';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { OidcAuthService } from './oidc-auth.service';
import { OidcAuthController } from './oidc-auth.controller';
import { SessionValidationController } from './session-validation.controller';
import { TokenRefreshMiddleware } from './token-refresh.middleware';

@Module({
  imports: [
    TypeOrmModule.forFeature([RefreshToken, MfaSecret, LoginAttempt]),
    PassportModule,
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        secret: configService.get<string>('JWT_ACCESS_SECRET') || 'your-secret-key-min-32-characters-long-for-hs256',
      }),
    }),
    HttpModule,
  ],
  controllers: [AuthController, OidcAuthController, SessionValidationController],
  providers: [AuthService, JwtStrategy, JwtRefreshStrategy, JwtAuthGuard, OidcAuthService],
  exports: [AuthService],
})
export class AuthModule implements OnModuleInit, NestModule {
  constructor(private readonly oidcAuthService: OidcAuthService) {}

  async onModuleInit(): Promise<void> {
    await this.oidcAuthService.init();
  }

  configure(consumer: MiddlewareConsumer): void {
    consumer.apply(TokenRefreshMiddleware).forRoutes('*');
  }
}
