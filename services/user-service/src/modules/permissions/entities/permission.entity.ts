import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  Index,
  ManyToMany,
  CreateDateColumn,
} from 'typeorm';
import { Role } from '@modules/roles/entities/role.entity';

@Entity('permissions')
@Index(['resource', 'action'], { unique: true })
export class Permission {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column('varchar')
  resource!: string;

  @Column('varchar')
  action!: string;

  @Column('varchar', { nullable: true })
  description!: string;

  @Column('boolean', { default: false })
  isSystem!: boolean;

  @CreateDateColumn()
  createdAt!: Date;

  // Relaciones
  @ManyToMany(() => Role, (role) => role.permissions)
  roles!: Role[];

  // Helper method para obtener permiso en formato "resource:action"
  get permission(): string {
    return `${this.resource}:${this.action}`;
  }

  get isEditable(): boolean {
    return !this.isSystem;
  }
}
