import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { TasksPageComponent } from './tasks-page.component';
import { AuthService } from '../../core/auth.service';
import { TaskService } from '../../core/task.service';

describe('TasksPageComponent', () => {
  let fixture: ComponentFixture<TasksPageComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TasksPageComponent],
      providers: [
        {
          provide: AuthService,
          useValue: {
            token: () => 't',
            userEmail: () => 'a@b.c',
            logout: jest.fn(),
            isAuthenticated: () => true,
            session: () => null,
            sessionHydrating: () => false,
            canViewAudit: () => false,
            canCreateTask: () => true,
            canUpdateTask: () => true,
            canDeleteTask: () => true,
            roleBadge: () => 'Owner',
          },
        },
        {
          provide: TaskService,
          useValue: {
            listTasks: () => of([]),
            listOrganizations: () => of([]),
            createTask: () => of({}),
            updateTask: () => of({}),
            deleteTask: () => of({}),
            listAudit: () => of([]),
            getStats: () => of({ total: 0, byStatus: {}, byCategory: {}, byPriority: {}, overdue: 0, dueWithin24h: 0, completionRate: 0 }),
            getReminders: () => of([]),
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(TasksPageComponent);
  });

  it('creates and exposes sort modes', () => {
    const c = fixture.componentInstance;
    expect(c).toBeTruthy();
    expect(c.sortMode()).toBe('manual');
  });
});
