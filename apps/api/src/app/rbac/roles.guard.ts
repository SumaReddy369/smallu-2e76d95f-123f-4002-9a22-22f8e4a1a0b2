import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { OrgRole } from '@smallu/data';
import { ROLES_KEY } from '@smallu/auth';
import { Request } from 'express';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Task } from '../entities/task.entity';
import { RbacService } from './rbac.service';
import { RequestUser } from '../auth/jwt.strategy';

/** Enforces @RequireRoles() using effective role in the resolved organization. */
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly rbac: RbacService,
    @InjectRepository(Task)
    private readonly tasks: Repository<Task>,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const roles = this.reflector.getAllAndOverride<OrgRole[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!roles?.length) return true;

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
      throw new ForbiddenException('Organization context required for role check');
    }

    const effective = await this.rbac.getEffectiveRole(user.userId, orgId);
    if (!effective || !roles.includes(effective)) {
      throw new ForbiddenException('Insufficient role');
    }
    return true;
  }
}
