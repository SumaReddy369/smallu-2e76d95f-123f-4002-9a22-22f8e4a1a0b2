/** Organizational role; hierarchy: OWNER > ADMIN > VIEWER. */
export enum OrgRole {
  OWNER = 'OWNER',
  ADMIN = 'ADMIN',
  VIEWER = 'VIEWER',
}

/** Fine-grained permission keys used by RBAC checks (avoid hardcoding strings in handlers). */
export enum Permission {
  CREATE_TASK = 'CREATE_TASK',
  READ_TASK = 'READ_TASK',
  UPDATE_TASK = 'UPDATE_TASK',
  DELETE_TASK = 'DELETE_TASK',
  VIEW_AUDIT_LOG = 'VIEW_AUDIT_LOG',
}

/** Stored on audit log rows; aligns with domain vocabulary. */
export enum AuditAction {
  CREATE = 'CREATE',
  UPDATE = 'UPDATE',
  DELETE = 'DELETE',
  READ = 'READ',
}

export enum AuditResource {
  TASK = 'TASK',
}

export const TASK_CATEGORIES = ['WORK', 'PERSONAL'] as const;
export type TaskCategory = (typeof TASK_CATEGORIES)[number];

export const TASK_STATUSES = ['TODO', 'IN_PROGRESS', 'DONE'] as const;
export type TaskStatus = (typeof TASK_STATUSES)[number];

export const TASK_PRIORITIES = ['LOW', 'MEDIUM', 'HIGH', 'URGENT'] as const;
export type TaskPriority = (typeof TASK_PRIORITIES)[number];
