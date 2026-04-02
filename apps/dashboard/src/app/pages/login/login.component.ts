import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { messageFromHttpError } from '../../core/http-error';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <div class="flex min-h-screen bg-mesh-pearl dark:bg-mesh-slate">
      <div
        class="relative hidden w-[44%] flex-col justify-between overflow-hidden border-r border-white/30 p-12 lg:flex dark:border-white/[0.06]"
      >
        <div
          class="pointer-events-none absolute inset-0 bg-gradient-to-br from-electric/20 via-transparent to-mint/15"
          aria-hidden="true"
        ></div>
        <div class="relative z-10">
          <div
            class="inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-white/50 bg-white/40 shadow-glass backdrop-blur-glass dark:border-white/10 dark:bg-slate-900/50"
          >
            <svg class="h-6 w-6 text-electric dark:text-electric-bright" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"/>
            </svg>
          </div>
          <h1 class="mt-10 max-w-sm text-3xl font-semibold leading-tight tracking-tight text-zinc-900 dark:text-white">
            Tasks, secured by design.
          </h1>
          <p class="mt-4 max-w-sm text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
            Soft Pearl light · Deep Slate dark · Glass surfaces & violet–mint accents.
          </p>
        </div>
        <p class="relative z-10 text-2xs text-zinc-500 dark:text-zinc-500">Assessment demo</p>
      </div>

      <div class="flex flex-1 items-center justify-center p-6 sm:p-10">
        <div
          class="w-full max-w-[400px] rounded-3xl border border-white/50 bg-white/45 p-8 shadow-card-float backdrop-blur-glass dark:border-white/[0.08] dark:bg-slate-900/50 dark:shadow-card-float-dark"
        >
          <h2 class="text-xl font-semibold tracking-tight text-zinc-900 dark:text-white">Sign in</h2>
          <p class="mt-1 text-sm text-zinc-500 dark:text-zinc-400">Use your demo credentials</p>

          <form (ngSubmit)="submit()" class="mt-8 space-y-5">
            <div class="space-y-1.5">
              <label class="text-2xs font-medium uppercase tracking-[0.12em] text-zinc-500 dark:text-zinc-400" for="login-email">Email</label>
              <input id="login-email" class="glass-input-lg w-full" name="email" [(ngModel)]="email" type="email" autocomplete="username" required />
            </div>
            <div class="space-y-1.5">
              <label class="text-2xs font-medium uppercase tracking-[0.12em] text-zinc-500 dark:text-zinc-400" for="login-password">Password</label>
              <input id="login-password" class="glass-input-lg w-full" name="password" [(ngModel)]="password" type="password" autocomplete="current-password" required />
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
                Signing in…
              } @else {
                Continue
              }
            </button>
          </form>

          <div class="mt-8 border-t border-white/40 pt-6 dark:border-white/[0.06]">
            <p class="text-center text-sm text-zinc-500 dark:text-zinc-500">
              Don't have an account?
              <a routerLink="/register" class="font-semibold text-electric hover:underline dark:text-electric-bright">Register</a>
            </p>
            <p class="mt-4 text-center text-2xs leading-relaxed text-zinc-400 dark:text-zinc-600">
              Demo:
              <code class="rounded-md bg-white/50 px-1.5 py-0.5 font-mono text-zinc-700 dark:bg-slate-800 dark:text-zinc-300">owner&#64;demo.local</code>
              /
              <code class="rounded-md bg-white/50 px-1.5 py-0.5 font-mono text-zinc-700 dark:bg-slate-800 dark:text-zinc-300">password123</code>
            </p>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class LoginComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  email = 'owner@demo.local';
  password = 'password123';
  loading = signal(false);
  error = signal<string | null>(null);

  submit() {
    this.error.set(null);
    this.loading.set(true);
    this.auth.login(this.email, this.password).subscribe({
      next: (res) => {
        this.auth.persistSession(res);
        this.auth.loadSession().subscribe({
          next: () => {
            this.loading.set(false);
            void this.router.navigateByUrl('/');
          },
          error: (e: HttpErrorResponse) => {
            this.loading.set(false);
            this.error.set(
              messageFromHttpError(e, 'Could not load session'),
            );
          },
        });
      },
      error: (e: HttpErrorResponse) => {
        this.loading.set(false);
        this.error.set(messageFromHttpError(e, 'Login failed'));
      },
    });
  }
}
