import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import type { AuthResponseDto, SessionDto } from '@smallu/data';
import { OrgRole } from '@smallu/data';
import { tap } from 'rxjs';
import { environment } from '../../environments/environment';

const STORAGE_KEY = 'smallu_access_token';
const EMAIL_KEY = 'smallu_user_email';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  readonly token = signal<string | null>(null);
  readonly userEmail = signal<string | null>(null);
  readonly session = signal<SessionDto | null>(null);
  readonly isAuthenticated = computed(() => !!this.token());

  readonly canViewAudit = computed(
    () => this.session()?.capabilities.canViewAudit ?? false,
  );
  readonly canCreateTask = computed(
    () => this.session()?.capabilities.canCreateTask ?? false,
  );
  readonly canUpdateTask = computed(
    () => this.session()?.capabilities.canUpdateTask ?? false,
  );
  readonly canDeleteTask = computed(
    () => this.session()?.capabilities.canDeleteTask ?? false,
  );

  /** True while a token exists but `/auth/me` has not completed yet. */
  readonly sessionHydrating = computed(
    () => this.token() !== null && this.session() === null,
  );

  /** Highest role across visible orgs (RBAC-aware header badge). */
  readonly roleBadge = computed(() => {
    const s = this.session();
    if (!s?.organizations?.length) return null;
    const rank: Record<OrgRole, number> = {
      [OrgRole.OWNER]: 3,
      [OrgRole.ADMIN]: 2,
      [OrgRole.VIEWER]: 1,
    };
    let best: OrgRole | null = null;
    for (const o of s.organizations) {
      if (!best || rank[o.role] > rank[best]) best = o.role;
    }
    if (!best) return null;
    if (best === OrgRole.OWNER) return 'Owner';
    if (best === OrgRole.ADMIN) return 'Admin';
    return 'Viewer';
  });

  constructor() {
    const t = localStorage.getItem(STORAGE_KEY);
    const e = localStorage.getItem(EMAIL_KEY);
    if (t) this.token.set(t);
    if (e) this.userEmail.set(e);
    if (t) {
      this.loadSession().subscribe({
        error: () => this.logout(),
      });
    }
  }

  login(email: string, password: string) {
    return this.http.post<AuthResponseDto>(
      `${environment.apiUrl}/auth/login`,
      { email, password },
    );
  }

  loadSession() {
    return this.http
      .get<SessionDto>(`${environment.apiUrl}/auth/me`)
      .pipe(tap((s) => this.session.set(s)));
  }

  persistSession(res: AuthResponseDto) {
    localStorage.setItem(STORAGE_KEY, res.accessToken);
    localStorage.setItem(EMAIL_KEY, res.user.email);
    this.token.set(res.accessToken);
    this.userEmail.set(res.user.email);
    this.session.set(null);
  }

  logout() {
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem(EMAIL_KEY);
    this.token.set(null);
    this.userEmail.set(null);
    this.session.set(null);
  }
}
