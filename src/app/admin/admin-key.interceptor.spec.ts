import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideZonelessChangeDetection, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { AdminRoleState } from './admin-key.service';
import { adminKeyInterceptor } from './admin-key.interceptor';
import { ExtinctAccessService } from './extinct-access.service';
import { AdminKeyService } from './admin-key.service';

describe('adminKeyInterceptor extinct lock handling', () => {
  let http: HttpTestingController;
  const role = signal<AdminRoleState>('tester');
  const key = signal<string | null>('mock-tester-key');
  const clear = vi.fn(() => {
    role.set('none');
    key.set(null);
  });
  const denyAccess = vi.fn();

  beforeEach(() => {
    role.set('tester');
    key.set('mock-tester-key');
    clear.mockClear();
    denyAccess.mockClear();
    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        provideRouter([]),
        provideHttpClient(withInterceptors([adminKeyInterceptor])),
        provideHttpClientTesting(),
        {
          provide: AdminKeyService,
          useValue: { role, key, checkUrl: '/api/admin/check', clear },
        },
        { provide: ExtinctAccessService, useValue: { denyAccess } },
      ],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('suppresses forbidden extinct data and routes a tester back to the list', () => {
    const router = TestBed.inject(Router);
    const navigate = vi.spyOn(router, 'navigate');
    let failed = false;
    TestBed.inject(HttpClient)
      .get('/api/extinct')
      .subscribe({
        error: () => (failed = true),
      });
    http
      .expectOne('/api/extinct')
      .flush({ title: 'Forbidden' }, { status: 403, statusText: 'Forbidden' });
    expect(failed).toBe(true);
    expect(denyAccess).toHaveBeenCalledOnce();
    expect(navigate).toHaveBeenCalledWith(['/']);
  });

  it('keeps sending a visitor with no key to the unlock page after an extinct 401', () => {
    role.set('none');
    key.set(null);
    const router = TestBed.inject(Router);
    const navigate = vi.spyOn(router, 'navigate');
    let failed = false;
    TestBed.inject(HttpClient)
      .get('/api/extinct')
      .subscribe({
        error: () => (failed = true),
      });
    http
      .expectOne('/api/extinct')
      .flush({ title: 'Unauthorized' }, { status: 401, statusText: 'Unauthorized' });

    expect(failed).toBe(true);
    expect(clear).toHaveBeenCalledOnce();
    expect(navigate).toHaveBeenCalledWith(['/admin'], { queryParams: {} });
  });

  it('does not redirect or clear the key for an extinct-access cookie failure', () => {
    const router = TestBed.inject(Router);
    const navigate = vi.spyOn(router, 'navigate');
    let failed = false;
    TestBed.inject(HttpClient)
      .post('/api/extinct-access', null)
      .subscribe({
        error: () => (failed = true),
      });
    http
      .expectOne('/api/extinct-access')
      .flush({ title: 'Unauthorized' }, { status: 401, statusText: 'Unauthorized' });

    expect(failed).toBe(true);
    expect(clear).not.toHaveBeenCalled();
    expect(navigate).not.toHaveBeenCalled();
  });
});
