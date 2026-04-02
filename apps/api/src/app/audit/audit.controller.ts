import { Controller, Get, Req, UseGuards } from '@nestjs/common';
import { Permission } from '@smallu/data';
import type { RequestUser } from '../auth/jwt.strategy';
import { RequirePermissions } from '../rbac/permissions.decorator';
import { PermissionsGuard } from '../rbac/permissions.guard';
import { AuditService } from './audit.service';

@Controller('audit-log')
@UseGuards(PermissionsGuard)
export class AuditController {
  constructor(private readonly audit: AuditService) {}

  @Get()
  @RequirePermissions(Permission.VIEW_AUDIT_LOG)
  list(@Req() req: { user: RequestUser }) {
    return this.audit.listForDisplay(req.user.userId);
  }
}
