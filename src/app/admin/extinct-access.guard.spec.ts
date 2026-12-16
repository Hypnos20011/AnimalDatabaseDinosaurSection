import {
  EnvironmentInjector,
  provideZonelessChangeDetection,
  runInInjectionContext,
  signal,
} from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  ActivatedRouteSnapshot,
  provideRouter,
  Router,
  RouterStateSnapshot,
  UrlTree,
} from '@angular/router';
import { firstValueFrom, Observable, of } from 'rxjs';
import { routes } from '../app.routes';
import { AdminRoleState } from './admin-key.service';
import { extinctAccessGuard } from './admin.guard';
import { ExtinctAccessService } from './extinct-access.service';
import { AdminKeyService } from './admin-key.service';

describe('extinctAccessGuard', () => {
  const role = signal<AdminRoleState>('none');
  const allowed = signal(false);
  const access = { allowed, waitForAccess: () => of(undefined) };
  const admin = { role };

  beforeEach(() => {
    role.set('none');
    allowed.set(false);
    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        provideRouter([]),
        { provide: ExtinctAccessService, useValue: access },
        { provide: AdminKeyService, useValue: admin },
      ],
    });
  });

  async function check(path: string, url: string): Promise<boolean | UrlTree> {
    const injector = TestBed.inject(EnvironmentInjector);
    const result = runInInjectionContext(injector, () =>
      extinctAccessGuard(
        { routeConfig: { path } } as ActivatedRouteSnapshot,
        { url } as RouterStateSnapshot,
      ),
    );
    return firstValueFrom(result as Observable<boolean | UrlTree>);
  }

  it('sends a locked visitor to the unlock page with a return URL', async () => {
    const result = await check('12', '/12');
    expect(TestBed.inject(Router).serializeUrl(result as UrlTree)).toBe('/admin?returnUrl=%2F12');
  });

  it('redirects a locked tester to the list route and allows that route for the shell message', async () => {
    role.set('tester');
    expect(TestBed.inject(Router).serializeUrl((await check('12', '/12')) as UrlTree)).toBe('/');
    expect(await check('', '/')).toBe(true);
  });

  it('allows an admin and everyone when the server lock is off', async () => {
    role.set('admin');
    allowed.set(true);
    expect(await check('12', '/12')).toBe(true);
    role.set('tester');
    expect(await check('12', '/12')).toBe(true);
    role.set('none');
    expect(await check('12', '/12')).toBe(true);
  });

  it('leaves the admin unlock route outside the extinct-access guard', () => {
    expect(routes.find((route) => route.path === 'admin')?.canActivate).not.toContain(
      extinctAccessGuard,
    );
    expect(routes.find((route) => route.path === 'add')?.canActivate).toContain(extinctAccessGuard);
  });
});
