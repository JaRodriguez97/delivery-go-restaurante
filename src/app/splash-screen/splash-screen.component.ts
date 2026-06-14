import { Component, signal } from '@angular/core';

@Component({
  selector: 'app-splash-screen',
  standalone: true,
  templateUrl: './splash-screen.component.html',
  styleUrl: './splash-screen.component.scss',
})
export class SplashScreenComponent {
  readonly visible = signal(true);
  readonly hiding = signal(false);

  constructor() {
    setTimeout(() => {
      this.hiding.set(true);
      setTimeout(() => this.visible.set(false), 500);
    }, 1800);
  }
}
