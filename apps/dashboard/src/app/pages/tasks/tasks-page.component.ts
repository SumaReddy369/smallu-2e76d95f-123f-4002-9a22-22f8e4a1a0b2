import {
  CdkDragDrop,
  DragDropModule,
  moveItemInArray,
  transferArrayItem,
} from '@angular/cdk/drag-drop';
import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, HostListener, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import type {
  AuditLogEntryDto,
  ReminderDto,
  TaskDto,
  TaskStatsDto,
  TaskStatus,
} from '@smallu/data';
import { TASK_CATEGORIES, TASK_PRIORITIES } from '@smallu/data';
import { AuthService } from '../../core/auth.service';
import { messageFromHttpError } from '../../core/http-error';
import { OrgSummary, TaskService } from '../../core/task.service';

@Component({
  selector: 'app-tasks-page',
  standalone: true,
  imports: [CommonModule, FormsModule, DragDropModule],
  templateUrl: './tasks-page.component.html',
  styleUrl: './tasks-page.component.css',
})
export class TasksPageComponent {
  private readonly tasksApi = inject(TaskService);
  readonly auth = inject(AuthService);

  readonly allTasks = signal<TaskDto[]>([]);
  readonly orgs = signal<OrgSummary[]>([]);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly auditOpen = signal(false);
  readonly auditEntries = signal<AuditLogEntryDto[]>([]);
  readonly dark = signal(false);

  readonly stats = signal<TaskStatsDto | null>(null);
  readonly reminders = signal<ReminderDto[]>([]);
  readonly remindersOpen = signal(false);
  readonly statsOpen = signal(false);

  filterCategory = signal<string>('all');
  filterQuery = signal('');
  sortMode = signal<'manual' | 'created' | 'title' | 'priority' | 'dueDate'>('manual');

  readonly editingTask = signal<TaskDto | null>(null);
  editTitle = '';
  editDescription = '';
  editCategory: (typeof TASK_CATEGORIES)[number] = 'WORK';
  editPriority: (typeof TASK_PRIORITIES)[number] = 'MEDIUM';
  editDueDate = '';

  colTodo: TaskDto[] = [];
  colProgress: TaskDto[] = [];
  colDone: TaskDto[] = [];

  newTitle = '';
  newOrgId = '';
  newCategory: (typeof TASK_CATEGORIES)[number] = 'WORK';
  newPriority: (typeof TASK_PRIORITIES)[number] = 'MEDIUM';
  newDueDate = '';

  readonly categories = TASK_CATEGORIES;
  readonly priorities = TASK_PRIORITIES;

  constructor() {
    const saved = localStorage.getItem('smallu_theme');
    if (saved === 'dark') {
      document.documentElement.classList.add('dark');
      this.dark.set(true);
    }
    this.reload();
    this.tasksApi.listOrganizations().subscribe({
      next: (o) => {
        this.orgs.set(o);
        if (o.length && !this.newOrgId) this.newOrgId = o[0].id;
      },
      error: () => {},
    });
    this.loadStats();
    this.loadReminders();
  }

  loadStats() {
    this.tasksApi.getStats().subscribe({
      next: (s) => this.stats.set(s),
      error: () => {},
    });
  }

  loadReminders() {
    this.tasksApi.getReminders().subscribe({
      next: (r) => this.reminders.set(r),
      error: () => {},
    });
  }

  overdueCount(): number {
    return this.reminders().filter((r) => r.isOverdue).length;
  }

  private static readonly PRIORITY_RANK: Record<string, number> = {
    URGENT: 4,
    HIGH: 3,
    MEDIUM: 2,
    LOW: 1,
  };

  private filtered(): TaskDto[] {
    let list = this.allTasks();
    const cat = this.filterCategory();
    const q = this.filterQuery().trim().toLowerCase();
    if (cat !== 'all') list = list.filter((t) => t.category === cat);
    if (q)
      list = list.filter(
        (t) =>
          t.title.toLowerCase().includes(q) ||
          (t.description ?? '').toLowerCase().includes(q),
      );
    return list;
  }

