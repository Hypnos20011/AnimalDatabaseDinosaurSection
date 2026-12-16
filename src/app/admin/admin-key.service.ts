import { computed, inject, Injectable, signal } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Router } from '@angular/router';
import { catchError, EMPTY, map, Observable, of, ReplaySubject, take, throwError } from 'rxjs';
import { environment } from '../../environments/environment';

export const ADMIN_KEY_HEADER = 'X-Admin-Key';
export const ADMIN_KEY_STORAGE = 'animal-database.admin-key';
export type AdminRole = 'admin' | 'tester';
export type AdminRoleState = AdminRole | 'none';

@Injectable({ providedIn: 'root' })
export class AdminKeyService {
  readonly role = signal<AdminRoleState>('none');
  readonly unlocked = computed(() => this.role() !== 'none');
  readonly checkUrl = `${environment.apiUrl}/admin/check`;
  private readonly extinctAccessUrl = `${environment.apiUrl}/extinct-access`;
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly stored = signal<string | null>(readStoredKey());
  readonly key = this.stored.asReadonly();
  private readonly initialCheck = new ReplaySubject<void>(1);
  private initialCheckResolved = false;

  constructor() {
    const key = this.stored();
    if (!key) {
      this.resolveInitialCheck();
      return;
    }
    Promise.resolve().then(() => this.restore(key));
  }

  set(key: string, role: AdminRole): void {
    const becameAdmin = role === 'admin' && this.role() !== 'admin';
    this.stored.set(key);
    this.role.set(role);
    try {
      sessionStorage.setItem(ADMIN_KEY_STORAGE, key);
    } catch {}
    this.resolveInitialCheck();
    if (becameAdmin) this.refreshExtinctAccessCookie();
  }

  clear(): void {
    this.stored.set(null);
    this.role.set('none');
    try {
      sessionStorage.removeItem(ADMIN_KEY_STORAGE);
    } catch {}
    this.resolveInitialCheck();
    this.clearExtinctAccessCookie();
  }

  lock(): void {
    let route = this.router.routerState.snapshot.root;
    while (route.firstChild) route = route.firstChild;
    const keyHolderOnly = route.data['keyHolderOnly'] === true;
    this.clear();
    if (keyHolderOnly) this.router.navigate(['/'], { replaceUrl: true });
  }

  waitForInitialCheck(): Observable<void> {
    return this.initialCheck.asObservable().pipe(take(1));
  }

  verify(key: string): Observable<AdminRole | null> {
    return this.http
      .get<{ role?: unknown }>(this.checkUrl, { headers: { [ADMIN_KEY_HEADER]: key } })
      .pipe(
        map((response) => {
          const role = response?.role;
          if (role !== 'admin' && role !== 'tester') throw new Error('Unexpected role response.');
          return role;
        }),
        catchError((error: unknown) =>
          error instanceof HttpErrorResponse && error.status === 401
            ? of(null)
            : throwError(() => error),
        ),
      );
  }

  private restore(key: string): void {
    this.verify(key).subscribe({
      next: (role) => {
        if (this.stored() === key) {
          if (role) {
            const becameAdmin = role === 'admin' && this.role() !== 'admin';
            this.role.set(role);
            if (becameAdmin) this.refreshExtinctAccessCookie();
          } else {
            this.clear();
          }
        }
        this.resolveInitialCheck();
      },
      error: () => {
        if (this.stored() === key) this.role.set('none');
        this.resolveInitialCheck();
      },
    });
  }

  private resolveInitialCheck(): void {
    if (this.initialCheckResolved) return;
    this.initialCheckResolved = true;
    this.initialCheck.next();
    this.initialCheck.complete();
  }

  private refreshExtinctAccessCookie(): void {
    this.http
      .post<void>(this.extinctAccessUrl, null)
      .pipe(catchError(() => EMPTY))
      .subscribe();
  }

  private clearExtinctAccessCookie(): void {
    this.http
      .delete<void>(this.extinctAccessUrl)
      .pipe(catchError(() => EMPTY))
      .subscribe();
  }
}

function readStoredKey(): string | null {
  try {
    return sessionStorage.getItem(ADMIN_KEY_STORAGE) || null;
  } catch {
    return null;
  }
}
