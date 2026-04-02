import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcryptjs';
import { OrgRole } from '@smallu/data';
import { Repository } from 'typeorm';
import { Organization } from '../entities/organization.entity';
import { Task } from '../entities/task.entity';
import { User } from '../entities/user.entity';
import { UserOrganization } from '../entities/user-organization.entity';

@Injectable()
export class SeedService implements OnModuleInit {
  private readonly log = new Logger(SeedService.name);

  constructor(
    @InjectRepository(User) private readonly users: Repository<User>,
    @InjectRepository(Organization)
    private readonly orgs: Repository<Organization>,
    @InjectRepository(UserOrganization)
    private readonly memberships: Repository<UserOrganization>,
    @InjectRepository(Task) private readonly tasks: Repository<Task>,
  ) {}

  async onModuleInit(): Promise<void> {
    const count = await this.users.count();
    if (count > 0) return;

    this.log.log('Seeding demo users and organizations…');

    const hash = await bcrypt.hash('password123', 10);

    const acme = this.orgs.create({ name: 'Acme Corp', parentId: null });
    await this.orgs.save(acme);

    const eng = this.orgs.create({ name: 'Engineering', parentId: acme.id });
    await this.orgs.save(eng);

    const owner = this.users.create({
      email: 'owner@demo.local',
      passwordHash: hash,
    });
    const admin = this.users.create({
      email: 'admin@demo.local',
      passwordHash: hash,
    });
    const viewer = this.users.create({
      email: 'viewer@demo.local',
      passwordHash: hash,
    });
    await this.users.save([owner, admin, viewer]);

    await this.memberships.save([
      this.memberships.create({
        userId: owner.id,
        organizationId: acme.id,
        role: OrgRole.OWNER,
      }),
      this.memberships.create({
        userId: admin.id,
        organizationId: eng.id,
        role: OrgRole.ADMIN,
      }),
      this.memberships.create({
        userId: viewer.id,
        organizationId: eng.id,
        role: OrgRole.VIEWER,
      }),
    ]);

    const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    const nextWeek = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

    await this.tasks.save([
      this.tasks.create({
        title: 'Welcome task (Acme)',
        description: 'Owner can manage across the hierarchy.',
        category: 'WORK',
        status: 'TODO',
        priority: 'HIGH',
        dueDate: tomorrow,
        sortOrder: 1,
        organizationId: acme.id,
        createdById: owner.id,
      }),
      this.tasks.create({
        title: 'Sprint backlog',
        description: 'Scoped to Engineering.',
        category: 'WORK',
        status: 'IN_PROGRESS',
        priority: 'URGENT',
        dueDate: yesterday,
        sortOrder: 1,
        organizationId: eng.id,
        createdById: admin.id,
      }),
      this.tasks.create({
        title: 'Update documentation',
        description: 'Review and update README and API docs.',
        category: 'WORK',
        status: 'TODO',
        priority: 'MEDIUM',
        dueDate: nextWeek,
        sortOrder: 2,
        organizationId: acme.id,
        createdById: owner.id,
      }),
      this.tasks.create({
        title: 'Gym session',
        description: 'Evening workout routine.',
        category: 'PERSONAL',
        status: 'TODO',
        priority: 'LOW',
        dueDate: tomorrow,
        sortOrder: 3,
        organizationId: acme.id,
        createdById: owner.id,
      }),
      this.tasks.create({
        title: 'Code review',
        description: 'Review pull requests from the team.',
        category: 'WORK',
        status: 'DONE',
        priority: 'HIGH',
        dueDate: null,
        sortOrder: 2,
        organizationId: eng.id,
        createdById: admin.id,
      }),
    ]);

    this.log.log('Seed complete. Demo password for all users: password123');
  }
}
