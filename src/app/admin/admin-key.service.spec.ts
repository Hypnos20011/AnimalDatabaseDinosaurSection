import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { adminKeyInterceptor } from './admin-key.interceptor';
import { ADMIN_KEY_HEADER, ADMIN_KEY_STORAGE, AdminKeyService } from './admin-key.service';

describe('AdminKeyService', () => {
  let service: AdminKeyService;
  let http: HttpTestingController;

  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        provideRouter([]),
        provideHttpClient(withInterceptors([adminKeyInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    service = TestBed.inject(AdminKeyService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
    sessionStorage.clear();
  });

  it('keeps an admin role after the check endpoint accepts the key', () => {
    let role: string | null = 'unset';
    service.verify('test-key').subscribe((result) => (role = result));
    const request = http.expectOne('/api/admin/check');
    expect(request.request.headers.get(ADMIN_KEY_HEADER)).toBe('test-key');
    request.flush({ role: 'admin' });
    expect(role).toBe('admin');
    service.set('test-key', 'admin');
    expect(service.unlocked()).toBe(true);
    expect(sessionStorage.getItem(ADMIN_KEY_STORAGE)).toBe('test-key');
    http
      .expectOne({ method: 'POST', url: '/api/extinct-access' })
      .flush(null, { status: 204, statusText: 'No Content' });
    service.lock();
    http
      .expectOne({ method: 'DELETE', url: '/api/extinct-access' })
      .flush(null, { status: 204, statusText: 'No Content' });
    expect(service.role()).toBe('none');
    expect(sessionStorage.getItem(ADMIN_KEY_STORAGE)).toBeNull();
  });

  it('treats a 401 as the wrong key', () => {
    let role: string | null = 'unset';
    service.verify('nope').subscribe((result) => (role = result));
    http
      .expectOne('/api/admin/check')
      .flush({ title: 'Unauthorized' }, { status: 401, statusText: 'Unauthorized' });
    expect(role).toBeNull();
  });

  it('refreshes the extinct cookie when the role becomes admin', () => {
    service.set('mock-admin-key', 'admin');
    const request = http.expectOne({ method: 'POST', url: '/api/extinct-access' });
    expect(request.request.headers.get(ADMIN_KEY_HEADER)).toBe('mock-admin-key');
    request.flush(null, { status: 204, statusText: 'No Content' });

    service.set('mock-replacement-admin-key', 'admin');
    http.expectNone('/api/extinct-access');
  });

  it('does not refresh the extinct cookie for testers or visitors', () => {
    service.set('mock-tester-key', 'tester');
    http.expectNone('/api/extinct-access');
    service.clear();
    const request = http.expectOne({ method: 'DELETE', url: '/api/extinct-access' });
    request.flush(null, { status: 204, statusText: 'No Content' });
    http.expectNone({ method: 'POST', url: '/api/extinct-access' });
  });

  it('removes the extinct cookie when the key is cleared', () => {
    service.set('mock-admin-key', 'admin');
    http
      .expectOne({ method: 'POST', url: '/api/extinct-access' })
      .flush(null, { status: 204, statusText: 'No Content' });

    service.clear();
    const request = http.expectOne({ method: 'DELETE', url: '/api/extinct-access' });
    expect(request.request.headers.has(ADMIN_KEY_HEADER)).toBe(false);
    request.flush(null, { status: 204, statusText: 'No Content' });
  });
});

describe('AdminKeyService stored admin role', () => {
  let service: AdminKeyService;
  let http: HttpTestingController;

  beforeEach(() => {
    sessionStorage.clear();
    sessionStorage.setItem(ADMIN_KEY_STORAGE, 'mock-restored-admin-key');
    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        provideRouter([]),
        provideHttpClient(withInterceptors([adminKeyInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    service = TestBed.inject(AdminKeyService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
    sessionStorage.clear();
  });

  it('refreshes the extinct cookie after the stored admin key is verified', async () => {
    await Promise.resolve();
    const check = http.expectOne('/api/admin/check');
    expect(check.request.headers.get(ADMIN_KEY_HEADER)).toBe('mock-restored-admin-key');
    check.flush({ role: 'admin' });

    expect(service.role()).toBe('admin');
    const refresh = http.expectOne({ method: 'POST', url: '/api/extinct-access' });
    expect(refresh.request.headers.get(ADMIN_KEY_HEADER)).toBe('mock-restored-admin-key');
    refresh.flush(null, { status: 204, statusText: 'No Content' });
  });
});
