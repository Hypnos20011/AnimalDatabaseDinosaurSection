import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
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
        provideHttpClient(),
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
    service.lock();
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
});
