import { Component, computed, signal } from '@angular/core';
import { IonContent } from '@ionic/angular/standalone';
import { Router, RouterLink } from '@angular/router';

const REQUIREMENTS_CHECKS_KEY = 'restaurant_requirements_checks';

type RequirementsChecks = {
  ownerData: boolean;
  restaurantData: boolean;
  addressSchedule: boolean;
  commercialLicense: boolean;
};

@Component({
  selector: 'app-registration-requirements',
  templateUrl: 'registration-requirements.page.html',
  styleUrls: ['registration-requirements.page.scss'],
  standalone: true,
  imports: [IonContent, RouterLink],
})
export class RegistrationRequirementsPage {
  readonly checks = signal<RequirementsChecks>(this.readStoredChecks());

  readonly canContinue = computed(() => {
    const current = this.checks();
    return (
      current.ownerData &&
      current.restaurantData &&
      current.addressSchedule &&
      current.commercialLicense
    );
  });

  constructor(private readonly router: Router) {}

  toggleCheck(
    key:
      | 'ownerData'
      | 'restaurantData'
      | 'addressSchedule'
      | 'commercialLicense'
  ): void {
    const current = this.checks();
    const next = {
      ...current,
      [key]: !current[key],
    };

    this.checks.set(next);

    if (typeof window !== 'undefined') {
      localStorage.setItem(REQUIREMENTS_CHECKS_KEY, JSON.stringify(next));
    }
  }

  goNext(): void {
    if (!this.canContinue()) {
      return;
    }

    this.router.navigateByUrl('/restaurant-registration');
  }

  private readStoredChecks(): RequirementsChecks {
    const fallback: RequirementsChecks = {
      ownerData: false,
      restaurantData: false,
      addressSchedule: false,
      commercialLicense: false,
    };

    if (typeof window === 'undefined') {
      return fallback;
    }

    const raw = localStorage.getItem(REQUIREMENTS_CHECKS_KEY);
    if (!raw) {
      return fallback;
    }

    try {
      return {
        ...fallback,
        ...(JSON.parse(raw) as Partial<RequirementsChecks>),
      };
    } catch {
      return fallback;
    }
  }
}
