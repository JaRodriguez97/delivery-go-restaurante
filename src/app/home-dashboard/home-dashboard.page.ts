import { CommonModule, isPlatformBrowser } from '@angular/common';
import {
  AfterViewInit,
  Component,
  ElementRef,
  Inject,
  OnDestroy,
  PLATFORM_ID,
  ViewChild,
} from '@angular/core';
import { IonContent } from '@ionic/angular/standalone';
import { RouterLink } from '@angular/router';
import { Capacitor } from '@capacitor/core';
import { Geolocation, Position } from '@capacitor/geolocation';
import { OrderService } from '../core/services/order.service';
import maplibregl, {
  Map as MapLibreMap,
  Marker as MapLibreMarker,
} from 'maplibre-gl';

type PreparationOrder = {
  orderId: string;
  restaurantName: string;
  elapsedMinutes: number;
};

type IncomingRider = {
  riderName: string;
  arrivalMinutes: number;
  assignedCount: number;
};

type ActiveDelivery = {
  statusLabel: string;
  estimatedTime: string;
  routeDescription: string;
  progressPercent: number;
};

@Component({
  selector: 'app-home-dashboard',
  templateUrl: 'home-dashboard.page.html',
  styleUrls: ['home-dashboard.page.scss'],
  standalone: true,
  imports: [CommonModule, IonContent, RouterLink],
})
export class HomeDashboardPage implements AfterViewInit, OnDestroy {
  @ViewChild('mapContainer') mapContainer?: ElementRef<HTMLDivElement>;

  preparationOrders: PreparationOrder[] = [];
  incomingRider: IncomingRider | null = null;
  activeDelivery: ActiveDelivery | null = null;

  private readonly isBrowser: boolean;
  private map: MapLibreMap | null = null;
  private userMarker: MapLibreMarker | null = null;
  private geolocationWatchId: string | number | null = null;
  private latestLocation: { latitude: number; longitude: number } | null = null;

  constructor(
    @Inject(PLATFORM_ID) platformId: object,
    private readonly orderService: OrderService
  ) {
    this.isBrowser = isPlatformBrowser(platformId);
  }

  async ngAfterViewInit(): Promise<void> {
    if (!this.isBrowser) {
      return;
    }

    await this.initializeMap();
    await this.startLocationTracking();

    // En Ionic el layout puede estabilizarse después del primer paint.
    queueMicrotask(() => this.map?.resize());
    setTimeout(() => this.map?.resize(), 250);

    this.loadTodayHistory();
  }

  ngOnDestroy(): void {
    if (!this.isBrowser) {
      return;
    }

    if (this.geolocationWatchId !== null) {
      if (
        Capacitor.isNativePlatform() &&
        typeof this.geolocationWatchId === 'string'
      ) {
        void Geolocation.clearWatch({ id: this.geolocationWatchId });
      }

      if (
        !Capacitor.isNativePlatform() &&
        typeof this.geolocationWatchId === 'number' &&
        navigator.geolocation
      ) {
        navigator.geolocation.clearWatch(this.geolocationWatchId);
      }

      this.geolocationWatchId = null;
    }

    this.userMarker?.remove();
    this.userMarker = null;

    this.map?.remove();
    this.map = null;
  }

  private async initializeMap(): Promise<void> {
    if (this.map || !this.mapContainer?.nativeElement) {
      return;
    }

    this.map = new maplibregl.Map({
      container: this.mapContainer.nativeElement,
      style: {
        version: 8,
        sources: {
          osm: {
            type: 'raster',
            tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
            tileSize: 256,
            attribution: '© OpenStreetMap contributors',
          },
        },
        layers: [
          {
            id: 'osm-raster',
            type: 'raster',
            source: 'osm',
            minzoom: 0,
            maxzoom: 19,
          },
        ],
      },
      center: [0, 20],
      zoom: 2,
      attributionControl: false,
    });

    this.map.addControl(new maplibregl.NavigationControl(), 'bottom-left');

    this.map.on('load', () => {
      this.map?.resize();

      if (this.latestLocation) {
        this.updateUserLocation(
          this.latestLocation.latitude,
          this.latestLocation.longitude
        );
      }
    });
  }

  private async startLocationTracking(): Promise<void> {
    if (!this.map) {
      return;
    }

    if (Capacitor.isNativePlatform()) {
      await this.startNativeLocationTracking();
      return;
    }

    this.startBrowserLocationTracking();
  }

