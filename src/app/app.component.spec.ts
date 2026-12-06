import { TestBed } from '@angular/core/testing';
import { MatSidenav } from '@angular/material/sidenav';
import { provideRouter } from '@angular/router';
import { AppComponent } from './app.component';
import { CompaniesClient } from './client';
import { TokenStorageService } from './_services/token-storage.service';
import { UserService } from './_services/user.service';
import { MaterialModule } from './material/material.module';

describe('AppComponent', () => {
  beforeEach(async () => {
    localStorage.removeItem('theme');
    const mockTokenStorageService = jasmine.createSpyObj('TokenStorageService', ['getToken', 'getUser', 'signOut']);
    const mockUserService = jasmine.createSpyObj('UserService', ['updateCompanyId'])
    const mockCompaniesClient = jasmine.createSpyObj('CompaniesClient', ['getCompanyNames'])
    await TestBed.configureTestingModule({
      imports: [MaterialModule],
      declarations: [
        AppComponent
      ],
      providers: [
        provideRouter([]),
        { provide: TokenStorageService, useValue: mockTokenStorageService },
        { provide: UserService, useValue: mockUserService },
        { provide: CompaniesClient, useValue: mockCompaniesClient }
      ]
    }).compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(AppComponent);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it('should not throw when the sidenav is not initialized yet', () => {
    const fixture = TestBed.createComponent(AppComponent);
    const app = fixture.componentInstance;
    app.sidenav = undefined as unknown as MatSidenav;

    expect(() => app.onResize()).not.toThrow();
  });

  it('should persist the selected theme and restore it on app initialization', () => {
    const fixture = TestBed.createComponent(AppComponent);
    const app = fixture.componentInstance;

    app.setDarkMode(true);

    expect(app.isDarkMode).toBeTrue();
    expect(localStorage.getItem('theme')).toBe('dark');
    expect(document.documentElement.classList.contains('theme-dark')).toBeTrue();
    expect(document.documentElement.classList.contains('theme-light')).toBeFalse();

    const restoredFixture = TestBed.createComponent(AppComponent);
    const restoredApp = restoredFixture.componentInstance;

    expect(restoredApp.isDarkMode).toBeTrue();
    expect(document.documentElement.classList.contains('theme-dark')).toBeTrue();

    restoredApp.setDarkMode(false);
    expect(localStorage.getItem('theme')).toBe('light');
    expect(document.documentElement.classList.contains('theme-light')).toBeTrue();

    localStorage.removeItem('theme');
  });

});
