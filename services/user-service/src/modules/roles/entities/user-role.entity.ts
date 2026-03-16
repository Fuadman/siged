import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
  Unique,
} from 'typeorm';
import { User } from '@modules/users/entities/user.entity';
import { Role } from './role.entity';

@Entity('user_roles')
@Unique(['userId', 'roleId', 'institutionId'])
@Index(['userId'])
@Index(['roleId'])
@Index(['institutionId'])
export class UserRole {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column('uuid')
  userId!: string;

  @Column('uuid')
  roleId!: string;

  @Column('uuid', { nullable: true })
  institutionId!: string;

  @Column('uuid', { nullable: true })
  assignedBy!: string;

  @CreateDateColumn()
  assignedAt!: Date;

  @Column('timestamp', { nullable: true })
  expiresAt!: Date;

  // Relaciones
  @ManyToOne(() => User, (user) => user.userRoles, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user!: User;

  @ManyToOne(() => Role, (role) => role.userRoles)
  @JoinColumn({ name: 'role_id' })
  role!: Role;

  // Helper methods
  get isExpired(): boolean {
    if (!this.expiresAt) return false;
    return new Date() > this.expiresAt;
  }

  get isActive(): boolean {
    return !this.isExpired;
  }
}
