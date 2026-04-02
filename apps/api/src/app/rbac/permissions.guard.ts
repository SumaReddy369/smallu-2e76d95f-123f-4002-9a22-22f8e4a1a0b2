import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Permission } from '@smallu/data';
import { PERMISSIONS_KEY } from '@smallu/auth';
import { Request } from 'express';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Task } from '../entities/task.entity';
import { RbacService } from './rbac.service';
import { RequestUser } from '../auth/jwt.strategy';

/**
 * Resolves organization context from body, query, params.organizationId, or task id (params.id),
 * then checks permissions. For list-style routes without an org, uses aggregate helpers.
 */
@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly rbac: RbacService,
    @InjectRepository(Task)
    private readonly tasks: Repository<Task>,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const required = this.reflector.getAllAndOverride<Permission[]>(
      PERMISSIONS_KEY,
      [context.getHandler(), context.getClass()],
    );
    if (!required?.length) return true;

    const req = context
      .switchToHttp()
      .getRequest<Request & { user?: RequestUser }>();
    const user = req.user;
    if (!user) throw new ForbiddenException('Not authenticated');

    let orgId: string | undefined =
      (req.body as { organizationId?: string })?.organizationId ??
      (req.query as { organizationId?: string })?.organizationId ??
      req.params?.organizationId;

    if (!orgId && req.params?.id) {
      const task = await this.tasks.findOne({ where: { id: req.params.id } });
      if (!task) throw new NotFoundException('Task not found');
      orgId = task.organizationId;
    }

    if (!orgId) {
      if (
        required.length === 1 &&
        required[0] === Permission.READ_TASK
      ) {
        const ok = await this.rbac.hasTaskReadInAnyVisibleOrg(user.userId);
        if (!ok) throw new ForbiddenException('Insufficient permissions');
        return true;
      }
      if (
        required.length === 1 &&
        required[0] === Permission.VIEW_AUDIT_LOG
      ) {
        const ok = await this.rbac.canReadAudit(user.userId);
        if (!ok) throw new ForbiddenException('Insufficient permissions');
        return true;
      }
      throw new ForbiddenException('Organization context required');
    }

    for (const p of required) {
      const ok = await this.rbac.can(user.userId, orgId, p);
      if (!ok) throw new ForbiddenException('Insufficient permissions');
    }
    return true;
  }
}
