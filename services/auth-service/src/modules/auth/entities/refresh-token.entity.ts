import { Entity, Column, PrimaryGeneratedColumn, CreateDateColumn, UpdateDateColumn, Index } from 'typeorm';

@Entity('refresh_tokens')
@Index(['userId', 'isRevoked'])
@Index(['userId', 'expiresAt'])
export class RefreshToken {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column('uuid')
  userId!: string;

  @Column('text')
  tokenHash!: string;

  @Column('jsonb', { nullable: true })
  deviceInfo!: {
    deviceId?: string;
    userAgent?: string;
    ip?: string;
  };

  @CreateDateColumn()
  createdAt!: Date;

  @Column('timestamp')
  expiresAt!: Date;

  @Column('timestamp', { nullable: true })
  revokedAt!: Date;

  @Column('uuid', { nullable: true })
  replacedBy!: string;

  @Column('boolean', { default: false })
  @Index()
  isRevoked!: boolean;
}
