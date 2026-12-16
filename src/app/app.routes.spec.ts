import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { routes } from './app.routes';
import { extinctAccessGuard } from './admin/admin.guard';

describe('routes', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideZonelessChangeDetection(), provideRouter(routes)],
    });
  });

  it('creates a valid route table and guards every extinct content route except admin unlock', () => {
    const configuredRoutes = TestBed.inject(Router).config;
    for (const path of ['', 'admin/review', 'add', 'new', ':id/edit', ':id']) {
      expect(configuredRoutes.find((route) => route.path === path)?.canActivate).toContain(
        extinctAccessGuard,
      );
    }
    expect(configuredRoutes.find((route) => route.path === 'admin')?.canActivate).not.toContain(
      extinctAccessGuard,
    );
  });
});
