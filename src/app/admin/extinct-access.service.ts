import { HttpClient } from '@angular/common/http';
import { effect, inject, Injectable, signal } from '@angular/core';
import { catchError, filter, map, Observable, of, startWith, Subject, switchMap, take } from 'rxjs';
import { environment } from '../../environments/environment';
import { AdminKeyService, AdminRoleState } from './admin-key.service';

interface ExtinctAccessResponse {
  adminOnly: boolean;
  allowed: boolean;
}

@Injectable({ providedIn: 'root' })
export class ExtinctAccessService {
  readonly accessUrl = `${environment.apiUrl}/extinct-access`;
  readonly adminOnly = signal(true);
  readonly allowed = signal(false);
  readonly ready = signal(false);
  private readonly http = inject(HttpClient);
  private readonly admin = inject(AdminKeyService);
  private readonly initialCheckComplete = signal(false);
  private readonly requests = new Subject<AdminRoleState>();
  private readonly changes = new Subject<void>();
  private resolvedRole: AdminRoleState | null = null;
  private deniedRole: AdminRoleState | null = null;

  constructor() {
    this.requests
      .pipe(
        switchMap((role) =>
          this.http.get<unknown>(this.accessUrl).pipe(
            map((response) => ({ response: parseAccess(response), role })),
            catchError(() => of({ response: null, role })),
          ),
        ),
      )
      .subscribe(({ response, role }) => this.apply(response, role));

    effect(() => {
      if (!this.initialCheckComplete()) return;
      const role = this.admin.role();
      this.ready.set(false);
      if (this.deniedRole !== role) this.deniedRole = null;
      this.requests.next(role);
    });

    this.admin
      .waitForInitialCheck()
      .pipe(take(1))
      .subscribe(() => this.initialCheckComplete.set(true));
  }

  waitForAccess(): Observable<void> {
    return this.changes.pipe(
      startWith(undefined),
      filter(() => this.ready() && this.resolvedRole === this.admin.role()),
      take(1),
      map(() => undefined),
    );
  }

  denyAccess(): void {
    const role = this.admin.role();
    this.deniedRole = role;
    this.apply(null, role);
  }

  private apply(response: ExtinctAccessResponse | null, role: AdminRoleState): void {
    this.adminOnly.set(response?.adminOnly ?? true);
    this.allowed.set(this.deniedRole === role ? false : (response?.allowed ?? role === 'admin'));
    this.resolvedRole = role;
    this.ready.set(true);
    this.changes.next();
  }
}

function parseAccess(value: unknown): ExtinctAccessResponse | null {
  if (!value || typeof value !== 'object') return null;
  const response = value as Record<string, unknown>;
  if (typeof response['adminOnly'] !== 'boolean' || typeof response['allowed'] !== 'boolean') {
    return null;
  }
  return { adminOnly: response['adminOnly'], allowed: response['allowed'] };
}
