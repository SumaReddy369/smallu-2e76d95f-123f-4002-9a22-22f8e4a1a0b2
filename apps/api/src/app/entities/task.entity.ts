import type { TaskCategory, TaskPriority, TaskStatus } from '@smallu/data';
import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { Organization } from './organization.entity';
import { User } from './user.entity';

@Entity('tasks')
export class Task {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column()
  title!: string;

  @Column({ type: 'text', nullable: true })
  description!: string | null;

  @Column({ type: 'varchar', default: 'WORK' })
  category!: TaskCategory;

  @Column({ type: 'varchar', default: 'TODO' })
  status!: TaskStatus;

  @Column({ type: 'varchar', default: 'MEDIUM' })
  priority!: TaskPriority;

  @Column({ name: 'due_date', type: 'varchar', nullable: true })
  dueDate!: string | null;

  @Column({ name: 'sort_order', type: 'int', default: 0 })
  sortOrder!: number;

  @Column({ name: 'organization_id', type: 'varchar' })
  organizationId!: string;

  @ManyToOne(() => Organization, (o) => o.tasks, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'organization_id' })
  organization!: Organization;

  @Column({ name: 'created_by_id', type: 'varchar' })
  createdById!: string;

  @ManyToOne(() => User, (u) => u.tasksCreated, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'created_by_id' })
  createdBy!: User;

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt!: Date;
}
