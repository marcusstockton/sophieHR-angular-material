import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RouterModule } from '@angular/router';
import { CompaniesClient, CompanyDetailDto } from '../client';

import { BoardAdminComponent } from './board-admin.component';
import { MaterialModule } from '../material/material.module';
import { BaseChartDirective, provideCharts, withDefaultRegisterables } from 'ng2-charts';
import { of } from 'rxjs';

describe('BoardAdminComponent', () => {
  let component: BoardAdminComponent;
  let fixture: ComponentFixture<BoardAdminComponent>;
  let mockCompaniesClient: jasmine.SpyObj<CompaniesClient>;

  beforeEach(async () => {
    mockCompaniesClient = jasmine.createSpyObj('CompaniesClient', ['getCompanies', 'getCompany']);
    mockCompaniesClient.getCompanies.and.returnValue(of(null as any));

    await TestBed.configureTestingModule({
      imports: [MaterialModule, BaseChartDirective, RouterModule.forRoot([])],
      declarations: [BoardAdminComponent],
      providers: [
        provideCharts(withDefaultRegisterables()),
        { provide: CompaniesClient, useValue: mockCompaniesClient }
      ]
    })
      .compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(BoardAdminComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should render a visible empty state when no companies exist', () => {
    expect(fixture.nativeElement.textContent).toContain('No companies found');
  });

  it('should render company data after the requests complete', () => {
    mockCompaniesClient.getCompanies.and.returnValue(of([{ id: 'company-1', name: 'Example Company' }]));
    mockCompaniesClient.getCompany.and.returnValue(of({
      id: 'company-1',
      name: 'Example Company',
      employeeCount: 3
    } as CompanyDetailDto));

    component.loadDashboard();
    fixture.detectChanges();

    expect(component.isLoading).toBeFalse();
    expect(fixture.nativeElement.textContent).toContain('Example Company');
    expect(fixture.nativeElement.textContent).not.toContain('Loading platform data');
  });
});
