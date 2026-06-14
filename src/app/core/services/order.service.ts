import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface CreateOrderPayload {
  restaurantId?: string;
  customerName?: string | null;
  customerPhone?: string | null;
  customerAddress?: string | null;
  customerNeighborhood?: string | null;
  destinationLat?: number;
  destinationLon?: number;
  paymentMethod?: string | null;
  deliveryFee?: number;
  deliveryDistanceKm?: number;
  items?: Array<{
    name: string;
    quantity: number;
    unitPrice: number;
    note?: string;
  }>;
}

@Injectable({
  providedIn: 'root',
})
export class OrderService {
  private readonly apiUrl = environment.apiUrl;

  constructor(private readonly http: HttpClient) {}

  createOrder(payload: CreateOrderPayload): Observable<any> {
    return this.http.post(`${this.apiUrl}/orders`, payload);
  }

  getOrders(filters: Record<string, string | number> = {}): Observable<any> {
    let params = new HttpParams();

    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        params = params.set(key, String(value));
      }
    });

    return this.http.get(`${this.apiUrl}/orders`, { params });
  }

  getOrderById(id: string): Observable<any> {
    return this.http.get(`${this.apiUrl}/orders/${id}`);
  }

  startPreparing(orderId: string): Observable<any> {
    return this.http.patch(
      `${this.apiUrl}/orders/${orderId}/start-preparing`,
      {}
    );
  }
}
