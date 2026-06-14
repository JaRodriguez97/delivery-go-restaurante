import { Component } from '@angular/core';
import { IonContent } from '@ionic/angular/standalone';
import { Router } from '@angular/router';

@Component({
  selector: 'app-submission-confirmation',
  templateUrl: 'submission-confirmation.page.html',
  styleUrls: ['submission-confirmation.page.scss'],
  standalone: true,
  imports: [IonContent],
})
export class SubmissionConfirmationPage {
  constructor(private readonly router: Router) {}

  goToLogin(): void {
    if (typeof window !== 'undefined') {
      localStorage.setItem('restaurant_onboarding_complete', 'true');
    }

    this.router.navigateByUrl('/login', { replaceUrl: true });
  }
}
