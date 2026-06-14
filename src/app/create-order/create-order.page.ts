import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { IonContent } from '@ionic/angular/standalone';
import { RouterLink } from '@angular/router';
import { OrderService } from '../core/services/order.service';
import {
  GeocodeSuggestion,
  GeocodingService,
} from '../core/services/geocoding.service';
import {
  TariffCalculationResult,
  TariffsService,
} from '../core/services/tariffs.service';
import {
  Subject,
  catchError,
  debounceTime,
  distinctUntilChanged,
  of,
  switchMap,
} from 'rxjs';

@Component({
  selector: 'app-create-order',
  templateUrl: 'create-order.page.html',
  styleUrls: ['create-order.page.scss'],
  standalone: true,
  imports: [CommonModule, IonContent, RouterLink, ReactiveFormsModule],
})
export class CreateOrderPage {
  errorMessage = '';
  addressSuggestions: GeocodeSuggestion[] = [];
  estimatedDistanceKm: number | null = null;
  feeBreakdown: TariffCalculationResult | null = null;
  selectedDestinationCoordinates: {
    latitude: number;
    longitude: number;
  } | null = null;
  private readonly maxOperationalDistanceKm = 30;
  private readonly caliBounds = {
    minLat: 3.2,
    maxLat: 3.6,
    minLon: -76.7,
    maxLon: -76.3,
  };
  private readonly addressInput$ = new Subject<string>();

  readonly form = this.formBuilder.group({
    customerName: ['', [Validators.required]],
    customerPhone: ['', [Validators.required]],
    address: ['', [Validators.required]],
    neighborhood: [''],
    paymentMethod: ['Efectivo', [Validators.required]],
    notes: [''],
  });

  constructor(
    private readonly formBuilder: FormBuilder,
    private readonly orderService: OrderService,
    private readonly geocodingService: GeocodingService,
    private readonly tariffsService: TariffsService,
    private readonly router: Router
  ) {
    this.addressInput$
      .pipe(
        debounceTime(350),
        distinctUntilChanged(),
        switchMap((query) => {
          const cleanQuery = query.trim();
          if (cleanQuery.length < 3) {
            return of({ data: [] as GeocodeSuggestion[] });
          }

          return this.geocodingService
            .search(cleanQuery, 8)
            .pipe(catchError(() => of({ data: [] as GeocodeSuggestion[] })));
        })
      )
      .subscribe((response) => {
        this.addressSuggestions = response.data.filter((item) =>
          this.isLikelyCaliAddress(item)
        );
      });
  }

  onAddressInput(): void {
    const currentValue = this.form.controls.address.value ?? '';
    this.addressInput$.next(currentValue);
    this.estimatedDistanceKm = null;
    this.feeBreakdown = null;
    this.selectedDestinationCoordinates = null;
    this.errorMessage = '';
  }

  async selectAddressSuggestion(suggestion: GeocodeSuggestion): Promise<void> {
    if (
      !Number.isFinite(suggestion.latitude) ||
      !Number.isFinite(suggestion.longitude)
    ) {
      this.errorMessage =
        'No fue posible obtener coordenadas válidas para la dirección seleccionada.';
      return;
    }

    this.form.patchValue({
      address: suggestion.street || suggestion.displayName,
      neighborhood: suggestion.neighborhood,
    });

    this.addressSuggestions = [];

    const origin = await this.getOriginCoordinatesForCalculation();
    if (!origin) {
      this.errorMessage =
        'No fue posible obtener tu ubicación actual para calcular la distancia.';
      return;
    }

    const normalizedOrigin = this.normalizeCoordinatesForCali(
      origin.latitude,
      origin.longitude
    );
    const normalizedDestination = this.normalizeCoordinatesForCali(
      suggestion.latitude,
      suggestion.longitude
    );
    this.selectedDestinationCoordinates = normalizedDestination;

    if (
      !this.isInsideCaliBounds(
        normalizedOrigin.latitude,
        normalizedOrigin.longitude
      ) ||
      !this.isInsideCaliBounds(
        normalizedDestination.latitude,
        normalizedDestination.longitude
      )
    ) {
      this.estimatedDistanceKm = null;
      this.feeBreakdown = null;
      this.errorMessage =
        'No se pudo validar una ruta dentro de Cali. Verifica tu ubicación actual y la dirección seleccionada.';
      return;
    }

    this.tariffsService
      .calculateDeliveryFeeByCoordinates({
        originLat: normalizedOrigin.latitude,
        originLon: normalizedOrigin.longitude,
        destinationLat: normalizedDestination.latitude,
        destinationLon: normalizedDestination.longitude,
      })
      .pipe(catchError(() => of(null)))
      .subscribe((result) => {
        if (!result) {
          this.estimatedDistanceKm = null;
          this.feeBreakdown = null;
          this.errorMessage =
            'No fue posible calcular distancia y tarifa desde el servidor.';
          return;
        }

        this.estimatedDistanceKm = result.distance;
        this.feeBreakdown = result;
        this.errorMessage = '';

        if (result.distance > this.maxOperationalDistanceKm) {
          this.feeBreakdown = null;
          this.errorMessage =
            'La dirección está fuera de la cobertura configurada. Se muestra la distancia, pero no se calcula tarifa.';
        }
      });
  }

