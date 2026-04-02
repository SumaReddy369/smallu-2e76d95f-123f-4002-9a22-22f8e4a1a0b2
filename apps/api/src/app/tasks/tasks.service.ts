import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  AuditAction,
  AuditResource,
  Permission,
  TASK_CATEGORIES,
  TASK_PRIORITIES,
  TASK_STATUSES,
  TaskCategory,
  TaskPriority,
  TaskStatus,
} from '@smallu/data';
import type { ReminderDto, TaskStatsDto } from '@smallu/data';
import type { CreateTaskBody, UpdateTaskBody } from './tasks.dto';
import { In, Repository } from 'typeorm';
import { AuditService } from '../audit/audit.service';
import { Task } from '../entities/task.entity';
import { RbacService } from '../rbac/rbac.service';

@Injectable()
export class TasksService {
  constructor(
    @InjectRepository(Task)
    private readonly tasks: Repository<Task>,
    private readonly rbac: RbacService,
    private readonly audit: AuditService,
  ) {}

  async create(userId: string, dto: CreateTaskBody) {
    const can = await this.rbac.can(
      userId,
      dto.organizationId,
      Permission.CREATE_TASK,
    );
    if (!can) throw new ForbiddenException('Cannot create task in this organization');

    const last = await this.tasks.findOne({
      where: { organizationId: dto.organizationId },
      order: { sortOrder: 'DESC' },
    });
    const sortOrder = (last?.sortOrder ?? 0) + 1;

    const task = this.tasks.create({
      title: dto.title,
      description: dto.description ?? null,
      category: (dto.category ?? 'WORK') as TaskCategory,
      status: (dto.status ?? 'TODO') as TaskStatus,
      priority: (dto.priority ?? 'MEDIUM') as TaskPriority,
      dueDate: dto.dueDate ?? null,
      sortOrder,
      organizationId: dto.organizationId,
      createdById: userId,
    });
    const saved = await this.tasks.save(task);
    await this.audit.log(userId, AuditAction.CREATE, AuditResource.TASK, saved.id, {
      organizationId: dto.organizationId,
    });
    return this.findOneDto(userId, saved.id);
  }

  async findAllForUser(userId: string) {
    const visible = await this.rbac.getVisibleOrganizationIds(userId);
    if (visible.length === 0) return [];

    const list = await this.tasks.find({
      where: { organizationId: In(visible) },
      relations: ['organization', 'createdBy'],
      order: { organizationId: 'ASC', sortOrder: 'ASC', createdAt: 'ASC' },
    });

    await this.audit.log(userId, AuditAction.READ, AuditResource.TASK, null, {
      scope: 'list',
      count: list.length,
    });

    return list.map((t) => this.toDto(t));
  }

  async update(userId: string, id: string, dto: UpdateTaskBody) {
    const task = await this.tasks.findOne({
      where: { id },
      relations: ['organization', 'createdBy'],
    });
    if (!task) throw new NotFoundException('Task not found');

    const visible = await this.rbac.getVisibleOrganizationIds(userId);
    if (!visible.includes(task.organizationId)) {
      throw new ForbiddenException('Task not visible');
    }

    const can = await this.rbac.can(
      userId,
      task.organizationId,
      Permission.UPDATE_TASK,
    );
    if (!can) throw new ForbiddenException('Cannot update task');

    if (dto.title !== undefined) task.title = dto.title;
    if (dto.description !== undefined) task.description = dto.description ?? null;
    if (dto.category !== undefined) task.category = dto.category;
    if (dto.status !== undefined) task.status = dto.status;
    if (dto.sortOrder !== undefined) task.sortOrder = dto.sortOrder;
    if (dto.priority !== undefined) task.priority = dto.priority;
    if (dto.dueDate !== undefined) task.dueDate = dto.dueDate ?? null;

    await this.tasks.save(task);
    await this.audit.log(userId, AuditAction.UPDATE, AuditResource.TASK, id, {
      changes: dto,
    });
    return this.toDto(
      (await this.tasks.findOne({
        where: { id },
        relations: ['organization', 'createdBy'],
      }))!,
    );
  }

  async remove(userId: string, id: string) {
    const task = await this.tasks.findOne({ where: { id } });
    if (!task) throw new NotFoundException('Task not found');

    const visible = await this.rbac.getVisibleOrganizationIds(userId);
    if (!visible.includes(task.organizationId)) {
      throw new ForbiddenException('Task not visible');
    }

    const can = await this.rbac.can(
      userId,
      task.organizationId,
      Permission.DELETE_TASK,
    );
    if (!can) throw new ForbiddenException('Cannot delete task');

    await this.tasks.remove(task);
    await this.audit.log(userId, AuditAction.DELETE, AuditResource.TASK, id, {
      organizationId: task.organizationId,
    });
    return { ok: true };
  }

