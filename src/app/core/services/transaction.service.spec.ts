import { TestBed } from '@angular/core/testing';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { AuthService } from './auth.service';
import { environment } from '../../../environments/environment';
import { LoginRequest, RegisterRequest, AuthResponse } from '../../models/account.model';

describe('AuthService', () => {
  let service: AuthService;
  let httpMock: HttpTestingController;
  
  const mockAuthResponse: AuthResponse = {
    accessToken: 'mock-access-token',
    refreshToken: 'mock-refresh-token',
    tokenType: 'Bearer',
    expiresIn: 86400,
    account: {
      accountId: 1,
      emailAddress: 'test@example.com',
      fullName: 'Test User',
      phoneNumber: '+1234567890',
      balance: 10000,
      locked: false,
      active: true,
      dateCreated: new Date(),
      lastUpdated: new Date()
    }
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [AuthService]
    });
    
    service = TestBed.inject(AuthService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
  });

  describe('login', () => {
    it('should successfully login and store tokens', () => {
      const loginRequest: LoginRequest = {
        email: 'test@example.com',
        password: 'password123'
      };

      service.login(loginRequest).subscribe(response => {
        expect(response).toEqual(mockAuthResponse);
        expect(localStorage.getItem('access_token')).toBe(mockAuthResponse.accessToken);
        expect(localStorage.getItem('refresh_token')).toBe(mockAuthResponse.refreshToken);
        expect(service.isAuthenticated()).toBeTrue();
      });

      const req = httpMock.expectOne(`${environment.authApiUrl}/login`);
      expect(req.request.method).toBe('POST');
      req.flush(mockAuthResponse);
    });

    it('should handle login error', () => {
      const loginRequest: LoginRequest = {
        email: 'wrong@example.com',
        password: 'wrong'
      };

      service.login(loginRequest).subscribe({
        error: (error) => {
          expect(error).toBeTruthy();
        }
      });

      const req = httpMock.expectOne(`${environment.authApiUrl}/login`);
      req.flush('Invalid credentials', { status: 401, statusText: 'Unauthorized' });
    });
  });

  describe('register', () => {
    it('should successfully register a new user', () => {
      const registerRequest: RegisterRequest = {
        email: 'new@example.com',
        fullName: 'New User',
        password: 'password123',
        phoneNumber: '+1234567890'
      };

      service.register(registerRequest).subscribe(response => {
        expect(response).toEqual(mockAuthResponse.account);
      });

      const req = httpMock.expectOne(`${environment.authApiUrl}/register`);
      expect(req.request.method).toBe('POST');
      req.flush(mockAuthResponse.account);
    });
  });

  describe('logout', () => {
    it('should clear tokens and user data', () => {
      // Set initial data
      localStorage.setItem('access_token', 'test-token');
      localStorage.setItem('currentUser', JSON.stringify(mockAuthResponse.account));
      
      service.logout();
      
      expect(localStorage.getItem('access_token')).toBeNull();
      expect(localStorage.getItem('currentUser')).toBeNull();
      expect(service.isAuthenticated()).toBeFalse();
    });
  });

  describe('isAuthenticated', () => {
    it('should return true when token exists', () => {
      localStorage.setItem('access_token', 'test-token');
      expect(service.isAuthenticated()).toBeTrue();
    });

    it('should return false when no token exists', () => {
      expect(service.isAuthenticated()).toBeFalse();
    });
  });
});