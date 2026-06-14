import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface GeocodeSuggestion {
  displayName: string;
  street: string;
  neighborhood: string;
  city: string;
  latitude: number;
  longitude: number;
}

interface GeocodeResponse {
  data: GeocodeSuggestion[];
}

@Injectable({
  providedIn: 'root',
})
export class GeocodingService {
  private readonly apiUrl = `${environment.apiUrl}/geocode`;

  constructor(private readonly http: HttpClient) {}

  search(query: string, limit = 5): Observable<GeocodeResponse> {
    const params = new HttpParams().set('q', query).set('limit', String(limit));

    return this.http.get<GeocodeResponse>(this.apiUrl, { params });
  }
}
