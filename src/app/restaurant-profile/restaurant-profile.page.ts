import { Component } from '@angular/core';
import { IonContent } from '@ionic/angular/standalone';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-restaurant-profile',
  templateUrl: 'restaurant-profile.page.html',
  styleUrls: ['restaurant-profile.page.scss'],
  standalone: true,
  imports: [IonContent, RouterLink],
})
export class RestaurantProfilePage {}
