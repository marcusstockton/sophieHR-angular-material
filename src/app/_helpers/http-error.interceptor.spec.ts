import { HttpErrorResponse, HttpHandler, HttpRequest } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { MatSnackBar } from '@angular/material/snack-bar';
import { throwError } from 'rxjs';
import { HttpErrorInterceptor } from './http-error.interceptor';

describe('HttpErrorInterceptor', () => {
  let interceptor: HttpErrorInterceptor;
  let snackBar: jasmine.SpyObj<MatSnackBar>;
  let handler: jasmine.SpyObj<HttpHandler>;
  const request = new HttpRequest('GET', '/api/test');

  beforeEach(() => {
    snackBar = jasmine.createSpyObj<MatSnackBar>('MatSnackBar', ['open']);
    handler = jasmine.createSpyObj<HttpHandler>('HttpHandler', ['handle']);

    TestBed.configureTestingModule({
      providers: [
        HttpErrorInterceptor,
        { provide: MatSnackBar, useValue: snackBar }
      ]
    });

    interceptor = TestBed.inject(HttpErrorInterceptor);
  });

  it('shows validation messages and rethrows the original HTTP response', () => {
    const response = new HttpErrorResponse({
      status: 400,
      statusText: 'Bad Request',
      error: {
        title: 'Validation failed',
        errors: {
          firstName: ['First name is required.'],
          email: ['Enter a valid email address.']
        }
      }
    });
    handler.handle.and.returnValue(throwError(() => response));
    let receivedError: unknown;

    interceptor.intercept(request, handler).subscribe({
      error: error => receivedError = error
    });

    expect(snackBar.open).toHaveBeenCalled();
    expect(snackBar.open.calls.mostRecent().args[0]).toBe('First name is required.\nEnter a valid email address.');
    expect(receivedError).toBe(response);
  });

  it('parses JSON error responses returned as blobs', async () => {
    const response = new HttpErrorResponse({
      status: 422,
      statusText: 'Unprocessable Entity',
      error: new Blob([JSON.stringify({ title: 'Invalid request', detail: 'The date is invalid.' })], {
        type: 'application/problem+json'
      })
    });
    handler.handle.and.returnValue(throwError(() => response));
    let receivedError: unknown;

    await new Promise<void>(resolve => {
      interceptor.intercept(request, handler).subscribe({
        error: error => {
          receivedError = error;
          resolve();
        }
      });
    });

    expect(snackBar.open).toHaveBeenCalled();
    expect(snackBar.open.calls.mostRecent().args[0]).toBe('Invalid request: The date is invalid.');
    expect(receivedError).toBe(response);
  });

  it('shows a network message for status zero without replacing the response', () => {
    const response = new HttpErrorResponse({ status: 0, statusText: 'Unknown Error' });
    handler.handle.and.returnValue(throwError(() => response));
    let receivedError: unknown;

    interceptor.intercept(request, handler).subscribe({
      error: error => receivedError = error
    });

    expect(snackBar.open).toHaveBeenCalled();
    expect(snackBar.open.calls.mostRecent().args[0]).toBe(
      'Unable to connect. Check your internet connection and try again.'
    );
    expect(receivedError).toBe(response);
  });
});
