import { AfterViewInit, ChangeDetectorRef, Component, OnInit, ViewChild } from '@angular/core';
import { MatPaginator } from '@angular/material/paginator';
import { MatSort } from '@angular/material/sort';
import { MatTableDataSource } from '@angular/material/table';
import { Router } from '@angular/router';
import { ChartData, ChartOptions } from 'chart.js';
import { forkJoin, of } from 'rxjs';
import { catchError, timeout } from 'rxjs/operators';
import { CompaniesClient, CompanyDetailDto, CompanyDetailNoLogo } from 'src/app/client';

@Component({
  selector: 'app-board-admin',
  templateUrl: './board-admin.component.html',
  styleUrls: ['./board-admin.component.scss'],
  standalone: false
})
export class BoardAdminComponent implements OnInit, AfterViewInit {
  companies: CompanyDetailDto[] = [];
  companyCount = 0;
  employeeCount: number | undefined;
  companiesWithAddress = 0;
  isLoading = true;
  isLoadingEmployeeCounts = false;
  employeeCountsUnavailable = false;
  loadError = false;

  displayedColumns: string[] = ['name', 'employeeCount', 'postcode', 'createdDate'];
  dataSource = new MatTableDataSource<CompanyDetailDto>();

  chartData: ChartData<'bar'> = {
    labels: [],
    datasets: [{ label: 'Employees', data: [] }]
  };
  chartOptions: ChartOptions<'bar'> = {
    indexAxis: 'y',
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false }
    },
    scales: {
      x: {
        beginAtZero: true,
        ticks: { precision: 0 },
        grid: { color: '#eef2f6' }
      },
      y: {
        grid: { display: false },
        ticks: { autoSkip: false }
      }
    }
  };

  @ViewChild(MatPaginator) paginator: MatPaginator;
  @ViewChild(MatSort) sort: MatSort;

  constructor(
    private readonly companyService: CompaniesClient,
    private readonly router: Router,
    private readonly cdr: ChangeDetectorRef
  ) {
    this.dataSource.sortingDataAccessor = (company, property) => {
      if (property === 'postcode') {
        return company.address?.postcode ?? '';
      }
      const value = company[property];
      return value instanceof Date ? value.getTime() : value ?? '';
    };
  }

  ngOnInit(): void {
    this.loadDashboard();
  }

  loadDashboard(): void {
    this.isLoading = true;
    this.loadError = false;
    this.isLoadingEmployeeCounts = false;
    this.employeeCountsUnavailable = false;
    this.employeeCount = undefined;
    this.companies = [];
    this.dataSource.data = [];
    this.companyService.getCompanies().pipe(
      timeout({ first: 15000 })
    ).subscribe({
      next: (companies) => {
        const companyList = companies ?? [];
        this.companies = companyList.map(company => ({ ...company, employeeCount: undefined }));
        this.companyCount = companyList.length;
        this.companiesWithAddress = companyList.filter(company => !!company.address?.postcode).length;
        this.dataSource.data = this.companies;
        this.isLoading = false;
        this.loadEmployeeCounts(companyList);
        this.cdr.detectChanges();
      },
      error: (error) => {
        console.error('Error loading admin dashboard:', error);
        this.isLoading = false;
        this.loadError = true;
        this.cdr.detectChanges();
      }
    });
  }

  ngAfterViewInit(): void {
    this.dataSource.paginator = this.paginator;
    this.dataSource.sort = this.sort;
  }

  applyFilter(event: Event): void {
    const filterValue = (event.target as HTMLInputElement).value;
    this.dataSource.filter = filterValue.trim().toLowerCase();
    this.dataSource.paginator?.firstPage();
  }

  companyDetails(company: CompanyDetailDto): void {
    this.router.navigate(['/company', company.id]);
  }

  private updateChart(companies: CompanyDetailDto[]): void {
    const topCompanies = [...companies]
      .sort((left, right) => (right.employeeCount ?? 0) - (left.employeeCount ?? 0))
      .slice(0, 8);

    this.chartData = {
      labels: topCompanies.map(company => company.name || 'Unnamed company'),
      datasets: [{
        label: 'Employees',
        data: topCompanies.map(company => company.employeeCount ?? 0),
        backgroundColor: '#5579c6',
        hoverBackgroundColor: '#315eb8',
        borderRadius: 7,
        maxBarThickness: 30
      }]
    };
  }

  private loadEmployeeCounts(companies: CompanyDetailNoLogo[]): void {
    if (companies.length === 0) {
      this.employeeCount = 0;
      this.updateChart([]);
      return;
    }

    const companiesWithIds = companies.filter((company): company is CompanyDetailNoLogo & { id: string } =>
      typeof company.id === 'string' && company.id.length > 0
    );
    if (companiesWithIds.length !== companies.length) {
      this.employeeCountsUnavailable = true;
    }
    if (companiesWithIds.length === 0) {
      this.employeeCountsUnavailable = true;
      return;
    }

    this.isLoadingEmployeeCounts = true;
    forkJoin(companiesWithIds.map(company =>
      this.companyService.getCompany(company.id).pipe(
        timeout({ first: 10000 }),
        catchError((error) => {
          console.error(`Error loading employee count for company ${company.id}:`, error);
          this.employeeCountsUnavailable = true;
          return of({ ...company, employeeCount: undefined });
        })
      )
    )).subscribe({
      next: (details) => {
        const detailsById = new Map(details.map(company => [company.id, company]));
        this.companies = this.companies.map(company =>
          (company.id && detailsById.get(company.id)) || company
        );
        this.dataSource.data = this.companies;

        const companiesWithCounts = details.filter(company => company.employeeCount != null);
        this.employeeCount = this.employeeCountsUnavailable
          ? undefined
          : companiesWithCounts.reduce((total, company) => total + (company.employeeCount ?? 0), 0);
        this.updateChart(companiesWithCounts);
        this.isLoadingEmployeeCounts = false;
        this.cdr.detectChanges();
      },
      error: (error) => {
        console.error('Error loading company employee totals:', error);
        this.employeeCountsUnavailable = true;
        this.isLoadingEmployeeCounts = false;
        this.cdr.detectChanges();
      }
    });
  }
}
