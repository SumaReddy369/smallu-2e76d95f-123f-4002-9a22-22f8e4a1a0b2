import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { permissionsForRole } from '@smallu/auth';
import * as bcrypt from 'bcryptjs';
import { OrgRole, Permission, type SessionDto } from '@smallu/data';
import { In, Repository } from 'typeorm';
import { Organization } from '../entities/organization.entity';
import { User } from '../entities/user.entity';
import { UserOrganization } from '../entities/user-organization.entity';
import { RbacService } from '../rbac/rbac.service';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User)
    private readonly users: Repository<User>,
    @InjectRepository(Organization)
    private readonly orgs: Repository<Organization>,
    @InjectRepository(UserOrganization)
    private readonly memberships: Repository<UserOrganization>,
    private readonly jwt: JwtService,
    private readonly rbac: RbacService,
  ) {}

  async validateUser(email: string, password: string): Promise<User | null> {
    const user = await this.users.findOne({ where: { email: email.toLowerCase() } });
    if (!user) return null;
    const ok = await bcrypt.compare(password, user.passwordHash);
    return ok ? user : null;
  }

  async register(email: string, password: string, organizationName: string) {
    const normalized = email.toLowerCase();
    const existing = await this.users.findOne({ where: { email: normalized } });
    if (existing) throw new ConflictException('Email already registered');

    const passwordHash = await bcrypt.hash(password, 12);
    const user = this.users.create({ email: normalized, passwordHash });
    await this.users.save(user);

    const org = this.orgs.create({
      name: organizationName.trim() || 'My organization',
      parentId: null,
    });
    await this.orgs.save(org);

    await this.memberships.save(
      this.memberships.create({
        userId: user.id,
        organizationId: org.id,
        role: OrgRole.OWNER,
      }),
    );

    return this.issueTokens(user);
  }

  async login(email: string, password: string) {
    const user = await this.validateUser(email, password);
    if (!user) throw new UnauthorizedException('Invalid credentials');
    return this.issueTokens(user);
  }

  async getSession(userId: string): Promise<SessionDto> {
    const user = await this.users.findOne({ where: { id: userId } });
    if (!user) throw new UnauthorizedException();

    const orgIds = await this.rbac.getVisibleOrganizationIds(userId);
    if (orgIds.length === 0) {
      return {
        userId: user.id,
        email: user.email,
        organizations: [],
        capabilities: {
          canViewAudit: false,
          canCreateTask: false,
          canUpdateTask: false,
          canDeleteTask: false,
        },
      };
    }

    const orgRows = await this.orgs.find({ where: { id: In(orgIds) } });
    let canCreateTask = false;
    let canUpdateTask = false;
    let canDeleteTask = false;

    const organizations = await Promise.all(
      orgRows.map(async (o) => {
        const role = await this.rbac.getEffectiveRole(userId, o.id);
        if (!role) {
          return null;
        }
        const permissions = [...permissionsForRole(role)];
        if (permissions.includes(Permission.CREATE_TASK)) canCreateTask = true;
        if (permissions.includes(Permission.UPDATE_TASK)) canUpdateTask = true;
        if (permissions.includes(Permission.DELETE_TASK)) canDeleteTask = true;
        return {
          id: o.id,
          name: o.name,
          parentId: o.parentId,
          role,
          permissions,
        };
      }),
    );

    const canViewAudit = await this.rbac.canReadAudit(userId);

    return {
      userId: user.id,
      email: user.email,
      organizations: organizations.filter((x): x is NonNullable<typeof x> => x !== null),
      capabilities: {
        canViewAudit,
        canCreateTask,
        canUpdateTask,
        canDeleteTask,
      },
    };
  }

  private async issueTokens(user: User) {
    const payload = { sub: user.id, email: user.email };
    const accessToken = await this.jwt.signAsync(payload);
    return {
      accessToken,
      tokenType: 'Bearer' as const,
      expiresIn: 3600 * 8,
      user: { id: user.id, email: user.email },
    };
  }
}
