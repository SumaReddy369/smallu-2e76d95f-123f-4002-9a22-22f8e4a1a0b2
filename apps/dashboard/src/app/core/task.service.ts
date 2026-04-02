import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import type { AuditLogEntryDto, ReminderDto, TaskDto, TaskStatsDto } from '@smallu/data';
import { environment } from '../../environments/environment';

export interface OrgSummary {
  id: string;
  name: string;
  parentId: string | null;
}

@Injectable({ providedIn: 'root' })
export class TaskService {
  private readonly http = inject(HttpClient);
  private readonly base = environment.apiUrl;

  listTasks() {
    return this.http.get<TaskDto[]>(`${this.base}/tasks`);
  }

  createTask(body: {
    title: string;
    description?: string;
    organizationId: string;
    category?: string;
    status?: string;
    priority?: string;
    dueDate?: string | null;
  }) {
    return this.http.post<TaskDto>(`${this.base}/tasks`, body);
  }

  updateTask(
    id: string,
    body: Partial<{
      title: string;
      description: string;
      category: string;
      status: string;
      sortOrder: number;
      priority: string;
      dueDate: string | null;
    }>,
  ) {
    return this.http.put<TaskDto>(`${this.base}/tasks/${id}`, body);
  }

  deleteTask(id: string) {
    return this.http.delete<{ ok: boolean }>(`${this.base}/tasks/${id}`);
  }

  listOrganizations() {
    return this.http.get<OrgSummary[]>(`${this.base}/organizations`);
  }

  listAudit() {
    return this.http.get<AuditLogEntryDto[]>(`${this.base}/audit-log`);
  }

  getStats() {
    return this.http.get<TaskStatsDto>(`${this.base}/tasks/stats`);
  }

  getReminders() {
    return this.http.get<ReminderDto[]>(`${this.base}/tasks/reminders`);
  }
}