  private async startNativeLocationTracking(): Promise<void> {
    try {
      const permissions = await Geolocation.checkPermissions();
      const hasPermission =
        permissions.location === 'granted' ||
        permissions.coarseLocation === 'granted';

      if (!hasPermission) {
        const requested = await Geolocation.requestPermissions({
          permissions: ['location', 'coarseLocation'],
        });
        const grantedAfterRequest =
          requested.location === 'granted' ||
          requested.coarseLocation === 'granted';

        if (!grantedAfterRequest) {
          return;
        }
      }

      const currentPosition = await Geolocation.getCurrentPosition({
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 10000,
      });

      this.updateUserLocation(
        currentPosition.coords.latitude,
        currentPosition.coords.longitude
      );

      this.geolocationWatchId = await Geolocation.watchPosition(
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 5000,
        },
        (position: Position | null) => {
          if (!position) {
            return;
          }

          this.updateUserLocation(
            position.coords.latitude,
            position.coords.longitude
          );
        }
      );
    } catch {
      // Si falla el plugin nativo, no rompemos el Home ni el mapa.
    }
  }

  private startBrowserLocationTracking(): void {
    if (!navigator.geolocation) {
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        this.updateUserLocation(
          position.coords.latitude,
          position.coords.longitude
        );
      },
      () => undefined,
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 10000,
      }
    );

    this.geolocationWatchId = navigator.geolocation.watchPosition(
      (position) => {
        this.updateUserLocation(
          position.coords.latitude,
          position.coords.longitude
        );
      },
      () => undefined,
      {
        enableHighAccuracy: true,
        maximumAge: 5000,
      }
    );
  }

  private updateUserLocation(latitude: number, longitude: number): void {
    this.latestLocation = { latitude, longitude };

    if (!this.map) {
      return;
    }

    if (!this.userMarker) {
      this.userMarker = new maplibregl.Marker({ color: '#de2817' })
        .setLngLat([longitude, latitude])
        .addTo(this.map);

      this.map.flyTo({
        center: [longitude, latitude],
        zoom: 15,
        essential: true,
      });

      return;
    }

    this.userMarker.setLngLat([longitude, latitude]);
  }

  private loadTodayHistory(): void {
    const dayStart = new Date();
    dayStart.setHours(0, 0, 0, 0);

    const dayEnd = new Date();
    dayEnd.setHours(23, 59, 59, 999);

    this.orderService
      .getOrders({
        dateFrom: dayStart.toISOString(),
        dateTo: dayEnd.toISOString(),
        limit: 100,
      })
      .subscribe((response) => {
        const todayOrders = response?.data ?? [];
        const now = Date.now();

        const inPreparationStatuses = ['PENDING', 'CONFIRMED', 'PREPARING'];
        const inPreparation = todayOrders.filter((order: any) =>
          inPreparationStatuses.includes(order.status)
        );

        this.preparationOrders = inPreparation.slice(0, 3).map((order: any) => {
          const createdAt = order?.createdAt
            ? new Date(order.createdAt).getTime()
            : now;

          return {
            orderId: String(order?.id ?? '')
              .slice(0, 8)
              .toUpperCase(),
            restaurantName: order?.restaurantName ?? 'Restaurante',
            elapsedMinutes: Math.max(
              1,
              Math.floor((now - createdAt) / (1000 * 60))
            ),
          };
        });

        const inTransit = todayOrders.find((order: any) =>
          ['IN_TRANSIT', 'PICKED_UP'].includes(order?.status)
        );

        this.activeDelivery = inTransit
          ? {
              statusLabel:
                inTransit.status === 'PICKED_UP'
                  ? 'Recogido por repartidor'
                  : 'En camino al cliente',
              estimatedTime: 'Hoy',
              routeDescription:
                inTransit.customerName || 'Entrega en curso con repartidor',
              progressPercent: inTransit.status === 'PICKED_UP' ? 50 : 75,
            }
          : null;

        const assigned = todayOrders.filter((order: any) =>
          ['CONFIRMED', 'PICKED_UP', 'IN_TRANSIT'].includes(order?.status)
        );
        const firstWithRider = assigned.find((order: any) => order?.riderName);

        this.incomingRider = firstWithRider
          ? {
              riderName: firstWithRider.riderName,
              arrivalMinutes: 10,
              assignedCount: assigned.length,
            }
          : null;
      });
  }
}
