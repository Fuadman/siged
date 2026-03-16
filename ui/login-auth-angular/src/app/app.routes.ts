import { Routes } from '@angular/router';
import { authGuard } from './guards/auth.guard';
import { loginRedirectGuard } from './guards/login-redirect.guard';
import { LoginComponent } from './components/login/login.component';
import { DashboardComponent } from './components/dashboard/dashboard.component';
import { LoginSuccessComponent } from './components/login-success/login-success.component';

export const routes: Routes = [
	{ path: 'login', component: LoginComponent, canActivate: [loginRedirectGuard] },
	{ path: 'login-success', component: LoginSuccessComponent },
	{ path: 'dashboard', component: DashboardComponent, canActivate: [authGuard] },
	{ path: '', pathMatch: 'full', redirectTo: 'login' },
	{ path: '**', redirectTo: 'login' },
];
