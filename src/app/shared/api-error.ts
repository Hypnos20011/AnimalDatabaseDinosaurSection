import { HttpErrorResponse } from '@angular/common/http';

export function apiErrorMessage(error: unknown, fallback: string): string {
  if (!(error instanceof HttpErrorResponse)) return fallback;
  const body = error.error;
  if (typeof body === 'string' && body.trim()) return body.trim();
  if (body && typeof body === 'object') {
    const record = body as { title?: unknown; detail?: unknown };
    if (typeof record.detail === 'string' && record.detail.trim()) return record.detail.trim();
    if (typeof record.title === 'string' && record.title.trim()) return record.title.trim();
  }
  return fallback;
}
