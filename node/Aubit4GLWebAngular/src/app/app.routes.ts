import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    redirectTo: '/login',
    pathMatch: 'full'
  },
  {
    path: 'login',
    loadComponent: () => import('./features/auth/login.component').then(m => m.LoginComponent)
  },
  {
    path: 'workspace',
    loadComponent: () => import('./features/workspace/workspace.component').then(m => m.WorkspaceComponent)
  },
  {
    path: 'app',
    loadComponent: () => import('./features/workspace/workspace.component').then(m => m.WorkspaceComponent)
  },
  {
    path: 'error',
    loadComponent: () => import('./features/error/error.component').then(m => m.ErrorComponent)
  },
  {
    path: '404',
    loadComponent: () => import('./features/error/error.component').then(m => m.ErrorComponent)
  },
  {
    path: '**',
    redirectTo: '/404'
  }
];
