import { Component, inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';

@Component({ template: '' })
export class AddRedirect {
  constructor() {
    const route = inject(ActivatedRoute);
    const router = inject(Router);
    void router.navigate(['/new'], {
      replaceUrl: true,
      queryParams: route.snapshot.queryParams,
    });
  }
}
