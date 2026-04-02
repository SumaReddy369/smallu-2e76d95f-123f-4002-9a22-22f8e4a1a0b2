import { PERMISSIONS_KEY } from '@smallu/auth';
import { Permission } from '@smallu/data';
import { TasksController } from './tasks.controller';

/** Metadata-only tests avoid bootstrapping Nest guards (PermissionsGuard deps). */
describe('TasksController', () => {
  it('create handler requires CREATE_TASK permission', () => {
    const meta = Reflect.getMetadata(
      PERMISSIONS_KEY,
      TasksController.prototype.create,
    );
    expect(meta).toEqual(expect.arrayContaining([Permission.CREATE_TASK]));
  });

  it('list handler requires READ_TASK permission', () => {
    const meta = Reflect.getMetadata(
      PERMISSIONS_KEY,
      TasksController.prototype.list,
    );
    expect(meta).toContain(Permission.READ_TASK);
  });
});
