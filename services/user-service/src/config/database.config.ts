import { TypeOrmModuleOptions } from '@nestjs/typeorm';
import { User } from '@modules/users/entities/user.entity';
import { Role } from '@modules/roles/entities/role.entity';
import { Permission } from '@modules/permissions/entities/permission.entity';
import { UserRole } from '@modules/roles/entities/user-role.entity';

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
  entities: [User, Role, Permission, UserRole],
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
