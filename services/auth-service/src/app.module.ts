import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import * as Joi from 'joi';
import Redis from 'ioredis';

import { AuthModule } from '@modules/auth/auth.module';
import { HealthModule } from '@modules/health/health.module';
import { getDatabaseConfig } from '@config/database.config';
import { getRedisConfig } from '@config/redis.config';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: process.env.NODE_ENV === 'test' ? '.env.test' : '.env',
      validationSchema: Joi.object({
        NODE_ENV: Joi.string().valid('development', 'production', 'test').default('development'),
        PORT: Joi.number().default(3001),
        API_PREFIX: Joi.string().default('/api/v1'),
        DB_HOST: Joi.string().default('localhost'),
        DB_PORT: Joi.number().default(5432),
        DB_USERNAME: Joi.string().required(),
        DB_PASSWORD: Joi.string().required(),
        DB_NAME: Joi.string().required(),
        REDIS_HOST: Joi.string().default('localhost'),
        REDIS_PORT: Joi.number().default(6379),
        JWT_ACCESS_SECRET: Joi.string().required(),
        JWT_REFRESH_SECRET: Joi.string().required(),
        JWT_ACCESS_EXPIRATION: Joi.string().default('15m'),
        JWT_REFRESH_EXPIRATION: Joi.string().default('7d'),
        JWT_ISSUER: Joi.string().default('edu-platform-auth'),
      }),
    }),
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) =>
        getDatabaseConfig(
          configService.get<string>('DB_HOST') || 'localhost',
          parseInt(configService.get<string>('DB_PORT') || '5433'),
          configService.get<string>('DB_USERNAME') || 'auth_user',
          configService.get<string>('DB_PASSWORD') || 'auth_pass',
          configService.get<string>('DB_NAME') || 'auth_db',
          configService.get<string>('DB_SSL') === 'true',
        ),
    }),
    {
      module: class RedisModule {},
      global: true,
      providers: [
        {
          provide: 'REDIS_CLIENT',
          useFactory: (configService: ConfigService) => {
            return new Redis(
              getRedisConfig(
                configService.get<string>('REDIS_HOST') || 'localhost',
                parseInt(configService.get<string>('REDIS_PORT') || '6379'),
                configService.get<string>('REDIS_PASSWORD') || '',
              ),
            );
          },
          inject: [ConfigService],
        },
      ],
      exports: ['REDIS_CLIENT'],
    },
    AuthModule,
    HealthModule,
  ],
  controllers: [],
  providers: [],
})
export class AppModule {}
