import { Injectable, inject } from '@angular/core';
import { HttpInterceptor, HttpRequest, HttpHandler, HttpEvent, HttpErrorResponse } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { ToastrService } from 'ngx-toastr';
import { Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

@Injectable()
export class ErrorInterceptor implements HttpInterceptor {
  private toastr = inject(ToastrService);
  private router = inject(Router);
  private authService = inject(AuthService);

  intercept(req: HttpRequest<any>, next: HttpHandler): Observable<HttpEvent<any>> {
    return next.handle(req).pipe(
      catchError((error: HttpErrorResponse) => {
        let errorMessage = 'An error occurred';
        
        if (error.error instanceof ErrorEvent) {
          // Client-side error
          errorMessage = error.error.message;
          this.toastr.error(errorMessage, 'Client Error');
        } else {
          // Server-side error
          switch (error.status) {
            case 400:
              errorMessage = error.error?.message || 'Bad request. Please check your input.';
              this.toastr.error(errorMessage, 'Validation Error');
              break;
            case 401:
              errorMessage = 'Your session has expired. Please login again.';
              this.toastr.error(errorMessage, 'Unauthorized');
              this.authService.logout();
              this.router.navigate(['/login']);
              break;
            case 403:
              errorMessage = error.error?.message || 'You do not have permission to perform this action.';
              this.toastr.error(errorMessage, 'Forbidden');
              break;
            case 404:
              errorMessage = 'The requested resource was not found.';
              this.toastr.error(errorMessage, 'Not Found');
              break;
            case 409:
              errorMessage = error.error?.message || 'Conflict with existing data.';
              this.toastr.error(errorMessage, 'Conflict');
              break;
            case 422:
              errorMessage = error.error?.message || 'Unprocessable entity. Please check your data.';
              this.toastr.error(errorMessage, 'Validation Failed');
              break;
            case 429:
              errorMessage = 'Too many requests. Please try again later.';
              this.toastr.error(errorMessage, 'Rate Limit Exceeded');
              break;
            case 500:
              errorMessage = error.error?.message || 'Internal server error. Please try again later.';
              this.toastr.error(errorMessage, 'Server Error');
              break;
            case 503:
              errorMessage = 'Service unavailable. Please try again later.';
              this.toastr.error(errorMessage, 'Service Unavailable');
              break;
            default:
              this.toastr.error(errorMessage, `Error ${error.status}`);
          }
        }
        
        console.error('API Error:', error);
        return throwError(() => error);
      })
    );
  }
}