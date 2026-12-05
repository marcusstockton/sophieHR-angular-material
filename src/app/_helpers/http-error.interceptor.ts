import { HttpErrorResponse, HttpEvent, HttpHandler, HttpInterceptor, HttpRequest } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';
import { catchError, concatMap, from, map, Observable, of, tap, throwError } from 'rxjs';

@Injectable()
export class HttpErrorInterceptor implements HttpInterceptor {
  constructor(private snackBar: MatSnackBar) { }

  intercept(request: HttpRequest<unknown>, next: HttpHandler): Observable<HttpEvent<unknown>> {
    return next.handle(request).pipe(
      catchError((error: unknown) => {
        if (!(error instanceof HttpErrorResponse)) {
          return throwError(() => error);
        }

        return this.getErrorMessage(error).pipe(
          tap(message => this.snackBar.open(message, 'OK', {
            duration: 5000,
            panelClass: ['error-snackbar']
          })),
          concatMap(() => throwError(() => error))
        );
      })
    );
  }

  private getErrorMessage(error: HttpErrorResponse): Observable<string> {
    if (error.status === 0) {
      return of('Unable to connect. Check your internet connection and try again.');
    }

    if (error.error instanceof Blob) {
      return from(error.error.text()).pipe(
        map(body => this.getBodyMessage(this.parseBody(body)) ?? this.getStatusMessage(error)),
        catchError(() => of(this.getStatusMessage(error)))
      );
    }

    if (error.error instanceof ErrorEvent) {
      return of(error.error.message || this.getStatusMessage(error));
    }

    return of(this.getBodyMessage(error.error) ?? this.getStatusMessage(error));
  }

  private parseBody(body: string): unknown {
    const text = body.trim();
    if (!text) {
      return null;
    }

    try {
      return JSON.parse(text);
    } catch {
      return text;
    }
  }

  private getBodyMessage(body: unknown): string | null {
    if (typeof body === 'string') {
      return body.trim() || null;
    }

    if (!this.isRecord(body)) {
      return null;
    }

    const validationMessages = this.collectValidationMessages(body['errors']);
    if (validationMessages.length > 0) {
      return [...new Set(validationMessages)].join('\n');
    }

    const message = this.getString(body['message']);
    const title = this.getString(body['title']);
    const detail = this.getString(body['detail']);
    if (title && detail && title !== detail) {
      return `${title}: ${detail}`;
    }

    return detail ?? message ?? title;
  }

  private collectValidationMessages(errors: unknown): string[] {
    if (Array.isArray(errors)) {
      return errors.flatMap(error => {
        if (typeof error === 'string') {
          return [error];
        }
        if (this.isRecord(error)) {
          const message = this.getString(error['errorMessage']) ?? this.getString(error['message']);
          return message ? [message] : this.collectValidationMessages(error['errors']);
        }
        return [];
      });
    }

    if (this.isRecord(errors)) {
      return Object.values(errors).flatMap(value => {
        if (typeof value === 'string') {
          return [value];
        }
        if (Array.isArray(value)) {
          return this.collectValidationMessages(value);
        }
        return this.isRecord(value)
          ? this.collectValidationMessages(value['errors'] ?? value)
          : [];
      });
    }

    return [];
  }

  private getStatusMessage(error: HttpErrorResponse): string {
    switch (error.status) {
      case 400:
        return 'The request could not be completed. Check the information and try again.';
      case 401:
        return 'Your session has expired. Please sign in again.';
      case 403:
        return 'You do not have permission to complete this action.';
      case 404:
        return 'The requested item could not be found.';
      case 409:
        return 'This request conflicts with the current data. Refresh and try again.';
      default:
        if (error.status >= 500) {
          return 'A server error occurred. Please try again later.';
        }
        return error.statusText || `The request failed (HTTP ${error.status}).`;
    }
  }

  private getString(value: unknown): string | null {
    return typeof value === 'string' && value.trim() ? value.trim() : null;
  }

  private isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
  }
}
