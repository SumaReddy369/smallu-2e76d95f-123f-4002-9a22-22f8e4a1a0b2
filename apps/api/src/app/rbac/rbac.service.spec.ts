import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { OrgRole, Permission } from '@smallu/data';
import { Repository } from 'typeorm';
import { Organization } from '../entities/organization.entity';
import { UserOrganization } from '../entities/user-organization.entity';
import { RbacService } from './rbac.service';

describe('RbacService', () => {
  let service: RbacService;
  let orgRepo: jest.Mocked<Pick<Repository<Organization>, 'find'>>;
  let membershipRepo: jest.Mocked<Pick<Repository<UserOrganization>, 'findOne' | 'find'>>;

  beforeEach(async () => {
    orgRepo = { find: jest.fn() };
    membershipRepo = { findOne: jest.fn(), find: jest.fn() };

    const moduleRef = await Test.createTestingModule({
      providers: [
        RbacService,
        { provide: getRepositoryToken(Organization), useValue: orgRepo },
        { provide: getRepositoryToken(UserOrganization), useValue: membershipRepo },
      ],
    }).compile();

    service = moduleRef.get(RbacService);
  });

  it('inherits role from parent organization', async () => {
    const parentId = 'p1';
    const childId = 'c1';
    orgRepo.find.mockResolvedValue([
      { id: parentId, name: 'P', parentId: null } as Organization,
      { id: childId, name: 'C', parentId: parentId } as Organization,
    ]);
    membershipRepo.findOne.mockImplementation(
      async (opts: { where: { userId: string; organizationId: string } }) => {
        if (opts.where.organizationId === parentId) {
          return {
            userId: 'u1',
            organizationId: parentId,
            role: OrgRole.OWNER,
          } as UserOrganization;
        }
        return null;
      },
    );

    const role = await service.getEffectiveRole('u1', childId);
    expect(role).toBe(OrgRole.OWNER);
  });

  it('returns null when user has no membership in org hierarchy', async () => {
    orgRepo.find.mockResolvedValue([
      { id: 'a', name: 'A', parentId: null } as Organization,
    ]);
    membershipRepo.findOne.mockResolvedValue(null);

    await expect(service.getEffectiveRole('u1', 'a')).resolves.toBeNull();
    await expect(service.can('u1', 'a', Permission.READ_TASK)).resolves.toBe(false);
  });

  it('canReadAudit is true for ADMIN (assessment: Owner and Admin)', async () => {
    orgRepo.find.mockResolvedValue([
      { id: 'o1', name: 'O', parentId: null } as Organization,
    ]);
    membershipRepo.findOne.mockResolvedValue({
      userId: 'u1',
      organizationId: 'o1',
      role: OrgRole.ADMIN,
    } as UserOrganization);

    await expect(service.canReadAudit('u1')).resolves.toBe(true);
  });

  it('canReadAudit is false for VIEWER', async () => {
    orgRepo.find.mockResolvedValue([
      { id: 'o1', name: 'O', parentId: null } as Organization,
    ]);
    membershipRepo.findOne.mockResolvedValue({
      userId: 'u1',
      organizationId: 'o1',
      role: OrgRole.VIEWER,
    } as UserOrganization);

    await expect(service.canReadAudit('u1')).resolves.toBe(false);
  });
});
