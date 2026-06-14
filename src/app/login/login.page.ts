import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { IonContent } from '@ionic/angular/standalone';
import { RouterLink } from '@angular/router';
import { AuthService } from '../core/services/auth.service';

@Component({
  selector: 'app-login',
  templateUrl: 'login.page.html',
  styleUrls: ['login.page.scss'],
  standalone: true,
  imports: [CommonModule, IonContent, RouterLink, ReactiveFormsModule],
})
export class LoginPage {
  errorMessage = '';

  readonly form = this.formBuilder.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(6)]],
  });

  constructor(
    private readonly formBuilder: FormBuilder,
    private readonly authService: AuthService,
    private readonly router: Router,
    private readonly route: ActivatedRoute
  ) {
    this.route.queryParamMap.subscribe((params) => {
      if (params.get('sessionExpired') === '1') {
        this.errorMessage = 'Sesion finalizada. Inicia sesion nuevamente.';
      }
    });
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const payload = this.form.getRawValue();
    this.errorMessage = '';

    this.authService
      .login({
        email: payload.email ?? '',
        password: payload.password ?? '',
      })
      .subscribe({
        next: () => {
          this.router.navigateByUrl('/home-dashboard', { replaceUrl: true });
        },
        error: (error) => {
          if (error?.error?.code === 'ACCOUNT_PENDING') {
            this.errorMessage =
              'Tu solicitud está en proceso de verificación. Por favor aguarda la aprobación del administrador.';
            return;
          }

          this.errorMessage =
            'No fue posible iniciar sesión. Verifica tus credenciales.';
        },
      });
  }

  goToRegistration(): void {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('restaurant_onboarding_complete');
    }

    this.router.navigateByUrl('/welcome');
  }
}
