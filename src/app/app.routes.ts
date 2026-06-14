import { Routes } from '@angular/router';
import {
  restaurantAuthEntryGuard,
  restaurantAuthGuard,
  restaurantOnboardingGuard,
} from './core/guards/onboarding.guard';

export const routes: Routes = [
  {
    path: '',
    redirectTo: 'welcome',
    pathMatch: 'full',
  },
  {
    path: 'welcome',
    canActivate: [restaurantOnboardingGuard],
    loadComponent: () =>
      import('./welcome/welcome.page').then((m) => m.WelcomePage),
  },
  {
    path: 'registration-requirements',
    canActivate: [restaurantOnboardingGuard],
    loadComponent: () =>
      import('./registration-requirements/registration-requirements.page').then(
        (m) => m.RegistrationRequirementsPage
      ),
  },
  {
    path: 'restaurant-registration',
    canActivate: [restaurantOnboardingGuard],
    loadComponent: () =>
      import('./restaurant-registration/restaurant-registration.page').then(
        (m) => m.RestaurantRegistrationPage
      ),
  },
  {
    path: 'submission-confirmation',
    canActivate: [restaurantOnboardingGuard],
    loadComponent: () =>
      import('./submission-confirmation/submission-confirmation.page').then(
        (m) => m.SubmissionConfirmationPage
      ),
  },
  {
    path: 'login',
    canActivate: [restaurantAuthEntryGuard],
    loadComponent: () => import('./login/login.page').then((m) => m.LoginPage),
  },
  {
    path: 'otp-verification',
    canActivate: [restaurantAuthEntryGuard],
    loadComponent: () =>
      import('./otp-verification/otp-verification.page').then(
        (m) => m.OtpVerificationPage
      ),
  },
  {
    path: 'home-dashboard',
    canActivate: [restaurantAuthGuard],
    loadComponent: () =>
      import('./home-dashboard/home-dashboard.page').then(
        (m) => m.HomeDashboardPage
      ),
  },
  {
    path: 'orders-dashboard',
    canActivate: [restaurantAuthGuard],
    loadComponent: () =>
      import('./orders-dashboard/orders-dashboard.page').then(
        (m) => m.OrdersDashboardPage
      ),
  },
  {
    path: 'create-order',
    canActivate: [restaurantAuthGuard],
    loadComponent: () =>
      import('./create-order/create-order.page').then((m) => m.CreateOrderPage),
  },
  {
    path: 'order-history',
    canActivate: [restaurantAuthGuard],
    loadComponent: () =>
      import('./order-history/order-history.page').then(
        (m) => m.OrderHistoryPage
      ),
  },
  {
    path: 'restaurant-profile',
    canActivate: [restaurantAuthGuard],
    loadComponent: () =>
      import('./restaurant-profile/restaurant-profile.page').then(
        (m) => m.RestaurantProfilePage
      ),
  },
  {
    path: 'order-detail/:id',
    canActivate: [restaurantAuthGuard],
    loadComponent: () =>
      import('./order-detail/order-detail.page').then((m) => m.OrderDetailPage),
  },
  {
    path: 'order-detail',
    redirectTo: 'orders-dashboard',
    pathMatch: 'full',
  },
  {
    path: '**',
    redirectTo: 'welcome',
  },
];
