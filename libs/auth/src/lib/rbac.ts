import { OrgRole, Permission } from '@smallu/data';

/** Numeric rank for inheritance: OWNER > ADMIN > VIEWER. */
const ROLE_RANK: Record<OrgRole, number> = {
  [OrgRole.OWNER]: 3,
  [OrgRole.ADMIN]: 2,
  [OrgRole.VIEWER]: 1,
};

/** Direct permissions per role (assessment: Owner and Admin may view audit log). */
const ROLE_PERMISSIONS: Record<OrgRole, Set<Permission>> = {
  [OrgRole.OWNER]: new Set([
    Permission.CREATE_TASK,
    Permission.READ_TASK,
    Permission.UPDATE_TASK,
    Permission.DELETE_TASK,
    Permission.VIEW_AUDIT_LOG,
  ]),
  [OrgRole.ADMIN]: new Set([
    Permission.CREATE_TASK,
    Permission.READ_TASK,
    Permission.UPDATE_TASK,
    Permission.DELETE_TASK,
    Permission.VIEW_AUDIT_LOG,
  ]),
  [OrgRole.VIEWER]: new Set([Permission.READ_TASK]),
};

export function roleRank(role: OrgRole): number {
  return ROLE_RANK[role];
}

/** True if `role` is strictly more privileged than `other`. */
export function roleInheritsFrom(role: OrgRole, other: OrgRole): boolean {
  return ROLE_RANK[role] > ROLE_RANK[other];
}

/** True if `actor` may act with at least the privilege level of `minimum`. */
export function hasAtLeastRole(actor: OrgRole, minimum: OrgRole): boolean {
  return ROLE_RANK[actor] >= ROLE_RANK[minimum];
}

export function permissionsForRole(role: OrgRole): Set<Permission> {
  return ROLE_PERMISSIONS[role];
}

export function hasPermission(role: OrgRole, permission: Permission): boolean {
  return ROLE_PERMISSIONS[role].has(permission);
}
