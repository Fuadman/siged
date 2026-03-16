import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  Index,
  OneToMany,
  ManyToMany,
  JoinTable,
} from 'typeorm';
import { Permission } from '@modules/permissions/entities/permission.entity';
import { UserRole } from './user-role.entity';

@Entity('roles')
@Index(['name', 'institutionId'], { unique: true })
export class Role {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column('varchar')
  name!: string;

  @Column('varchar')
  description!: string;

  @Column('boolean', { default: false })
  isSystem!: boolean;

  @Column('uuid', { nullable: true })
  institutionId!: string;

  @Column('uuid', { nullable: true })
  parentRoleId!: string;

  @CreateDateColumn()
  createdAt!: Date;

  // Relaciones
  @ManyToMany(() => Permission, (permission) => permission.roles)
  @JoinTable({
    name: 'role_permissions',
    joinColumn: { name: 'role_id' },
    inverseJoinColumn: { name: 'permission_id' },
  })
  permissions!: Permission[];

  @OneToMany(() => UserRole, (userRole) => userRole.role, { cascade: true })
  userRoles!: UserRole[];

  // Helper method para verificar si un rol es editable
  get isEditable(): boolean {
    return !this.isSystem;
  }
}
