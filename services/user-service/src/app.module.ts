import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import * as Joi from 'joi';
import { getDatabaseConfig } from '@config/database.config';
import { UsersModule } from '@modules/users/users.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: process.env.NODE_ENV === 'test' ? '.env.test' : '.env',
      validationSchema: Joi.object({
        NODE_ENV: Joi.string().valid('development', 'production', 'test').default('development'),
        PORT: Joi.number().default(3002),
        API_PREFIX: Joi.string().default('/api/v1'),
        DB_HOST: Joi.string().default('localhost'),
        DB_PORT: Joi.number().default(5432),
        DB_USERNAME: Joi.string().required(),
        DB_PASSWORD: Joi.string().required(),
        DB_NAME: Joi.string().required(),
        JWT_ACCESS_SECRET: Joi.string().required(),
        RABBITMQ_URL: Joi.string().default('amqp://localhost:5672'),
        AUTH_SERVICE_URL: Joi.string().default('http://localhost:3001'),
      }),
    }),
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) =>
        getDatabaseConfig(
          configService.get<string>('DB_HOST') || 'localhost',
          parseInt(configService.get<string>('DB_PORT') || '5432'),
          configService.get<string>('DB_USERNAME') || 'user_user',
          configService.get<string>('DB_PASSWORD') || 'user_pass',
          configService.get<string>('DB_NAME') || 'user_db',
          configService.get<string>('DB_SSL') === 'true',
        ),
    }),
    UsersModule,
  ],
  controllers: [],
  providers: [],
})
export class AppModule {}
