import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Component, inject, provideZonelessChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AdminKeyService, ADMIN_KEY_HEADER } from './admin-key.service';
import { adminKeyInterceptor } from './admin-key.interceptor';
import { ExtinctAccessService } from './extinct-access.service';

@Component({ template: '' })
class AccessHost {
  readonly access = inject(ExtinctAccessService);
}

describe('ExtinctAccessService', () => {
  let fixture: ComponentFixture<AccessHost>;
  let service: ExtinctAccessService;
  let admin: AdminKeyService;
  let http: HttpTestingController;

  beforeEach(async () => {
    sessionStorage.clear();
    await TestBed.configureTestingModule({
      imports: [AccessHost],
      providers: [
        provideZonelessChangeDetection(),
        provideRouter([]),
        provideHttpClient(withInterceptors([adminKeyInterceptor])),
        provideHttpClientTesting(),
      ],
    }).compileComponents();
    admin = TestBed.inject(AdminKeyService);
    fixture = TestBed.createComponent(AccessHost);
    fixture.detectChanges();
    service = fixture.componentInstance.access;
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
    sessionStorage.clear();
  });

  it('uses the server access result and reloads with the key after a role change', () => {
    const initialRequest = http.expectOne('/api/extinct-access');
    expect(initialRequest.request.headers.has(ADMIN_KEY_HEADER)).toBe(false);
    initialRequest.flush({ adminOnly: true, allowed: false });
    expect(service.ready()).toBe(true);
    expect(service.allowed()).toBe(false);

    admin.set('mock-admin-key', 'admin');
    fixture.detectChanges();
    const refreshRequest = http.expectOne({ method: 'POST', url: '/api/extinct-access' });
    expect(refreshRequest.request.headers.get(ADMIN_KEY_HEADER)).toBe('mock-admin-key');
    refreshRequest.flush(null, { status: 204, statusText: 'No Content' });
    const adminRequest = http.expectOne({ method: 'GET', url: '/api/extinct-access' });
    expect(adminRequest.request.headers.get(ADMIN_KEY_HEADER)).toBe('mock-admin-key');
    adminRequest.flush({ adminOnly: true, allowed: true });
    expect(service.allowed()).toBe(true);
  });

  it('allows everyone when the server lock is off', () => {
    http.expectOne('/api/extinct-access').flush({ adminOnly: false, allowed: true });
    expect(service.adminOnly()).toBe(false);
    expect(service.allowed()).toBe(true);
  });

  it('fails closed for a non-admin when the access endpoint is unavailable', () => {
    http
      .expectOne('/api/extinct-access')
      .flush({ title: 'Not Found' }, { status: 404, statusText: 'Not Found' });
    expect(service.ready()).toBe(true);
    expect(service.adminOnly()).toBe(true);
    expect(service.allowed()).toBe(false);
  });

  it('keeps an admin allowed when the access endpoint fails', () => {
    http
      .expectOne('/api/extinct-access')
      .flush({ title: 'Not Found' }, { status: 404, statusText: 'Not Found' });
    expect(service.allowed()).toBe(false);
    admin.set('mock-admin-key', 'admin');
    fixture.detectChanges();
    http
      .expectOne({ method: 'POST', url: '/api/extinct-access' })
      .flush(null, { status: 204, statusText: 'No Content' });
    http
      .expectOne({ method: 'GET', url: '/api/extinct-access' })
      .flush({ title: 'Unavailable' }, { status: 503, statusText: 'Unavailable' });
    expect(service.allowed()).toBe(true);
  });
});
