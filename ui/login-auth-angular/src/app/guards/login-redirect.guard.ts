import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '@app/services/auth.service';

export const loginRedirectGuard: CanActivateFn = async () => {
  const authService = inject(AuthService);
  const router = inject(Router);

  await authService.refreshSession();

  if (authService.isAuthenticated) {
    return router.parseUrl('/dashboard');
  }

  return true;
};
