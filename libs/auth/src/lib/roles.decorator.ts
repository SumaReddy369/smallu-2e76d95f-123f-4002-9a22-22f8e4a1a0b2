import { OrgRole } from '@smallu/data';
import { SetMetadata } from '@nestjs/common';
import { ROLES_KEY } from './metadata';

/** Declares minimum roles for a route (combined with RolesGuard). */
export const RequireRoles = (...roles: OrgRole[]) => SetMetadata(ROLES_KEY, roles);
