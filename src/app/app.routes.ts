import { Routes } from '@angular/router';

import { authGuard } from './core/guards/auth-guard';

import { Login } from './features/auth/login/login';
import { Register } from './features/auth/register/register';
import { Dashboard } from './features/dashboard/dashboard/dashboard';
import { CategoryComponent } from './features/category/category/category';
import { TransactionComponent } from './features/transaction/transaction/transaction';
import { Budget } from './features/budget/budget/budget';
import { Report } from './features/report/report/report';
import { Analytics } from './features/analytics/analytics';
import { Goals } from './features/goals/goals';
import { Profile } from './features/profile/profile';

export const routes: Routes = [
  {
    path: '',
    redirectTo: 'login',
    pathMatch: 'full'
  },
  {
    path: 'login',
    component: Login
  },
  {
    path: 'register',
    component: Register
  },
  {
    path: 'dashboard',
    component: Dashboard,
    canActivate: [authGuard]
  },
  {
    path: 'categories',
    component: CategoryComponent,
    canActivate: [authGuard]
  },
  {
    path: 'transactions',
    component: TransactionComponent,
    canActivate: [authGuard]
  },
  {
    path: 'budgets',
    component: Budget,
    canActivate: [authGuard]
  },
  {
    path: 'analytics',
    component: Analytics,
    canActivate: [authGuard]
  },
  {
    path: 'goals',
    component: Goals,
    canActivate: [authGuard]
  },
  {
    path: 'reports',
    component: Report,
    canActivate: [authGuard]
  },
  {
    path: 'profile',
    component: Profile,
    canActivate: [authGuard]
  },
  {
    path: '**',
    redirectTo: 'login'
  }
];
