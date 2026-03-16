import { MigrationInterface, QueryRunner, Table, TableIndex } from 'typeorm';

export class CreateAuthTables1704067200000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Create refresh_tokens table
    await queryRunner.createTable(
      new Table({
        name: 'refresh_tokens',
        columns: [
          {
            name: 'id',
            type: 'uuid',
            isPrimary: true,
            default: 'gen_random_uuid()',
          },
          {
            name: 'userId',
            type: 'uuid',
            isNullable: false,
          },
          {
            name: 'tokenHash',
            type: 'text',
            isNullable: false,
          },
          {
            name: 'deviceInfo',
            type: 'jsonb',
            isNullable: true,
          },
          {
            name: 'createdAt',
            type: 'timestamp',
            default: 'now()',
          },
          {
            name: 'expiresAt',
            type: 'timestamp',
            isNullable: false,
          },
          {
            name: 'revokedAt',
            type: 'timestamp',
            isNullable: true,
          },
          {
            name: 'replacedBy',
            type: 'uuid',
            isNullable: true,
          },
          {
            name: 'isRevoked',
            type: 'boolean',
            default: false,
          },
        ],
      }),
    );

    await queryRunner.createIndex(
      'refresh_tokens',
      new TableIndex({
        name: 'IDX_refresh_tokens_userId_isRevoked',
        columnNames: ['userId', 'isRevoked'],
      }),
    );

    await queryRunner.createIndex(
      'refresh_tokens',
      new TableIndex({
        name: 'IDX_refresh_tokens_userId_expiresAt',
        columnNames: ['userId', 'expiresAt'],
      }),
    );

    // Create mfa_secrets table
    await queryRunner.createTable(
      new Table({
        name: 'mfa_secrets',
        columns: [
          {
            name: 'id',
            type: 'uuid',
            isPrimary: true,
            default: 'gen_random_uuid()',
          },
          {
            name: 'userId',
            type: 'uuid',
            isNullable: false,
            isUnique: true,
          },
          {
            name: 'secret',
            type: 'text',
            isNullable: false,
          },
          {
            name: 'backupCodes',
            type: 'text',
            isArray: true,
            isNullable: false,
          },
          {
            name: 'isVerified',
            type: 'boolean',
            default: false,
          },
          {
            name: 'createdAt',
            type: 'timestamp',
            default: 'now()',
          },
        ],
      }),
    );

    await queryRunner.createIndex(
      'mfa_secrets',
      new TableIndex({
        name: 'IDX_mfa_secrets_userId',
        columnNames: ['userId'],
      }),
    );

    // Create login_attempts table
    await queryRunner.createTable(
      new Table({
        name: 'login_attempts',
        columns: [
          {
            name: 'id',
            type: 'uuid',
            isPrimary: true,
            default: 'gen_random_uuid()',
          },
          {
            name: 'email',
            type: 'varchar',
            isNullable: false,
          },
          {
            name: 'ipAddress',
            type: 'varchar',
            isNullable: false,
          },
          {
            name: 'attemptedAt',
            type: 'timestamp',
            default: 'now()',
          },
          {
            name: 'wasSuccessful',
            type: 'boolean',
            isNullable: false,
          },
          {
            name: 'failureReason',
            type: 'varchar',
            isNullable: true,
          },
        ],
      }),
    );

    await queryRunner.createIndex(
      'login_attempts',
      new TableIndex({
        name: 'IDX_login_attempts_email_attemptedAt',
        columnNames: ['email', 'attemptedAt'],
      }),
    );

    await queryRunner.createIndex(
      'login_attempts',
      new TableIndex({
        name: 'IDX_login_attempts_ipAddress_attemptedAt',
        columnNames: ['ipAddress', 'attemptedAt'],
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropTable('login_attempts');
    await queryRunner.dropTable('mfa_secrets');
    await queryRunner.dropTable('refresh_tokens');
  }
}
