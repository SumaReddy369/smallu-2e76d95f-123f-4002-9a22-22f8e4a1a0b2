import { UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import * as bcrypt from 'bcryptjs';
import { Repository } from 'typeorm';
import { Organization } from '../entities/organization.entity';
import { User } from '../entities/user.entity';
import { UserOrganization } from '../entities/user-organization.entity';
import { RbacService } from '../rbac/rbac.service';
import { AuthService } from './auth.service';

jest.mock('bcryptjs');

describe('AuthService', () => {
  let service: AuthService;
  let users: jest.Mocked<Pick<Repository<User>, 'findOne'>>;
  let jwt: { signAsync: jest.Mock };

  beforeEach(async () => {
    users = { findOne: jest.fn() };
    const orgs = {
      create: jest.fn().mockImplementation((x: object) => ({ id: 'org-new', ...x })),
      save: jest.fn().mockImplementation(async (o: object) => o),
    };
    const memberships = {
      create: jest.fn((x: object) => x),
      save: jest.fn().mockResolvedValue(undefined),
    };
    jwt = { signAsync: jest.fn().mockResolvedValue('jwt-token') };
    const rbac = {
      getVisibleOrganizationIds: jest.fn().mockResolvedValue([]),
      getEffectiveRole: jest.fn(),
      canReadAudit: jest.fn().mockResolvedValue(false),
    };

    const moduleRef = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: getRepositoryToken(User), useValue: users },
        {
          provide: getRepositoryToken(Organization),
          useValue: orgs as unknown as Repository<Organization>,
        },
        {
          provide: getRepositoryToken(UserOrganization),
          useValue: memberships as unknown as Repository<UserOrganization>,
        },
        { provide: JwtService, useValue: jwt },
        { provide: RbacService, useValue: rbac },
      ],
    }).compile();

    service = moduleRef.get(AuthService);
    jest.mocked(bcrypt.compare).mockResolvedValue(true as never);
  });

  it('login returns token when credentials valid', async () => {
    users.findOne.mockResolvedValue({
      id: 'u1',
      email: 'a@b.c',
      passwordHash: 'hashed',
    } as User);

    const res = await service.login('a@b.c', 'password12345');
    expect(res.accessToken).toBe('jwt-token');
    expect(res.user.email).toBe('a@b.c');
    expect(jwt.signAsync).toHaveBeenCalled();
    expect(bcrypt.compare).toHaveBeenCalled();
  });

  it('login throws when user not found', async () => {
    users.findOne.mockResolvedValue(null);
    await expect(service.login('x@y.z', 'password12345')).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  it('login throws when password wrong', async () => {
    users.findOne.mockResolvedValue({
      id: 'u1',
      email: 'a@b.c',
      passwordHash: 'hashed',
    } as User);
    jest.mocked(bcrypt.compare).mockResolvedValue(false as never);

    await expect(service.login('a@b.c', 'wrong')).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });
});
