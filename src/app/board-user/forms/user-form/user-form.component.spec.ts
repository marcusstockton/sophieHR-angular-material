import { ComponentFixture, TestBed } from '@angular/core/testing';
import { UntypedFormBuilder } from '@angular/forms';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { of } from 'rxjs';
import { CompaniesClient, DepartmentsClient, EmployeeListDto, EmployeesClient, KeyValuePairOfGuidAndstring } from 'src/app/client';

import { UserFormComponent } from './user-form.component';
import { BoardUserModule } from '../../board-user.module';
import { provideHttpClient, withInterceptorsFromDi } from '@angular/common/http';
import { MaterialModule } from 'src/app/material/material.module';

describe('UserFormComponent', () => {
  let component: UserFormComponent;
  let fixture: ComponentFixture<UserFormComponent>;
  let mockEmployeesClient: jasmine.SpyObj<EmployeesClient>;
  let mockCompaniesClient: jasmine.SpyObj<CompaniesClient>;
  let mockDepartmentsClient: jasmine.SpyObj<DepartmentsClient>;

  beforeEach(async () => {
    mockEmployeesClient = jasmine.createSpyObj('EmployeesClient', [
      'getTitles',
      'getRoles',
      'getEmployee',
      'getManagersForCompanyId',
      'postEmployee',
    ]);

    mockEmployeesClient.getTitles.and.returnValue(of(['Mr', 'Mrs', 'Sir']));
    mockEmployeesClient.getRoles.and.returnValue(of(['User', 'Manager', 'Admin']));
    mockEmployeesClient.getManagersForCompanyId.and.returnValue(of([]));

    mockCompaniesClient = jasmine.createSpyObj('CompaniesClient', ['getCompanyNames']);
    const companyList: KeyValuePairOfGuidAndstring[] = [
      { key: '1', value: 'Test' } as KeyValuePairOfGuidAndstring
    ];
    mockCompaniesClient.getCompanyNames.and.returnValue(of(companyList));

    mockDepartmentsClient = jasmine.createSpyObj('DepartmentsClient', ['getDepartmentsByCompanyId']);
    mockDepartmentsClient.getDepartmentsByCompanyId.and.returnValue(of([]));

    await TestBed.configureTestingModule({
      declarations: [UserFormComponent],
      imports: [BoardUserModule, MaterialModule],
      providers: [
        UntypedFormBuilder,
        provideRouter([]),
        { provide: EmployeesClient, useValue: mockEmployeesClient },
        { provide: CompaniesClient, useValue: mockCompaniesClient },
        { provide: DepartmentsClient, useValue: mockDepartmentsClient },
        { provide: ActivatedRoute, useValue: { paramMap: of(convertToParamMap({})) } },
        provideHttpClient(withInterceptorsFromDi()),
        provideHttpClientTesting(),
      ]
    }).compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(UserFormComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should load the title, role and company lookup sources into component state', () => {
    expect(mockEmployeesClient.getTitles).toHaveBeenCalled();
    expect(mockEmployeesClient.getRoles).toHaveBeenCalled();
    expect(mockCompaniesClient.getCompanyNames).toHaveBeenCalled();
    expect(component.titles).toEqual(['Mr', 'Mrs', 'Sir']);
    expect(component.employeeTypes).toEqual(['User', 'Manager', 'Admin']);
    expect(component.companies.length).toBe(1);
    expect(component.companies[0].key).toBe('1');
  });

  it('should request the manager and department lists when the only company in the company dropdown is preselected', () => {
    expect(mockEmployeesClient.getManagersForCompanyId).toHaveBeenCalledWith('1');
    expect(mockDepartmentsClient.getDepartmentsByCompanyId).toHaveBeenCalledWith('1');
  });

  it('should require a manager and department when no department manager is available', () => {
    expect(component.userForm.controls['managerId'].hasError('required')).toBeTrue();
    expect(component.userForm.controls['departmentId'].hasError('required')).toBeTrue();
    expect(fixture.nativeElement.textContent).toContain('Department manager');
    expect(fixture.nativeElement.textContent).toContain('Select a department to assign its manager.');
  });

  it('should make the manager optional when creating a manager, then require it for other employee types', () => {
    component.employeeTypeChange('Manager');
    fixture.detectChanges();

    expect(component.managerIsOptional).toBeTrue();
    expect(component.userForm.controls['managerId'].hasError('required')).toBeFalse();
    expect(fixture.nativeElement.textContent).toContain('Optional for managers.');

    component.employeeTypeChange('User');

    expect(component.managerIsOptional).toBeFalse();
    expect(component.userForm.controls['managerId'].hasError('required')).toBeTrue();
  });

  it('should automatically select the manager assigned to the selected department', () => {
    component.managers = [
      { id: 'manager-1', departmentId: 'department-1' } as EmployeeListDto,
      { id: 'manager-2', departmentId: 'department-2' } as EmployeeListDto,
    ];

    component.departmentChange('department-1');

    expect(component.userForm.controls['managerId'].value).toBe('manager-1');
    expect(component.managersForSelectedDepartment.map(manager => manager.id)).toEqual(['manager-1']);
  });

  it('should show only managers from the selected department when more than one is available', () => {
    component.managers = [
      { id: 'manager-1', departmentId: 'department-1' } as EmployeeListDto,
      { id: 'manager-2', departmentId: 'department-1' } as EmployeeListDto,
      { id: 'manager-3', departmentId: 'department-2' } as EmployeeListDto,
    ];
    component.departmentChange('department-1');

    expect(component.userForm.controls['managerId'].value).toBeNull();
    expect(component.managersForSelectedDepartment.map(manager => manager.id))
      .toEqual(['manager-1', 'manager-2']);
  });
});
