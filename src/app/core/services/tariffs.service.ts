import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface TariffCalculationResult {
  baseFee: number;
  perKmFee: number;
  distance: number;
  chargedDistance: number;
  multiplier: number;
  minimumFee: number | null;
  maximumFee: number | null;
  autoRounding: 'NONE' | 'HALF' | 'INTEGER';
  calculatedFee: number;
  rateName: string;
}

@Injectable({
  providedIn: 'root',
})
export class TariffsService {
  private readonly apiUrl = `${environment.apiUrl}/tariffs`;

  constructor(private readonly http: HttpClient) {}

  calculateDeliveryFeeByDistance(
    distance: number
  ): Observable<TariffCalculationResult> {
    return this.http.get<TariffCalculationResult>(`${this.apiUrl}/calculate`, {
      params: { distance: distance.toString() },
    });
  }

  calculateDeliveryFeeByCoordinates(input: {
    originLat: number;
    originLon: number;
    destinationLat: number;
    destinationLon: number;
  }): Observable<TariffCalculationResult> {
    return this.http.get<TariffCalculationResult>(`${this.apiUrl}/calculate`, {
      params: {
        originLat: input.originLat.toString(),
        originLon: input.originLon.toString(),
        destinationLat: input.destinationLat.toString(),
        destinationLon: input.destinationLon.toString(),
      },
    });
  }
}
