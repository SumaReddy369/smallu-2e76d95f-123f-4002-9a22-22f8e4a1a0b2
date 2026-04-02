import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { AuditAction, AuditResource } from '@smallu/data';
import { In, Repository } from 'typeorm';
import { AuditLog } from '../entities/audit-log.entity';
import { Task } from '../entities/task.entity';
import { User } from '../entities/user.entity';
import { RbacService } from '../rbac/rbac.service';

@Injectable()
export class AuditService {
  constructor(
    @InjectRepository(AuditLog)
    private readonly logs: Repository<AuditLog>,
    @InjectRepository(User)
    private readonly users: Repository<User>,
    @InjectRepository(Task)
    private readonly tasks: Repository<Task>,
    private readonly rbac: RbacService,
  ) {}

  async log(
    userId: string,
    action: string,
    resource: AuditResource | string,
    resourceId: string | null,
    metadata?: Record<string, unknown>,
  ): Promise<void> {
    const row = this.logs.create({
      userId,
      action,
      resource: String(resource),
      resourceId,
      metadata: metadata ?? null,
    });
    await this.logs.save(row);
    // eslint-disable-next-line no-console
    console.log(
      `[AUDIT] ${new Date().toISOString()} user=${userId} ${action} ${resource} ${resourceId ?? ''}`,
    );
  }

  async listForDisplay(userId: string) {
    const visible = await this.rbac.getVisibleOrganizationIds(userId);
    const tasksInScope =
      visible.length === 0
        ? []
        : await this.tasks.find({
            where: { organizationId: In(visible) },
            select: ['id'],
          });
    const taskIdSet = new Set(tasksInScope.map((t) => t.id));

    const entries = await this.logs.find({
      order: { createdAt: 'DESC' },
      take: 1000,
    });

    const filtered = entries.filter((e) => {
      const meta = e.metadata as Record<string, unknown> | null | undefined;
      const orgId = meta?.organizationId as string | undefined;
      if (orgId && visible.includes(orgId)) return true;
      if (e.resourceId && taskIdSet.has(e.resourceId)) return true;
      if (
        e.userId === userId &&
        e.action === AuditAction.READ &&
        String(e.resource) === AuditResource.TASK
      ) {
        return true;
      }
      return false;
    });

    const sliced = filtered.slice(0, 500);
    const userIds = [...new Set(sliced.map((e) => e.userId))];
    const users =
      userIds.length === 0
        ? []
        : await this.users.find({ where: { id: In(userIds) } });
    const emailById = new Map(users.map((u) => [u.id, u.email]));

    return sliced.map((e) => ({
      id: e.id,
      userId: e.userId,
      userEmail: emailById.get(e.userId) ?? 'unknown',
      action: e.action,
      resource: e.resource,
      resourceId: e.resourceId,
      metadata: e.metadata,
      createdAt: e.createdAt.toISOString(),
    }));
  }
}