  private isLikelyCaliAddress(suggestion: GeocodeSuggestion): boolean {
    const city = (suggestion.city ?? '').toLowerCase();
    const displayName = (suggestion.displayName ?? '').toLowerCase();
    return city.includes('cali') || displayName.includes('cali');
  }

  private async getOriginCoordinatesForCalculation(): Promise<{
    latitude: number;
    longitude: number;
  } | null> {
    const livePosition = await this.getCurrentDeviceCoordinates();
    if (livePosition) {
      return this.normalizeCoordinatesForCali(
        livePosition.latitude,
        livePosition.longitude
      );
    }

    return this.getRestaurantReferenceCoordinates();
  }

  private getCurrentDeviceCoordinates(): Promise<{
    latitude: number;
    longitude: number;
  } | null> {
    if (typeof window === 'undefined' || !('geolocation' in navigator)) {
      return Promise.resolve(null);
    }

    return new Promise((resolve) => {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const latitude = position.coords.latitude;
          const longitude = position.coords.longitude;

          if (Number.isFinite(latitude) && Number.isFinite(longitude)) {
            resolve({ latitude, longitude });
            return;
          }

          resolve(null);
        },
        () => resolve(null),
        {
          enableHighAccuracy: true,
          timeout: 7000,
          maximumAge: 15000,
        }
      );
    });
  }

  private getRestaurantReferenceCoordinates(): {
    latitude: number;
    longitude: number;
  } | null {
    if (typeof window === 'undefined') {
      return null;
    }

    const candidates: Array<[string, string]> = [
      ['restaurant_lat', 'restaurant_lng'],
      ['restaurant_latitude', 'restaurant_longitude'],
      ['lat_restaurant', 'lng_restaurant'],
    ];

    for (const [latKey, lonKey] of candidates) {
      const lat = Number(localStorage.getItem(latKey));
      const lon = Number(localStorage.getItem(lonKey));
      if (Number.isFinite(lat) && Number.isFinite(lon)) {
        return this.normalizeCoordinatesForCali(lat, lon);
      }
    }

    // Referencia de respaldo para no bloquear el flujo de creación.
    return { latitude: 3.4516, longitude: -76.532 };
  }

  private isInsideCaliBounds(latitude: number, longitude: number): boolean {
    return (
      latitude >= this.caliBounds.minLat &&
      latitude <= this.caliBounds.maxLat &&
      longitude >= this.caliBounds.minLon &&
      longitude <= this.caliBounds.maxLon
    );
  }

  private normalizeCoordinatesForCali(
    latitude: number,
    longitude: number
  ): {
    latitude: number;
    longitude: number;
  } {
    if (this.isInsideCaliBounds(latitude, longitude)) {
      return { latitude, longitude };
    }

    // Corrige casos en que guardaron lat/lon invertidas (muy común en integraciones móviles).
    if (this.isInsideCaliBounds(longitude, latitude)) {
      return { latitude: longitude, longitude: latitude };
    }

    return { latitude, longitude };
  }

  get totalEstimated(): number {
    return Number(this.feeBreakdown?.calculatedFee ?? 0);
  }

  formatMoney(value: number | null | undefined): string {
    const amount = Number(value ?? 0);
    return `$ ${amount.toLocaleString('es-CO', { maximumFractionDigits: 0 })}`;
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.errorMessage = '';
    const raw = this.form.getRawValue();
    const restaurantId =
      window.localStorage.getItem('restaurant_id') || undefined;

    this.orderService
      .createOrder({
        restaurantId,
        customerName: raw.customerName,
        customerPhone: raw.customerPhone,
        customerAddress: raw.address,
        customerNeighborhood: raw.neighborhood,
        paymentMethod: raw.paymentMethod,
        deliveryFee: this.feeBreakdown?.calculatedFee ?? 7000,
        deliveryDistanceKm: this.estimatedDistanceKm ?? undefined,
        destinationLat: this.selectedDestinationCoordinates?.latitude,
        destinationLon: this.selectedDestinationCoordinates?.longitude,
        items: [],
      })
      .subscribe({
        next: () => {
          this.router.navigateByUrl('/orders-dashboard');
        },
        error: (error) => {
          this.errorMessage =
            error?.error?.error || 'No fue posible generar el pedido.';
        },
      });
  }
}
