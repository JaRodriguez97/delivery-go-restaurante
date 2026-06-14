import { Component } from '@angular/core';
import { IonContent } from '@ionic/angular/standalone';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-order-history',
  templateUrl: 'order-history.page.html',
  styleUrls: ['order-history.page.scss'],
  standalone: true,
  imports: [IonContent, RouterLink],
})
export class OrderHistoryPage {}