  private sortWithinColumn(a: TaskDto, b: TaskDto): number {
    const mode = this.sortMode();
    if (mode === 'created') {
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    }
    if (mode === 'title') {
      return a.title.localeCompare(b.title);
    }
    if (mode === 'priority') {
      return (
        (TasksPageComponent.PRIORITY_RANK[b.priority] ?? 0) -
        (TasksPageComponent.PRIORITY_RANK[a.priority] ?? 0)
      );
    }
    if (mode === 'dueDate') {
      if (!a.dueDate && !b.dueDate) return 0;
      if (!a.dueDate) return 1;
      if (!b.dueDate) return -1;
      return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
    }
    return a.sortOrder - b.sortOrder;
  }

  repartition() {
    const f = this.filtered();
    this.colTodo = [...f.filter((t) => t.status === 'TODO')].sort((a, b) =>
      this.sortWithinColumn(a, b),
    );
    this.colProgress = [...f.filter((t) => t.status === 'IN_PROGRESS')].sort(
      (a, b) => this.sortWithinColumn(a, b),
    );
    this.colDone = [...f.filter((t) => t.status === 'DONE')].sort((a, b) =>
      this.sortWithinColumn(a, b),
    );
  }

  completionPct(): number {
    const f = this.filtered();
    if (!f.length) return 0;
    const done = f.filter((t) => t.status === 'DONE').length;
    return Math.round((done / f.length) * 100);
  }

  readonly ringR = 54;
  get ringCircumference(): number {
    return 2 * Math.PI * this.ringR;
  }

  ringDashOffset(): number {
    const pct = Math.min(100, Math.max(0, this.completionPct()));
    return this.ringCircumference * (1 - pct / 100);
  }

  userInitials(): string {
    const e = this.auth.userEmail() ?? '';
    const local = e.split('@')[0] ?? '';
    if (!local) return '?';
    const segs = local.split(/[._-]/).filter(Boolean);
    if (segs.length >= 2) {
      return (segs[0][0] + segs[1][0]).toUpperCase();
    }
    return local.slice(0, 2).toUpperCase();
  }

  priorityColor(p: string): string {
    switch (p) {
      case 'URGENT':
        return 'bg-red-500/20 text-red-700 dark:text-red-300';
      case 'HIGH':
        return 'bg-orange-500/20 text-orange-700 dark:text-orange-300';
      case 'MEDIUM':
        return 'bg-blue-500/15 text-blue-700 dark:text-blue-300';
      default:
        return 'bg-zinc-200/60 text-zinc-600 dark:bg-zinc-700/50 dark:text-zinc-300';
    }
  }

  isOverdue(t: TaskDto): boolean {
    if (!t.dueDate || t.status === 'DONE') return false;
    return new Date(t.dueDate) < new Date();
  }

  dueDateLabel(d: string | null): string {
    if (!d) return '';
    const due = new Date(d);
    const now = new Date();
    const diff = Math.ceil(
      (due.getTime() - now.getTime()) / (1000 * 60 * 60 * 24),
    );
    if (diff < 0) return `${Math.abs(diff)}d overdue`;
    if (diff === 0) return 'Due today';
    if (diff === 1) return 'Due tomorrow';
    return `${diff}d left`;
  }

  onFilterChange() {
    this.repartition();
  }

  onSortChange() {
    this.repartition();
  }

  openEdit(t: TaskDto) {
    if (!this.auth.canUpdateTask()) return;
    this.editingTask.set(t);
    this.editTitle = t.title;
    this.editDescription = t.description ?? '';
    this.editCategory = t.category;
    this.editPriority = t.priority ?? 'MEDIUM';
    this.editDueDate = t.dueDate ?? '';
  }

  closeEdit() {
    this.editingTask.set(null);
  }

  saveEdit() {
    if (!this.auth.canUpdateTask()) return;
    const t = this.editingTask();
    if (!t || !this.editTitle.trim()) return;
    this.tasksApi
      .updateTask(t.id, {
        title: this.editTitle.trim(),
        description: this.editDescription.trim() || undefined,
        category: this.editCategory,
        priority: this.editPriority,
        dueDate: this.editDueDate || null,
      })
      .subscribe({
        next: (u) => {
          this.allTasks.update((list) =>
            list.map((x) => (x.id === u.id ? u : x)),
          );
          this.closeEdit();
          this.repartition();
          this.loadStats();
          this.loadReminders();
        },
        error: (e: HttpErrorResponse) =>
          this.error.set(messageFromHttpError(e, 'Could not save task')),
      });
  }

