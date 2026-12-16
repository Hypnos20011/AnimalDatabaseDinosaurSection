import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { map } from 'rxjs';
import { AdminKeyService } from './admin-key.service';
import { ExtinctAccessService } from './extinct-access.service';

export const extinctAccessGuard: CanActivateFn = (route, state) => {
  const access = inject(ExtinctAccessService);
  const admin = inject(AdminKeyService);
  const router = inject(Router);
  return access.waitForAccess().pipe(
    map(() => {
      if (access.allowed()) return true;
      if (admin.role() === 'tester') {
        return route.routeConfig?.path === '' ? true : router.createUrlTree(['/']);
      }
      return router.createUrlTree(['/admin'], { queryParams: { returnUrl: state.url } });
    }),
  );
};

export const adminGuard: CanActivateFn = (_route, state) => {
  const admin = inject(AdminKeyService);
  const router = inject(Router);
  return admin
    .waitForInitialCheck()
    .pipe(
      map(() =>
        admin.unlocked()
          ? true
          : router.createUrlTree(['/admin'], { queryParams: { returnUrl: state.url } }),
      ),
    );
};

export const adminOnlyGuard: CanActivateFn = (_route, state) => {
  const admin = inject(AdminKeyService);
  const router = inject(Router);
  return admin.waitForInitialCheck().pipe(
    map(() => {
      if (admin.role() === 'admin') return true;
      if (admin.role() === 'tester') return router.createUrlTree(['/']);
      return router.createUrlTree(['/admin'], { queryParams: { returnUrl: state.url } });
    }),
  );
};

export const adminPageGuard: CanActivateFn = () => {
  const admin = inject(AdminKeyService);
  const router = inject(Router);
  return admin
    .waitForInitialCheck()
    .pipe(map(() => (admin.role() === 'tester' ? router.createUrlTree(['/']) : true)));
};
