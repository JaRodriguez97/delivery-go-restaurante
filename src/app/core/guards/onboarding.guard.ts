import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

export const restaurantOnboardingGuard: CanActivateFn = () => {
  const router = inject(Router);
  const authService = inject(AuthService);

  return authService.onboardingSignal()
    ? router.createUrlTree(['/login'])
    : true;
};

export const restaurantAuthEntryGuard: CanActivateFn = () => {
  const router = inject(Router);
  const authService = inject(AuthService);
  return authService.isAuthenticated()
    ? router.createUrlTree(['/home-dashboard'])
    : true;
};

export const restaurantAuthGuard: CanActivateFn = () => {
  const router = inject(Router);
  const authService = inject(AuthService);
  return authService.isAuthenticated()
    ? true
    : router.createUrlTree(['/login']);
};
