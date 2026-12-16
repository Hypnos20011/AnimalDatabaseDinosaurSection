import { provideHttpClient } from '@angular/common/http';
import { Component, computed, provideZonelessChangeDetection, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { of } from 'rxjs';
import { App } from './app';
import { AdminKeyService, AdminRoleState } from './admin/admin-key.service';
import { ExtinctAccessService } from './admin/extinct-access.service';

@Component({ template: '<p>Admin unlock page</p>' })
class AdminUnlockPageStub {}

@Component({ template: '' })
class EmptyRouteStub {}

describe('App', () => {
  const role = signal<AdminRoleState>('none');
  const allowed = signal(true);
  const ready = signal(true);
  const admin = {
    role,
    unlocked: computed(() => role() !== 'none'),
    lock: vi.fn(),
  };
  const access = {
    adminOnly: signal(false),
    allowed,
    ready,
    waitForAccess: vi.fn(() => of(undefined)),
    denyAccess: vi.fn(),
  };

  beforeEach(async () => {
    role.set('none');
    allowed.set(true);
    ready.set(true);
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [
        provideZonelessChangeDetection(),
        provideRouter([
          { path: 'admin', component: AdminUnlockPageStub },
          { path: '**', component: EmptyRouteStub },
        ]),
        provideHttpClient(),
        { provide: AdminKeyService, useValue: admin },
        { provide: ExtinctAccessService, useValue: access },
      ],
    }).compileComponents();
  });

  it('uses the Unusual Animals header and links home and the dinosaur list', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelector('h1')?.textContent).toContain('Unusual Animals');
    expect(element.querySelector('.brand')?.getAttribute('href')).toBe('/');
    expect(element.querySelector('.footer-links a')?.getAttribute('href')).toBe('/');
    expect(element.textContent).toContain('Extinct animals');
    expect(element.textContent).toContain('Wikimedia Commons');
  });

  it('hides extinct navigation and replaces the outlet for a locked tester', () => {
    role.set('tester');
    allowed.set(false);
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelector('.site-nav [aria-current="page"]')).toBeNull();
    expect(element.querySelector('.site-nav [routerLink="/new"]')).toBeNull();
    expect(element.querySelector('router-outlet')).toBeNull();
    expect(element.textContent).toContain(
      'The extinct animals section is only available to the admin right now.',
    );
    expect(element.querySelector('.locked-notice a')?.getAttribute('href')).toBe('/');

    (element.querySelector('.mobile-menu-toggle') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(element.querySelector('.mobile-menu-sheet .is-active')).toBeNull();
    expect(element.querySelector('.mobile-menu-sheet [routerLink="/new"]')).toBeNull();
    expect(element.querySelector('.mobile-menu-sheet [routerLink="/admin"]')).toBeNull();
    expect(element.querySelector('.footer-links .lock')).not.toBeNull();
  });

  it('shows extinct navigation for an allowed admin', () => {
    role.set('admin');
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelector('.site-nav [aria-current="page"]')?.textContent).toContain(
      'Extinct animals',
    );
    expect(element.querySelector('.site-nav [routerLink="/new"]')?.textContent).toContain(
      'Add extinct animal',
    );
    expect(element.querySelector('.footer-links .lock')).not.toBeNull();
  });

  it('hides extinct navigation for a locked visitor', () => {
    allowed.set(false);
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelector('.site-nav [aria-current="page"]')).toBeNull();
    expect(element.querySelector('.site-nav [routerLink="/new"]')).toBeNull();
    expect(element.querySelector('.footer-links .admin')).not.toBeNull();
  });

  it('shows navigation for a tester when the server lock is off', () => {
    role.set('tester');
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelector('.site-nav [aria-current="page"]')).not.toBeNull();
    expect(element.querySelector('.site-nav [routerLink="/new"]')).not.toBeNull();
    expect(element.querySelector('.footer-links .lock')).not.toBeNull();
  });

  it('hides extinct links and old content while a new role access check is pending', () => {
    role.set('none');
    allowed.set(true);
    ready.set(false);
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelector('.site-nav [aria-current="page"]')).toBeNull();
    expect(element.querySelector('.site-nav [routerLink="/new"]')).toBeNull();
    expect(element.querySelector('router-outlet')).toBeNull();
    expect(element.textContent).toContain('Checking access to extinct animals');
  });

  it('keeps the admin unlock route available when extinct access is denied', async () => {
    role.set('none');
    allowed.set(false);
    ready.set(true);
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    await TestBed.inject(Router).navigateByUrl('/admin');
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelector('router-outlet')).not.toBeNull();
    expect(element.textContent).toContain('Admin unlock page');
  });
});
