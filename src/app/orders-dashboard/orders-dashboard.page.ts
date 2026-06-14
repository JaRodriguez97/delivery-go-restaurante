import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { IonContent } from '@ionic/angular/standalone';
import { RouterLink } from '@angular/router';
import { OrderService } from '../core/services/order.service';
import { Subscription, interval } from 'rxjs';

@Component({
  selector: 'app-orders-dashboard',
  templateUrl: 'orders-dashboard.page.html',
  styleUrls: ['orders-dashboard.page.scss'],
  standalone: true,
  imports: [CommonModule, IonContent, RouterLink],
})
export class OrdersDashboardPage implements OnInit, OnDestroy {
  orders: any[] = [];
  private refreshSub?: Subscription;

  constructor(private readonly orderService: OrderService) {}

  ngOnInit(): void {
    this.loadTodayOrders();

    this.refreshSub = interval(5000).subscribe(() => {
      this.loadTodayOrders();
    });
  }

  ionViewWillEnter(): void {
    this.loadTodayOrders();
  }

  ngOnDestroy(): void {
    this.refreshSub?.unsubscribe();
  }

  private loadTodayOrders(): void {
    const dayStart = new Date();
    dayStart.setHours(0, 0, 0, 0);

    const dayEnd = new Date();
    dayEnd.setHours(23, 59, 59, 999);

    this.orderService
      .getOrders({
        limit: 50,
        dateFrom: dayStart.toISOString(),
        dateTo: dayEnd.toISOString(),
      })
      .subscribe((response) => {
        this.orders = response?.data ?? [];
      });
  }

  get pendingOrders(): any[] {
    return this.orders.filter((order) =>
      ['PENDING', 'CONFIRMED'].includes((order.status ?? '').toUpperCase())
    );
  }

  get preparingOrders(): any[] {
    return this.orders.filter((order) =>
      ['PREPARING', 'READY', 'ASSIGNED'].includes(
        (order.status ?? '').toUpperCase()
      )
    );
  }

  formatOrderCode(id: string): string {
    return `#${(id ?? '').slice(0, 8).toUpperCase()}`;
  }

  formatMoney(value: number | null | undefined): string {
    const amount = Number(value ?? 0);
    return `$ ${amount.toLocaleString('es-CO', { maximumFractionDigits: 0 })}`;
  }

  getTimeAgoLabel(createdAt: string | Date | undefined): string {
    if (!createdAt) {
      return 'Hace un momento';
    }

    const created = new Date(createdAt).getTime();
    const diffMin = Math.max(0, Math.floor((Date.now() - created) / 60000));

    if (diffMin < 1) {
      return 'Hace menos de 1 min';
    }

    if (diffMin < 60) {
      return `Hace ${diffMin} min`;
    }

    const hours = Math.floor(diffMin / 60);
    return `Hace ${hours} h`;
  }

  getPreparationEta(order: any): string {
    const status = (order?.status ?? '').toUpperCase();
    if (status === 'READY' || status === 'ASSIGNED') {
      return '00 min';
    }

    const createdAt = order?.createdAt
      ? new Date(order.createdAt).getTime()
      : 0;
    const elapsed = createdAt
      ? Math.max(0, Math.floor((Date.now() - createdAt) / 60000))
      : 0;
    const remaining = Math.max(0, 20 - elapsed);

    return `${remaining.toString().padStart(2, '0')} min`;
  }

  getPreparationLabel(order: any): string {
    const status = (order?.status ?? '').toUpperCase();
    if (status === 'READY') {
      return 'Listo';
    }
    if (status === 'ASSIGNED') {
      return 'Repartidor asignado';
    }
    return 'Cocinando';
  }

  getRiderLabel(order: any): string {
    return order?.riderName || 'Esperando repartidor';
  }
}
