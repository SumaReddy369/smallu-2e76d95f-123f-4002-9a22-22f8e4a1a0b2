import { OrgRole, Permission } from '@smallu/data';
import {
  hasAtLeastRole,
  hasPermission,
  permissionsForRole,
  roleInheritsFrom,
} from './rbac';

describe('rbac', () => {
  it('OWNER has all task and audit permissions', () => {
    expect(hasPermission(OrgRole.OWNER, Permission.DELETE_TASK)).toBe(true);
    expect(hasPermission(OrgRole.OWNER, Permission.VIEW_AUDIT_LOG)).toBe(true);
  });

  it('VIEWER can only read tasks', () => {
    expect(hasPermission(OrgRole.VIEWER, Permission.READ_TASK)).toBe(true);
    expect(hasPermission(OrgRole.VIEWER, Permission.CREATE_TASK)).toBe(false);
    expect(hasPermission(OrgRole.VIEWER, Permission.VIEW_AUDIT_LOG)).toBe(false);
  });

  it('ADMIN has task CRUD and audit log (Owner and Admin per brief)', () => {
    expect(hasPermission(OrgRole.ADMIN, Permission.CREATE_TASK)).toBe(true);
    expect(hasPermission(OrgRole.ADMIN, Permission.VIEW_AUDIT_LOG)).toBe(true);
    expect(permissionsForRole(OrgRole.ADMIN).has(Permission.VIEW_AUDIT_LOG)).toBe(
      true,
    );
  });

  it('role inheritance ordering', () => {
    expect(roleInheritsFrom(OrgRole.OWNER, OrgRole.ADMIN)).toBe(true);
    expect(roleInheritsFrom(OrgRole.ADMIN, OrgRole.VIEWER)).toBe(true);
    expect(hasAtLeastRole(OrgRole.ADMIN, OrgRole.VIEWER)).toBe(true);
    expect(hasAtLeastRole(OrgRole.VIEWER, OrgRole.ADMIN)).toBe(false);
  });
});
