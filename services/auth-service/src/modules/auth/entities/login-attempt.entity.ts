import { Entity, Column, PrimaryGeneratedColumn, CreateDateColumn, Index } from 'typeorm';

@Entity('login_attempts')
@Index(['email', 'attemptedAt'])
@Index(['ipAddress', 'attemptedAt'])
export class LoginAttempt {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column('varchar')
  email!: string;

  @Column('varchar')
  ipAddress!: string;

  @CreateDateColumn()
  attemptedAt!: Date;

  @Column('boolean')
  wasSuccessful!: boolean;

  @Column('varchar', { nullable: true })
  failureReason!: string;
}
