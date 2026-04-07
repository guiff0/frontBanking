import { Injectable, inject, signal, computed } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, BehaviorSubject, throwError } from 'rxjs';
import { tap, catchError } from 'rxjs/operators';
import { Router } from '@angular/router';
import { environment } from '../../../environments/environment';
import { Account, LoginRequest, RegisterRequest, AuthResponse } from '../../models/account.model';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private http = inject(HttpClient);
  private router = inject(Router);
  
  private currentUserSubject = new BehaviorSubject<Account | null>(null);
  public currentUser$ = this.currentUserSubject.asObservable();
  
  // Using signals for modern Angular
  private userSignal = signal<Account | null>(null);
  public currentUser = computed(() => this.userSignal());
  
  private tokenKey = 'access_token';
  private refreshTokenKey = 'refresh_token';

  constructor() {
    const storedUser = localStorage.getItem('currentUser');
    if (storedUser) {
      const user = JSON.parse(storedUser);
      this.currentUserSubject.next(user);
      this.userSignal.set(user);
    }
  }

  // Renamed from refreshToken to refreshTokenValue to avoid conflict
  get refreshTokenValue(): string | null {
    return localStorage.getItem(this.refreshTokenKey);
  }

  get accessToken(): string | null {
    return localStorage.getItem(this.tokenKey);
  }

  // Alias for backward compatibility
  get token(): string | null {
    return this.accessToken;
  }

  get currentUserValue(): Account | null {
    return this.currentUserSubject.value;
  }

  login(credentials: LoginRequest): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${environment.authApiUrl}/login`, credentials)
      .pipe(
        tap(response => {
          if (response.accessToken) {
            this.storeTokens(response);
            this.currentUserSubject.next(response.account);
            this.userSignal.set(response.account);
          }
        }),
        catchError(this.handleError)
      );
  }

  register(userData: RegisterRequest): Observable<Account> {
    return this.http.post<Account>(`${environment.authApiUrl}/register`, userData)
      .pipe(catchError(this.handleError));
  }

  // Method to refresh token - renamed to refreshAccessToken for clarity
  refreshAccessToken(): Observable<AuthResponse> {
    const refreshToken = this.refreshTokenValue;
    if (!refreshToken) {
      return throwError(() => new Error('No refresh token available'));
    }
    
    return this.http.post<AuthResponse>(`${environment.authApiUrl}/refresh`, { refreshToken })
      .pipe(
        tap(response => {
          if (response.accessToken) {
            this.storeTokens(response);
          }
        }),
        catchError(error => {
          this.logout();
          return throwError(() => error);
        })
      );
  }

  logout(): void {
    localStorage.removeItem(this.tokenKey);
    localStorage.removeItem(this.refreshTokenKey);
    localStorage.removeItem('currentUser');
    this.currentUserSubject.next(null);
    this.userSignal.set(null);
    this.router.navigate(['/login']);
  }

  isAuthenticated(): boolean {
    return !!this.accessToken;
  }

  private storeTokens(response: AuthResponse): void {
    if (response.accessToken) {
      localStorage.setItem(this.tokenKey, response.accessToken);
    }
    if (response.refreshToken) {
      localStorage.setItem(this.refreshTokenKey, response.refreshToken);
    }
    if (response.account) {
      localStorage.setItem('currentUser', JSON.stringify(response.account));
    }
  }

  private handleError(error: any): Observable<never> {
    console.error('Auth Error:', error);
    let errorMessage = 'An error occurred';
    
    if (error.error instanceof ErrorEvent) {
      errorMessage = error.error.message;
    } else {
      errorMessage = error.error?.message || error.message || `Error ${error.status}`;
    }
    
    return throwError(() => new Error(errorMessage));
  }
}