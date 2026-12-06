import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { of } from 'rxjs';
import { DepartmentsClient } from '../client';
import { TokenStorageService } from '../_services/token-storage.service';

import { DepartmentsComponent } from './departments.component';
import { MaterialModule } from '../material/material.module';

describe('DepartmentsComponent', () => {
  let component: DepartmentsComponent;
  let fixture: ComponentFixture<DepartmentsComponent>;

  beforeEach(async () => {
    const mockDepartmentClient = jasmine.createSpyObj('DepartmentsClient', ['getDepartmentsByCompanyId']);
    mockDepartmentClient.getDepartmentsByCompanyId.and.returnValue(of([]));

    const mockTokenStorageService = jasmine.createSpyObj('TokenStorageService', ['getUser']);
    mockTokenStorageService.getUser.and.returnValue({ companyId: '1' });

    const mockSnackBar = jasmine.createSpyObj('MatSnackBar', ['open']);
    const mockDialog = jasmine.createSpyObj('MatDialog', ['open']);
    mockDialog.open.and.returnValue({ afterClosed: () => of(null) });

    await TestBed.configureTestingModule({
      imports: [DepartmentsComponent, MaterialModule],
      providers: [
        { provide: DepartmentsClient, useValue: mockDepartmentClient },
        { provide: TokenStorageService, useValue: mockTokenStorageService },
        { provide: MatSnackBar, useValue: mockSnackBar },
        { provide: MatDialog, useValue: mockDialog },
      ]
    }).compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(DepartmentsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should show a clear empty state when no departments exist', () => {
    expect(fixture.nativeElement.textContent).toContain('No departments yet');
    expect(fixture.nativeElement.querySelector('.empty-state')).not.toBeNull();
  });

  it('should render a card for each department and show the total count', () => {
    component.departments.set([
      { id: '1', name: 'Human Resources' },
      { id: '2', name: 'Sales' },
    ]);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelectorAll('.department-card').length).toBe(2);
    expect(fixture.nativeElement.textContent).toContain('2 departments');
    expect(fixture.nativeElement.textContent).toContain('Human Resources');
  });
});
