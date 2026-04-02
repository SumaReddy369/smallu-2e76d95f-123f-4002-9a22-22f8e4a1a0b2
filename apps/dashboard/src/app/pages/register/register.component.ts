import { CommonModule } from '@angular/common';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import type { AuthResponseDto } from '@smallu/data';
import { AuthService } from '../../core/auth.service';
import { messageFromHttpError } from '../../core/http-error';
import { environment } from '../../../environments/environment';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <div class="flex min-h-screen bg-mesh-pearl dark:bg-mesh-slate">
      <div
        class="relative hidden w-[44%] flex-col justify-between overflow-hidden border-r border-white/30 p-12 lg:flex dark:border-white/[0.06]"
      >
        <div
          class="pointer-events-none absolute inset-0 bg-gradient-to-br from-mint/20 via-transparent to-electric/15"
          aria-hidden="true"
        ></div>
        <div class="relative z-10">
          <div
            class="inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-white/50 bg-white/40 shadow-glass backdrop-blur-glass dark:border-white/10 dark:bg-slate-900/50"
          >
            <svg class="h-6 w-6 text-mint dark:text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z"/>
            </svg>
          </div>
          <h1 class="mt-10 max-w-sm text-3xl font-semibold leading-tight tracking-tight text-zinc-900 dark:text-white">
            Create your workspace
          </h1>
          <p class="mt-4 max-w-sm text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
            Register as an Organization Owner with full RBAC access.
          </p>
        </div>
        <p class="relative z-10 text-2xs text-zinc-500 dark:text-zinc-500">Assessment demo</p>
      </div>

      <div class="flex flex-1 items-center justify-center p-6 sm:p-10">
        <div
          class="w-full max-w-[400px] rounded-3xl border border-white/50 bg-white/45 p-8 shadow-card-float backdrop-blur-glass dark:border-white/[0.08] dark:bg-slate-900/50 dark:shadow-card-float-dark"
        >
          <h2 class="text-xl font-semibold tracking-tight text-zinc-900 dark:text-white">Create account</h2>
          <p class="mt-1 text-sm text-zinc-500 dark:text-zinc-400">Start your task management workspace</p>

          <form (ngSubmit)="submit()" class="mt-8 space-y-5">
            <div class="space-y-1.5">
              <label class="text-2xs font-medium uppercase tracking-[0.12em] text-zinc-500 dark:text-zinc-400" for="reg-email">Email</label>
              <input id="reg-email" class="glass-input-lg w-full" name="email" [(ngModel)]="email" type="email" autocomplete="email" required />
            </div>
            <div class="space-y-1.5">
              <label class="text-2xs font-medium uppercase tracking-[0.12em] text-zinc-500 dark:text-zinc-400" for="reg-password">Password</label>
              <input id="reg-password" class="glass-input-lg w-full" name="password" [(ngModel)]="password" type="password" autocomplete="new-password" required minlength="8" />
              <p class="text-2xs text-zinc-400 dark:text-zinc-500">Minimum 8 characters</p>
            </div>
            <div class="space-y-1.5">
              <label class="text-2xs font-medium uppercase tracking-[0.12em] text-zinc-500 dark:text-zinc-400" for="reg-org">Organization name</label>
              <input id="reg-org" class="glass-input-lg w-full" name="organizationName" [(ngModel)]="organizationName" type="text" required />
            </div>
            @if (error()) {
              <div class="flex items-start gap-2 rounded-xl border border-red-200/80 bg-red-50/90 px-3 py-2.5 text-sm text-red-900 dark:border-red-900/40 dark:bg-red-950/50 dark:text-red-200" role="alert">
                <svg class="mt-0.5 h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
                {{ error() }}
              </div>
            }
            <button type="submit" class="btn-violet w-full py-3.5 text-[15px]" [disabled]="loading()">
              @if (loading()) {
                <svg class="h-5 w-5 animate-spin" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"/>
                  <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
                </svg>
                Creating account…
              } @else {
                Create account
              }
            </button>
          </form>

          <p class="mt-8 border-t border-white/40 pt-6 text-center text-sm text-zinc-500 dark:border-white/[0.06] dark:text-zinc-500">
            Already have an account?
            <a routerLink="/login" class="font-semibold text-electric hover:underline dark:text-electric-bright">Sign in</a>
          </p>
        </div>
      </div>
    </div>
  `,
})
export class RegisterComponent {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  email = '';
  password = '';
  organizationName = '';
  loading = signal(false);
  error = signal<string | null>(null);

  submit() {
    this.error.set(null);
    if (!this.email || !this.password || !this.organizationName) {
      this.error.set('All fields are required');
      return;
    }
    if (this.password.length < 8) {
      this.error.set('Password must be at least 8 characters');
      return;
    }
    this.loading.set(true);
    this.http
      .post<AuthResponseDto>(`${environment.apiUrl}/auth/register`, {
        email: this.email,
        password: this.password,
        organizationName: this.organizationName,
      })
      .subscribe({
        next: (res) => {
          this.auth.persistSession(res);
          this.auth.loadSession().subscribe({
            next: () => {
              this.loading.set(false);
              void this.router.navigateByUrl('/');
            },
            error: () => {
              this.loading.set(false);
              void this.router.navigateByUrl('/');
            },
          });
        },
        error: (e: HttpErrorResponse) => {
          this.loading.set(false);
          this.error.set(messageFromHttpError(e, 'Registration failed'));
        },
      });
  }
}
