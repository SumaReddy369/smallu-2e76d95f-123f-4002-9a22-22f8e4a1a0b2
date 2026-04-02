import type { OrgRole, Permission, TaskCategory, TaskPriority, TaskStatus } from './roles';

export interface LoginDto {
  email: string;
  password: string;
}

export interface AuthResponseDto {
  accessToken: string;
  tokenType: 'Bearer';
  expiresIn: number;
  user: UserSummaryDto;
}

export interface UserSummaryDto {
  id: string;
  email: string;
}

export interface CreateTaskDto {
  title: string;
  description?: string;
  organizationId: string;
  category?: TaskCategory;
  status?: TaskStatus;
  priority?: TaskPriority;
  dueDate?: string | null;
}

export interface UpdateTaskDto {
  title?: string;
  description?: string;
  category?: TaskCategory;
  status?: TaskStatus;
  sortOrder?: number;
  priority?: TaskPriority;
  dueDate?: string | null;
}

export interface TaskDto {
  id: string;
  title: string;
  description: string | null;
  category: TaskCategory;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate: string | null;
  sortOrder: number;
  organizationId: string;
  organizationName: string;
  createdById: string;
  createdAt: string;
  updatedAt: string;
}

export interface TaskStatsDto {
  total: number;
  byStatus: Record<TaskStatus, number>;
  byCategory: Record<TaskCategory, number>;
  byPriority: Record<TaskPriority, number>;
  overdue: number;
  dueWithin24h: number;
  completionRate: number;
}

export interface ReminderDto {
  id: string;
  title: string;
  priority: TaskPriority;
  dueDate: string;
  status: TaskStatus;
  organizationName: string;
  isOverdue: boolean;
}

export interface AuditLogEntryDto {
  id: string;
  userId: string;
  userEmail: string;
  action: string;
  resource: string;
  resourceId: string | null;
  metadata: Record<string, unknown> | null;
  createdAt: string;
}

export interface JwtPayload {
  sub: string;
  email: string;
  iat?: number;
  exp?: number;
}

/** Membership context resolved for the current user in an organization. */
export interface OrgAccessContext {
  organizationId: string;
  role: OrgRole;
}

/** GET /auth/me — RBAC snapshot for UI (capability-aware dashboard). */
export interface SessionCapabilitiesDto {
  canViewAudit: boolean;
  canCreateTask: boolean;
  canUpdateTask: boolean;
  canDeleteTask: boolean;
}

export interface OrganizationSessionDto {
  id: string;
  name: string;
  parentId: string | null;
  role: OrgRole;
  permissions: Permission[];
}

export interface SessionDto {
  userId: string;
  email: string;
  organizations: OrganizationSessionDto[];
  capabilities: SessionCapabilitiesDto;
}