  reload() {
    this.loading.set(true);
    this.error.set(null);
    this.tasksApi.listTasks().subscribe({
      next: (t) => {
        this.allTasks.set(t);
        this.repartition();
        this.loading.set(false);
      },
      error: (e: HttpErrorResponse) => {
        this.loading.set(false);
        this.error.set(messageFromHttpError(e, 'Failed to load tasks'));
      },
    });
  }

  toggleDark() {
    const next = !this.dark();
    this.dark.set(next);
    document.documentElement.classList.toggle('dark', next);
    localStorage.setItem('smallu_theme', next ? 'dark' : 'light');
  }

  logout() {
    this.auth.logout();
    location.href = '/login';
  }

  createTask() {
    if (!this.auth.canCreateTask()) return;
    if (!this.newTitle.trim() || !this.newOrgId) return;
    this.tasksApi
      .createTask({
        title: this.newTitle.trim(),
        organizationId: this.newOrgId,
        category: this.newCategory,
        status: 'TODO',
        priority: this.newPriority,
        dueDate: this.newDueDate || undefined,
      })
      .subscribe({
        next: (t) => {
          this.allTasks.update((list) => [...list, t]);
          this.newTitle = '';
          this.newDueDate = '';
          this.repartition();
          this.loadStats();
          this.loadReminders();
        },
        error: (e: HttpErrorResponse) =>
          this.error.set(messageFromHttpError(e, 'Cannot create task')),
      });
  }

  deleteTask(t: TaskDto) {
    if (!this.auth.canDeleteTask()) return;
    if (!confirm(`Delete "${t.title}"?`)) return;
    this.tasksApi.deleteTask(t.id).subscribe({
      next: () => {
        this.allTasks.update((list) => list.filter((x) => x.id !== t.id));
        this.repartition();
        this.loadStats();
        this.loadReminders();
      },
      error: () => this.error.set('Delete failed'),
    });
  }

  drop(event: CdkDragDrop<TaskDto[]>, target: TaskStatus) {
    if (!this.auth.canUpdateTask()) return;
    if (event.previousContainer === event.container) {
      moveItemInArray(
        event.container.data,
        event.previousIndex,
        event.currentIndex,
      );
      event.container.data.forEach((task, i) => {
        const nextOrder = i + 1;
        if (task.sortOrder === nextOrder) return;
        this.tasksApi.updateTask(task.id, { sortOrder: nextOrder }).subscribe({
          next: (u) =>
            this.allTasks.update((list) =>
              list.map((x) => (x.id === u.id ? u : x)),
            ),
        });
      });
      return;
    }

    const moved = event.previousContainer.data[event.previousIndex];
    transferArrayItem(
      event.previousContainer.data,
      event.container.data,
      event.previousIndex,
      event.currentIndex,
    );

    this.tasksApi.updateTask(moved.id, { status: target }).subscribe({
      next: (u) => {
        this.allTasks.update((list) =>
          list.map((x) => (x.id === u.id ? u : x)),
        );
        this.repartition();
        this.loadStats();
      },
      error: () => this.reload(),
    });
  }

  openAudit() {
    if (!this.auth.canViewAudit()) return;
    this.auditOpen.set(true);
    this.tasksApi.listAudit().subscribe({
      next: (rows) => this.auditEntries.set(rows),
      error: (e: HttpErrorResponse) => {
        this.auditOpen.set(false);
        this.error.set(messageFromHttpError(e, 'Audit log not available'));
      },
    });
  }

  @HostListener('document:keydown', ['$event'])
  onKey(e: KeyboardEvent) {
    if (e.key === 'Escape') {
      this.closeEdit();
      this.auditOpen.set(false);
      this.remindersOpen.set(false);
      this.statsOpen.set(false);
      return;
    }
    if ((e.metaKey || e.ctrlKey) && e.key === 'n') {
      if (!this.auth.canCreateTask()) return;
      e.preventDefault();
      document.getElementById('new-task-title')?.focus();
    }
    if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
      e.preventDefault();
      document.getElementById('filter-q')?.focus();
    }
  }
}
