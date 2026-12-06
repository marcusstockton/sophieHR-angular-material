import { Component, HostListener, ViewChild } from '@angular/core';
import { NavigationEnd, NavigationStart, Router } from '@angular/router';
import { TokenStorageService } from './_services/token-storage.service';
import { UserService } from './_services/user.service';
import { MatSidenav } from '@angular/material/sidenav';
import { CompaniesClient, KeyValuePairOfGuidAndstring } from './client';

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.scss'],
  standalone: false
})
export class AppComponent {
  role: string | undefined;
  username?: string | undefined;
  isExpanded: boolean;
  companyNames: KeyValuePairOfGuidAndstring[] = [];
  companyId?: string;
  showShell = false;
  drawerOpen = false;
  isDarkMode = false;
  private hideShellRoutes = ['/login'];

  @ViewChild(MatSidenav) sidenav: MatSidenav;
  constructor(
    public tokenStorageService: TokenStorageService,
    private router: Router,
    private userService: UserService,
    private companyService: CompaniesClient,
  ) {
    this.drawerOpen = this.tokenStorageService.isLoggedIn;
    this.isDarkMode = localStorage.getItem('theme') === 'dark';
    this.applyTheme();
    this.updateLayoutVisibility(this.router.url);

    router.events.subscribe(Event => {
      if (Event instanceof NavigationStart) {
        if (this.tokenStorageService.getToken()) {
          this.isExpanded = true;
          const user = this.tokenStorageService.getUser();
          this.role = user?.role;
          this.username = user?.userName;
          if (this.role == "Admin") {
            this.getCompanies();
          }
        }
      }

      if (Event instanceof NavigationEnd) {
        this.updateLayoutVisibility(Event.urlAfterRedirects);
      }
    });
  }

  private updateLayoutVisibility(url: string): void {
    const trimmedUrl = url.split('?')[0].split(';')[0];
    const isLoginRoute = this.hideShellRoutes.some(route => trimmedUrl.startsWith(route));
    this.showShell = this.tokenStorageService.isLoggedIn && !isLoginRoute;
  }

  logout(): void {
    this.tokenStorageService.signOut();
    window.location.reload();
  }

  setDarkMode(isDarkMode: boolean): void {
    this.isDarkMode = isDarkMode;
    localStorage.setItem('theme', isDarkMode ? 'dark' : 'light');
    this.applyTheme();
  }

  private applyTheme(): void {
    document.documentElement.classList.toggle('theme-dark', this.isDarkMode);
    document.documentElement.classList.toggle('theme-light', !this.isDarkMode);
  }

  viewProfile() {
    this.router.navigate(['/profile'])
  }

  companyConfig() {
    let companyid = this.tokenStorageService.getUser()?.companyId;
    this.router.navigate([`/company/${companyid}/config`])
  }

  getCompanies() {
    this.companyService.getCompanyNames().subscribe((companies) => {
      this.companyNames.push(...companies);
    })
  }

  onCompanyChange(companyId: string) {
    localStorage.setItem('currentCompanyId', companyId);
    this.userService.updateCompanyId(companyId);
  }

  clearCompany($event: any) {
    this.companyId = undefined;
    $event.stopPropagation();
    this.userService.updateCompanyId("");
  }

  @HostListener('window:resize')
  onResize() {
    const width = window.innerWidth;
    if (!this.sidenav) {
      return;
    }

    if (width < 500) {
      this.sidenav.close();
    } else {
      this.sidenav.open();
    }
  }

  onDrawerToggle(isOpen: boolean) {
    this.drawerOpen = isOpen;
  }
}
