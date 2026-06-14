import { Component } from '@angular/core';
import { IonContent } from '@ionic/angular/standalone';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-otp-verification',
  templateUrl: 'otp-verification.page.html',
  styleUrls: ['otp-verification.page.scss'],
  standalone: true,
  imports: [IonContent, RouterLink],
})
export class OtpVerificationPage {}
