import { HttpClient } from '@angular/common/http';
import { Injectable, computed, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';

interface LoginRequest {
  email: string;
  password: string;
}

interface CurrentUser {
  id: string;
  email: string;
  role: 'ADMIN' | 'RESTAURANT' | 'RIDER';
}

interface LoginResponse {
  token: string;
  user: CurrentUser;
}

const TOKEN_STORAGE_KEY = 'restaurant_auth_token';
const USER_STORAGE_KEY = 'restaurant_auth_user';
const ONBOARDING_STORAGE_KEY = 'restaurant_onboarding_complete';
const SESSION_CREATED_AT_KEY = 'restaurant_auth_session_created_at';
const SESSION_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private readonly apiUrl = environment.apiUrl;
  private readonly tokenSignal = signal<string | null>(this.readStoredToken());
  private readonly userSignal = signal<CurrentUser | null>(
    this.readStoredUser()
  );
  private readonly onboardingStateSignal = signal<boolean>(
    this.readStoredOnboarding()
  );

  readonly isAuthenticated = computed(() => Boolean(this.tokenSignal()));
  readonly currentUser = computed(() => this.userSignal());
  readonly onboardingSignal = computed(() => this.onboardingStateSignal());

  constructor(private readonly http: HttpClient) {}

  login(payload: LoginRequest): Observable<LoginResponse> {
    return this.http
      .post<LoginResponse>(`${this.apiUrl}/auth/login`, payload)
      .pipe(tap((response) => this.persistSession(response)));
  }

  logout(): Observable<{ message: string }> {
    return this.http
      .post<{ message: string }>(`${this.apiUrl}/auth/logout`, {})
      .pipe(tap(() => this.clearSession()));
  }

  getToken(): string | null {
    return this.tokenSignal();
  }

  clearSession(): void {
    this.tokenSignal.set(null);
    this.userSignal.set(null);
    this.onboardingStateSignal.set(false);
    this.clearStoredSessionData();
  }

  private persistSession(response: LoginResponse): void {
    this.tokenSignal.set(response.token);
    this.userSignal.set(response.user);

    if (typeof window !== 'undefined') {
      localStorage.setItem(TOKEN_STORAGE_KEY, response.token);
      localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(response.user));
      localStorage.setItem(ONBOARDING_STORAGE_KEY, 'true');
      localStorage.setItem(SESSION_CREATED_AT_KEY, Date.now().toString());
    }

    this.onboardingStateSignal.set(true);
  }

  private readStoredToken(): string | null {
    if (typeof window === 'undefined') {
      return null;
    }

    const token = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (!token) {
      return null;
    }

    const createdAtRaw = localStorage.getItem(SESSION_CREATED_AT_KEY);
    const createdAt = Number(createdAtRaw);

    if (!createdAtRaw || Number.isNaN(createdAt)) {
      this.clearStoredSessionData();
      return null;
    }

    if (Date.now() - createdAt > SESSION_MAX_AGE_MS) {
      this.clearStoredSessionData();
      return null;
    }

    return token;
  }

  private readStoredUser(): CurrentUser | null {
    if (typeof window === 'undefined') {
      return null;
    }

    const raw = localStorage.getItem(USER_STORAGE_KEY);
    if (!raw) {
      return null;
    }

    try {
      return JSON.parse(raw) as CurrentUser;
    } catch {
      return null;
    }
  }

  private readStoredOnboarding(): boolean {
    if (typeof window === 'undefined') {
      return false;
    }

    return localStorage.getItem(ONBOARDING_STORAGE_KEY) === 'true';
  }

  private clearStoredSessionData(): void {
    if (typeof window === 'undefined') {
      return;
    }

    localStorage.removeItem(TOKEN_STORAGE_KEY);
    localStorage.removeItem(USER_STORAGE_KEY);
    localStorage.removeItem(ONBOARDING_STORAGE_KEY);
    localStorage.removeItem(SESSION_CREATED_AT_KEY);
  }
}
