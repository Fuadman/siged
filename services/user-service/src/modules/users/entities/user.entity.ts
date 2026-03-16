import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  UpdateDateColumn,
  DeleteDateColumn,
  Index,
  OneToMany,
} from 'typeorm';
import { UserRole } from '@modules/roles/entities/user-role.entity';

@Entity('users')
@Index(['email'])
@Index(['authId'])
@Index(['status'])
export class User {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column('uuid', { unique: true })
  authId!: string;

  @Column('varchar', { unique: true })
  email!: string;

  @Column('varchar')
  firstName!: string;

  @Column('varchar')
  lastName!: string;

  @Column('varchar', { nullable: true })
  phone!: string;

  @Column('varchar', { nullable: true })
  avatarUrl!: string;

  @Column('date', { nullable: true })
  dateOfBirth!: Date;

  @Column('enum', {
    enum: ['active', 'inactive', 'suspended', 'pending'],
    default: 'pending',
  })
  status!: 'active' | 'inactive' | 'suspended' | 'pending';

  @Column('boolean', { default: false })
  emailVerified!: boolean;

  @Column('boolean', { default: false })
  phoneVerified!: boolean;

  @Column('jsonb', {
    default: {
      language: 'es',
      theme: 'light',
      notifications: true,
    },
  })
  preferences!: {
    language?: string;
    theme?: string;
    notifications?: boolean;
    [key: string]: any;
  };

  @Column('timestamp', { nullable: true })
  lastLoginAt!: Date;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;

  @DeleteDateColumn({ nullable: true })
  deletedAt!: Date;

  // Relaciones
  @OneToMany(() => UserRole, (userRole) => userRole.user, { cascade: true })
  userRoles!: UserRole[];

  // Helper methods
  get fullName(): string {
    return `${this.firstName} ${this.lastName}`;
  }

  get isActive(): boolean {
    return this.status === 'active' && !this.deletedAt;
  }
}
