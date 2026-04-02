import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { UserOrganization } from './user-organization.entity';
import { Task } from './task.entity';

@Entity('organizations')
export class Organization {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column()
  name!: string;

  /** Null = top-level org; non-null = child (max depth 2 in app validation). */
  @Column({ name: 'parent_id', type: 'varchar', nullable: true })
  parentId!: string | null;

  @ManyToOne(() => Organization, (o) => o.children, { onDelete: 'CASCADE', nullable: true })
  @JoinColumn({ name: 'parent_id' })
  parent!: Organization | null;

  @OneToMany(() => Organization, (o) => o.parent)
  children!: Organization[];

  @OneToMany(() => UserOrganization, (m) => m.organization)
  memberships!: UserOrganization[];

  @OneToMany(() => Task, (t) => t.organization)
  tasks!: Task[];

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt!: Date;
}
