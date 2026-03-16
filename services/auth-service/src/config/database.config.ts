import { TypeOrmModuleOptions } from '@nestjs/typeorm';
import { RefreshToken } from '@modules/auth/entities/refresh-token.entity';
import { MfaSecret } from '@modules/auth/entities/mfa-secret.entity';
import { LoginAttempt } from '@modules/auth/entities/login-attempt.entity';

export const getDatabaseConfig = (
  host: string,
  port: number,
  username: string,
  password: string,
  database: string,
  ssl: boolean = false,
): TypeOrmModuleOptions => ({
  type: 'postgres',
  host,
  port,
  username,
  password,
  database,
  entities: [RefreshToken, MfaSecret, LoginAttempt],
  synchronize: process.env.NODE_ENV === 'development',
  logging: process.env.NODE_ENV === 'development',
  ssl: ssl ? { rejectUnauthorized: false } : false,
  migrations: ['dist/migrations/*.js'],
  migrationsRun: false,
  poolSize: 10,
  extra: {
    max: 20,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 2000,
  },
});