  private async findOneDto(userId: string, id: string) {
    const task = await this.tasks.findOne({
      where: { id },
      relations: ['organization', 'createdBy'],
    });
    if (!task) throw new NotFoundException('Task not found');
    const visible = await this.rbac.getVisibleOrganizationIds(userId);
    if (!visible.includes(task.organizationId)) {
      throw new ForbiddenException('Task not visible');
    }
    return this.toDto(task);
  }

  async stats(userId: string): Promise<TaskStatsDto> {
    const visible = await this.rbac.getVisibleOrganizationIds(userId);
    if (visible.length === 0) {
      return {
        total: 0,
        byStatus: Object.fromEntries(TASK_STATUSES.map((s) => [s, 0])) as Record<TaskStatus, number>,
        byCategory: Object.fromEntries(TASK_CATEGORIES.map((c) => [c, 0])) as Record<TaskCategory, number>,
        byPriority: Object.fromEntries(TASK_PRIORITIES.map((p) => [p, 0])) as Record<TaskPriority, number>,
        overdue: 0,
        dueWithin24h: 0,
        completionRate: 0,
      };
    }

    const list = await this.tasks.find({ where: { organizationId: In(visible) } });
    const now = new Date();
    const in24h = new Date(now.getTime() + 24 * 60 * 60 * 1000);

    const byStatus = Object.fromEntries(TASK_STATUSES.map((s) => [s, 0])) as Record<TaskStatus, number>;
    const byCategory = Object.fromEntries(TASK_CATEGORIES.map((c) => [c, 0])) as Record<TaskCategory, number>;
    const byPriority = Object.fromEntries(TASK_PRIORITIES.map((p) => [p, 0])) as Record<TaskPriority, number>;
    let overdue = 0;
    let dueWithin24h = 0;

    for (const t of list) {
      byStatus[t.status]++;
      byCategory[t.category]++;
      byPriority[t.priority ?? 'MEDIUM']++;
      if (t.dueDate && t.status !== 'DONE') {
        const due = new Date(t.dueDate);
        if (due < now) overdue++;
        else if (due <= in24h) dueWithin24h++;
      }
    }

    const done = list.filter((t) => t.status === 'DONE').length;
    const completionRate = list.length > 0 ? Math.round((done / list.length) * 100) : 0;

    return { total: list.length, byStatus, byCategory, byPriority, overdue, dueWithin24h, completionRate };
  }

  async reminders(userId: string): Promise<ReminderDto[]> {
    const visible = await this.rbac.getVisibleOrganizationIds(userId);
    if (visible.length === 0) return [];

    const list = await this.tasks.find({
      where: { organizationId: In(visible) },
      relations: ['organization'],
    });

    const now = new Date();
    const in48h = new Date(now.getTime() + 48 * 60 * 60 * 1000);
    const upcoming = list.filter(
      (t) => t.dueDate && t.status !== 'DONE' && new Date(t.dueDate) <= in48h,
    );

    const priorityRank: Record<string, number> = { URGENT: 4, HIGH: 3, MEDIUM: 2, LOW: 1 };
    upcoming.sort((a, b) => {
      const da = new Date(a.dueDate!).getTime();
      const db = new Date(b.dueDate!).getTime();
      if (da !== db) return da - db;
      return (priorityRank[b.priority] ?? 0) - (priorityRank[a.priority] ?? 0);
    });

    return upcoming.map((t) => ({
      id: t.id,
      title: t.title,
      priority: t.priority,
      dueDate: t.dueDate!,
      status: t.status,
      organizationName: t.organization?.name ?? '',
      isOverdue: new Date(t.dueDate!) < now,
    }));
  }

  private toDto(t: Task) {
    return {
      id: t.id,
      title: t.title,
      description: t.description,
      category: t.category,
      status: t.status,
      priority: t.priority ?? 'MEDIUM',
      dueDate: t.dueDate ?? null,
      sortOrder: t.sortOrder,
      organizationId: t.organizationId,
      organizationName: t.organization?.name ?? '',
      createdById: t.createdById,
      createdAt: t.createdAt.toISOString(),
      updatedAt: t.updatedAt.toISOString(),
    };
  }
}
