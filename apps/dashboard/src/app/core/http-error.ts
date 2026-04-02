import { HttpErrorResponse } from '@angular/common/http';

/** Normalizes NestJS validation / exception `message` (string or string[]). */
export function messageFromHttpError(e: unknown, fallback: string): string {
  if (e instanceof HttpErrorResponse) {
    const body = e.error as { message?: string | string[] } | null;
    const m = body?.message;
    if (Array.isArray(m)) return m.join(', ');
    if (typeof m === 'string' && m.length > 0) return m;
  }
  return fallback;
}
