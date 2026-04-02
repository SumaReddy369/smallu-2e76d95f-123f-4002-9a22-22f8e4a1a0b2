import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { OrgRole, Permission } from '@smallu/data';
import { hasPermission } from '@smallu/auth';
import { Repository } from 'typeorm';
import { Organization } from '../entities/organization.entity';
import { UserOrganization } from '../entities/user-organization.entity';

@Injectable()
export class RbacService {
  constructor(
    @InjectRepository(Organization)
    private readonly orgRepo: Repository<Organization>,
    @InjectRepository(UserOrganization)
    private readonly membershipRepo: Repository<UserOrganization>,
  ) {}

  async getEffectiveRole(
    userId: string,
    organizationId: string,
  ): Promise<OrgRole | null> {
    const orgs = await this.orgRepo.find();
    const byId = new Map(orgs.map((o) => [o.id, o]));
    let current: string | null = organizationId;
    while (current) {
      const m = await this.membershipRepo.findOne({
        where: { userId, organizationId: current },
      });
      if (m) return m.role;
      const org = byId.get(current);
      current = org?.parentId ?? null;
    }
    return null;
  }

  /** Orgs where the user has any membership, plus all descendants of those orgs. */
  async getVisibleOrganizationIds(userId: string): Promise<string[]> {
    const orgs = await this.orgRepo.find();
    const byParent = new Map<string | null, Organization[]>();
    for (const o of orgs) {
      const k = o.parentId;
      if (!byParent.has(k)) byParent.set(k, []);
      byParent.get(k)!.push(o);
    }
    const roots = await this.membershipRepo.find({ where: { userId } });
    const out = new Set<string>();
    const walk = (id: string) => {
      out.add(id);
      for (const c of byParent.get(id) ?? []) walk(c.id);
    };
    for (const m of roots) walk(m.organizationId);
    return [...out];
  }

  async can(
    userId: string,
    organizationId: string,
    permission: Permission,
  ): Promise<boolean> {
    const role = await this.getEffectiveRole(userId, organizationId);
    if (!role) return false;
    return hasPermission(role, permission);
  }

  /** True if the user may READ_TASK in at least one visible organization. */
  async hasTaskReadInAnyVisibleOrg(userId: string): Promise<boolean> {
    const visible = await this.getVisibleOrganizationIds(userId);
    for (const orgId of visible) {
      if (await this.can(userId, orgId, Permission.READ_TASK)) return true;
    }
    return false;
  }

  /** Owner and Admin may view audit log (VIEWER cannot). */
  async canReadAudit(userId: string): Promise<boolean> {
    const orgs = await this.orgRepo.find();
    for (const o of orgs) {
      const role = await this.getEffectiveRole(userId, o.id);
      if (!role) continue;
      if (hasPermission(role, Permission.VIEW_AUDIT_LOG)) return true;
    }
    return false;
  }

  /** True if user has any of the required roles for the given organization (walks parents). */
  async hasRoleInOrg(
    userId: string,
    organizationId: string,
    ...allowed: OrgRole[]
  ): Promise<boolean> {
    const role = await this.getEffectiveRole(userId, organizationId);
    if (!role) return false;
    return allowed.includes(role);
  }
}
