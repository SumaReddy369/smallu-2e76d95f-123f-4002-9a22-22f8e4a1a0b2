import { Permission } from '@smallu/data';
import { SetMetadata } from '@nestjs/common';
import { PERMISSIONS_KEY } from '@smallu/auth';

export const RequirePermissions = (...permissions: Permission[]) =>
  SetMetadata(PERMISSIONS_KEY, permissions);
