import { ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Permission } from '@smallu/data';
import { Repository } from 'typeorm';
import { Task } from '../entities/task.entity';
import { RbacService } from './rbac.service';
import { PermissionsGuard } from './permissions.guard';

function createHttpContext(req: Record<string, unknown>): ExecutionContext {
  return {
    getHandler: () => jest.fn(),
    getClass: () => jest.fn(),
    getType: () => 'http',
    getArgs: () => [],
    getArgByIndex: () => undefined,
    switchToHttp: () => ({
      getRequest: () => req,
      getResponse: () => ({}),
      getNext: () => jest.fn(),
    }),
    switchToRpc: () => ({} as never),
    switchToWs: () => ({} as never),
  } as unknown as ExecutionContext;
}

describe('PermissionsGuard', () => {
  let guard: PermissionsGuard;
  let rbac: jest.Mocked<
    Pick<RbacService, 'can' | 'hasTaskReadInAnyVisibleOrg' | 'canReadAudit'>
  >;
  let tasksRepo: jest.Mocked<Pick<Repository<Task>, 'findOne'>>;
  let reflector: Reflector;

  beforeEach(async () => {
    rbac = {
      can: jest.fn(),
      hasTaskReadInAnyVisibleOrg: jest.fn(),
      canReadAudit: jest.fn(),
    };
    tasksRepo = { findOne: jest.fn() };

    const moduleRef = await Test.createTestingModule({
      providers: [
        PermissionsGuard,
        { provide: RbacService, useValue: rbac },
        { provide: getRepositoryToken(Task), useValue: tasksRepo },
        Reflector,
      ],
    }).compile();

    guard = moduleRef.get(PermissionsGuard);
    reflector = moduleRef.get(Reflector);
  });

  it('allows READ_TASK when user has read in some org', async () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue([
      Permission.READ_TASK,
    ]);
    rbac.hasTaskReadInAnyVisibleOrg.mockResolvedValue(true);

    const ctx = createHttpContext({
      user: { userId: 'u1', email: 'a@b.c' },
    });

    await expect(guard.canActivate(ctx)).resolves.toBe(true);
    expect(rbac.hasTaskReadInAnyVisibleOrg).toHaveBeenCalledWith('u1');
  });

  it('resolves org from task id for mutating routes', async () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue([
      Permission.UPDATE_TASK,
    ]);
    tasksRepo.findOne.mockResolvedValue({
      id: 'tid',
      organizationId: 'org1',
    } as Task);
    rbac.can.mockResolvedValue(true);

    const ctx = createHttpContext({
      params: { id: 'tid' },
      user: { userId: 'u1', email: 'a@b.c' },
    });

    await expect(guard.canActivate(ctx)).resolves.toBe(true);
    expect(rbac.can).toHaveBeenCalledWith(
      'u1',
      'org1',
      Permission.UPDATE_TASK,
    );
  });
});
