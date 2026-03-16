import { Entity, Column, PrimaryGeneratedColumn, CreateDateColumn, Index } from 'typeorm';

@Entity('mfa_secrets')
@Index(['userId'])
export class MfaSecret {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column('uuid', { unique: true })
  userId!: string;

  @Column('text')
  secret!: string;

  @Column('text', { array: true })
  backupCodes!: string[];

  @Column('boolean', { default: false })
  isVerified!: boolean;

  @CreateDateColumn()
  createdAt!: Date;
}
