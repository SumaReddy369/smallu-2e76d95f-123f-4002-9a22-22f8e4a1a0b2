import { Controller, Get, Req } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { RequestUser } from '../auth/jwt.strategy';
import { Organization } from '../entities/organization.entity';
import { RbacService } from '../rbac/rbac.service';

@Controller('organizations')
export class OrganizationsController {
  constructor(
    @InjectRepository(Organization)
    private readonly orgs: Repository<Organization>,
    private readonly rbac: RbacService,
  ) {}

  @Get()
  async list(@Req() req: { user: RequestUser }) {
    const ids = await this.rbac.getVisibleOrganizationIds(req.user.userId);
    if (ids.length === 0) return [];
    const rows = await this.orgs.find({ where: { id: In(ids) } });
    return rows.map((o) => ({
      id: o.id,
      name: o.name,
      parentId: o.parentId,
    }));
  }
}
