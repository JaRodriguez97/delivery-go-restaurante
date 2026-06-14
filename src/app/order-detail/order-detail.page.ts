import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { IonContent } from '@ionic/angular/standalone';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { OrderService } from '../core/services/order.service';

@Component({
  selector: 'app-order-detail',
  templateUrl: 'order-detail.page.html',
  styleUrls: ['order-detail.page.scss'],
  standalone: true,
  imports: [CommonModule, IonContent, RouterLink],
})
export class OrderDetailPage implements OnInit {
  loading = true;
  actionLoading = false;
  errorMessage = '';
  order: any | null = null;

  constructor(
    private readonly route: ActivatedRoute,
    private readonly orderService: OrderService
  ) {}

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (!id) {
      this.loading = false;
      this.errorMessage = 'No se encontró el identificador de la orden.';
      return;
    }

    this.loadOrder(id);
  }

  private loadOrder(id: string): void {
    this.orderService.getOrderById(id).subscribe({
      next: (response) => {
        this.order = response;
        this.loading = false;
      },
      error: (error) => {
        this.loading = false;
        this.errorMessage =
          error?.error?.error ||
          'No fue posible cargar los detalles de la orden.';
      },
    });
  }

  get canStartPreparing(): boolean {
    const status = String(this.order?.status ?? '').toUpperCase();
    return ['PENDING', 'CONFIRMED'].includes(status);
  }

  startPreparing(): void {
    if (!this.order?.id || !this.canStartPreparing || this.actionLoading) {
      return;
    }

    this.actionLoading = true;
    this.errorMessage = '';

    this.orderService.startPreparing(this.order.id).subscribe({
      next: () => {
        this.actionLoading = false;
        this.loading = true;
        this.loadOrder(this.order.id);
      },
      error: (error) => {
        this.actionLoading = false;
        this.errorMessage =
          error?.error?.error ||
          'No fue posible iniciar preparación del pedido.';
      },
    });
  }

  formatOrderCode(id?: string): string {
    return `#${(id ?? '').slice(0, 8).toUpperCase()}`;
  }

  formatMoney(value: number | null | undefined): string {
    const amount = Number(value ?? 0);
    return `$ ${amount.toLocaleString('es-CO', { maximumFractionDigits: 0 })}`;
  }

  formatDate(value: string | Date | undefined): string {
    if (!value) {
      return 'Sin fecha';
    }

    return new Date(value).toLocaleString('es-CO', {
      hour: '2-digit',
      minute: '2-digit',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  }

  formatCustomerEmail(value: string | undefined): string {
    const email = String(value ?? '').trim();
    if (!email) {
      return 'Sin email registrado';
    }

    const syntheticSuffix = '@deliverygo.local';
    if (!email.endsWith(syntheticSuffix)) {
      return email;
    }

    const local = email.slice(0, -syntheticSuffix.length);
    const halfLen = Math.max(4, Math.floor(local.length / 2));
    const shortLocal = local.slice(0, halfLen);

    return `${shortLocal}...${syntheticSuffix}`;
  }

  get timelineStages(): Array<{
    key: string;
    label: string;
    description: string;
    icon: string;
    statuses: string[];
  }> {
    return [
      {
        key: 'created',
        label: 'Creado',
        description: 'Pedido recibido',
        icon: 'check',
        statuses: ['PENDING', 'CONFIRMED'],
      },
      {
        key: 'preparing',
        label: 'En preparación',
        description: 'Esperando confirmación de cocina',
        icon: 'skillet',
        statuses: ['PREPARING', 'READY'],
      },
      {
        key: 'assigned',
        label: 'Asignado',
        description: 'Repartidor asignado',
        icon: 'person_add',
        statuses: ['ASSIGNED'],
      },
      {
        key: 'on_route',
        label: 'En camino',
        description: 'Ruta hacia el cliente',
        icon: 'sports_motorsports',
        statuses: ['PICKED_UP', 'IN_TRANSIT'],
      },
      {
        key: 'delivered',
        label: 'Entregado',
        description: 'Finalización del pedido',
        icon: 'flag',
        statuses: ['DELIVERED'],
      },
    ];
  }

  private currentStatusIndex(): number {
    const status = String(this.order?.status ?? '').toUpperCase();
    const idx = this.timelineStages.findIndex((stage) =>
      stage.statuses.includes(status)
    );

    return idx >= 0 ? idx : 0;
  }

  getStageState(index: number): 'completed' | 'current' | 'pending' {
    const current = this.currentStatusIndex();
    if (index < current) {
      return 'completed';
    }
    if (index === current) {
      return 'current';
    }
    return 'pending';
  }

  getStatusTimestamp(stageStatuses: string[]): string | null {
    const history: Array<{ status: string; changedAt: string | Date }> =
      this.order?.statusHistory ?? [];
    const match = history.find((entry) =>
      stageStatuses.includes(String(entry.status ?? '').toUpperCase())
    );

    return match?.changedAt ? this.formatDate(match.changedAt) : null;
  }

  get totalOrderAmount(): number {
    return (
      Number(this.order?.totalAmount ?? 0) +
      Number(this.order?.deliveryFee ?? 0)
    );
  }

  get deliveryDistanceKm(): number {
    return Number(this.order?.deliveryDistanceKm ?? 0);
  }
}
