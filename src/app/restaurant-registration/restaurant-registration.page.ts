import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { IonContent } from '@ionic/angular/standalone';
import { RouterLink } from '@angular/router';
import { environment } from '../../environments/environment';

const REGISTRATION_DRAFT_KEY = 'restaurant_registration_draft';
const REQUIREMENTS_CHECKS_KEY = 'restaurant_requirements_checks';

@Component({
  selector: 'app-restaurant-registration',
  templateUrl: 'restaurant-registration.page.html',
  styleUrls: ['restaurant-registration.page.scss'],
  standalone: true,
  imports: [CommonModule, IonContent, RouterLink, ReactiveFormsModule],
})
export class RestaurantRegistrationPage {
  errorMessage = '';
  selectedLicenseFileName = '';
  selectedLicensePreviewUrl: string | null = null;
  selectedLicenseIsPdf = false;
  selectedCuisines: string[] = [];

  private selectedLicenseFile: File | null = null;

  get canSubmit(): boolean {
    return this.form.valid;
  }

  readonly form = this.formBuilder.group({
    ownerName: ['', [Validators.required]],
    phone: ['', [Validators.required, Validators.minLength(8)]],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(6)]],
    restaurantName: ['', [Validators.required]],
    address: ['', [Validators.required]],
    neighborhood: [''],
    licenseNumber: [''],
    prepTimeMinutes: [25],
    description: [''],
  });

  constructor(
    private readonly formBuilder: FormBuilder,
    private readonly http: HttpClient,
    private readonly router: Router
  ) {
    this.restoreDraft();
    this.form.valueChanges.subscribe((value) => {
      if (typeof window === 'undefined') {
        return;
      }

      const draft = {
        ...value,
        selectedCuisines: this.selectedCuisines,
      };
      localStorage.setItem(REGISTRATION_DRAFT_KEY, JSON.stringify(draft));
    });
  }

  toggleCuisine(cuisine: string): void {
    const index = this.selectedCuisines.indexOf(cuisine);
    if (index >= 0) {
      this.selectedCuisines.splice(index, 1);
    } else {
      this.selectedCuisines.push(cuisine);
    }

    if (typeof window !== 'undefined') {
      const value = this.form.getRawValue();
      localStorage.setItem(
        REGISTRATION_DRAFT_KEY,
        JSON.stringify({ ...value, selectedCuisines: this.selectedCuisines })
      );
    }
  }

  isCuisineSelected(cuisine: string): boolean {
    return this.selectedCuisines.includes(cuisine);
  }

  onLicenseSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0] ?? null;

    this.selectedLicenseFile = file;
    this.selectedLicenseFileName = file?.name ?? '';
    this.selectedLicenseIsPdf = Boolean(file?.type?.includes('pdf'));

    if (this.selectedLicensePreviewUrl) {
      URL.revokeObjectURL(this.selectedLicensePreviewUrl);
      this.selectedLicensePreviewUrl = null;
    }

    if (file && !this.selectedLicenseIsPdf) {
      this.selectedLicensePreviewUrl = URL.createObjectURL(file);
    }
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.errorMessage = '';
    const raw = this.form.getRawValue();
    const ownerName = (raw.ownerName ?? '').trim();
    const [firstName, ...lastNames] = ownerName.split(' ').filter(Boolean);
    const lastName = lastNames.join(' ') || 'Sin apellido';
    const formData = new FormData();

    formData.append('firstName', firstName);
    formData.append('lastName', lastName);
    formData.append('phone', raw.phone ?? '');
    formData.append('email', raw.email ?? '');
    formData.append('password', raw.password ?? '');
    formData.append('restaurantName', raw.restaurantName ?? '');
    formData.append('address', raw.address ?? '');
    formData.append('neighborhood', raw.neighborhood ?? '');
    formData.append('licenseNumber', raw.licenseNumber ?? '');
    formData.append('prepTimeMinutes', String(raw.prepTimeMinutes ?? ''));
    formData.append('cuisineTypes', JSON.stringify(this.selectedCuisines));

    if (raw.description) {
      formData.append('description', raw.description);
    }

    if (this.selectedLicenseFile) {
      formData.append('businessLicenseFile', this.selectedLicenseFile);
    }

    this.http
      .post(`${environment.apiUrl}/restaurants/register`, formData)
      .subscribe({
        next: () => {
          if (typeof window !== 'undefined') {
            localStorage.removeItem(REGISTRATION_DRAFT_KEY);
            localStorage.removeItem(REQUIREMENTS_CHECKS_KEY);
          }
          this.router.navigateByUrl('/submission-confirmation');
        },
        error: (error) => {
          this.errorMessage =
            error?.error?.error || 'No fue posible enviar la solicitud.';
        },
      });
  }

  private restoreDraft(): void {
    if (typeof window === 'undefined') {
      return;
    }

    const raw = localStorage.getItem(REGISTRATION_DRAFT_KEY);
    if (!raw) {
      return;
    }

    try {
      const draft = JSON.parse(raw) as {
        ownerName?: string;
        phone?: string;
        email?: string;
        password?: string;
        restaurantName?: string;
        address?: string;
        neighborhood?: string;
        licenseNumber?: string;
        prepTimeMinutes?: number;
        description?: string;
        selectedCuisines?: string[];
      };

      this.form.patchValue({
        ownerName: draft.ownerName ?? '',
        phone: draft.phone ?? '',
        email: draft.email ?? '',
        password: draft.password ?? '',
        restaurantName: draft.restaurantName ?? '',
        address: draft.address ?? '',
        neighborhood: draft.neighborhood ?? '',
        licenseNumber: draft.licenseNumber ?? '',
        prepTimeMinutes: draft.prepTimeMinutes ?? 25,
        description: draft.description ?? '',
      });

      this.selectedCuisines = Array.isArray(draft.selectedCuisines)
        ? draft.selectedCuisines.filter(Boolean)
        : [];
    } catch {
      localStorage.removeItem(REGISTRATION_DRAFT_KEY);
    }
  }
}
