import { Routes } from '@angular/router';
import {
  adminGuard,
  adminOnlyGuard,
  adminPageGuard,
  extinctAccessGuard,
} from './admin/admin.guard';
import { DinosaursList } from './dinosaurs-list/dinosaurs-list';

export const routes: Routes = [
  {
    path: '',
    component: DinosaursList,
    canActivate: [extinctAccessGuard],
    title: 'Extinct animals · Unusual Animals',
  },
  {
    path: 'admin',
    loadComponent: () => import('./admin/admin-unlock').then((module) => module.AdminUnlock),
    canActivate: [adminPageGuard],
    title: 'Admin · Unusual Animals',
  },
  {
    path: 'admin/review',
    loadComponent: () =>
      import('./admin/review/dinosaur-review').then((module) => module.DinosaurReview),
    canActivate: [extinctAccessGuard, adminOnlyGuard],
    title: 'Review · Unusual Animals',
    data: { keyHolderOnly: true },
  },
  {
    path: 'add',
    loadComponent: () => import('./admin/add-redirect').then((module) => module.AddRedirect),
    canActivate: [extinctAccessGuard],
    title: 'Add extinct animal · Unusual Animals',
  },
  {
    path: 'new',
    loadComponent: () =>
      import('./dinosaur-form/dinosaur-form').then((module) => module.DinosaurForm),
    canActivate: [extinctAccessGuard, adminGuard],
    title: 'Add extinct animal · Unusual Animals',
    data: { keyHolderOnly: true },
  },
  {
    path: ':id/edit',
    loadComponent: () =>
      import('./dinosaur-form/dinosaur-form').then((module) => module.DinosaurForm),
    canActivate: [extinctAccessGuard, adminGuard],
    title: 'Edit extinct animal · Unusual Animals',
    data: { keyHolderOnly: true },
  },
  {
    path: ':id',
    loadComponent: () =>
      import('./dinosaur-detail/dinosaur-detail').then((module) => module.DinosaurDetail),
    canActivate: [extinctAccessGuard],
    title: 'Unusual Animals',
  },
  { path: '**', redirectTo: '' },
];
