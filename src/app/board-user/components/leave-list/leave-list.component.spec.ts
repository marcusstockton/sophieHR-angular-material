import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { of } from 'rxjs';
import { LeaveRequest, LeaveRequestsClient } from 'src/app/client';

import { LeaveListComponent } from './leave-list.component';
import { MaterialModule } from 'src/app/material/material.module';

describe('LeaveListComponent', () => {
  let component: LeaveListComponent;
  let fixture: ComponentFixture<LeaveListComponent>;
  let mockLeaveRequestsClient: jasmine.SpyObj<LeaveRequestsClient>;

  beforeEach(async () => {
    mockLeaveRequestsClient = jasmine.createSpyObj('LeaveRequestsClient', ['getLeaveRequestsForEmployee']);
    mockLeaveRequestsClient.getLeaveRequestsForEmployee.and.returnValue(of([]));

    const mockMatDialog = jasmine.createSpyObj('MatDialog', ['open']);
    mockMatDialog.open.and.returnValue({ afterClosed: () => of(null) });

    await TestBed.configureTestingModule({
      imports: [MaterialModule],
      declarations: [LeaveListComponent],
      providers: [
        { provide: LeaveRequestsClient, useValue: mockLeaveRequestsClient },
        { provide: MatDialog, useValue: mockMatDialog },
      ]
    }).compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(LeaveListComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('loads and displays leave requests for the employee input', () => {
    const request: LeaveRequest = {
      id: 'leave-1',
      employeeId: 'employee-1',
      startDate: new Date('2026-12-10'),
      endDate: new Date('2026-12-12'),
      leaveType: 0
    };
    mockLeaveRequestsClient.getLeaveRequestsForEmployee.and.returnValue(of([request]));

    fixture.componentRef.setInput('employeeId', 'employee-1');
    fixture.detectChanges();

    expect(mockLeaveRequestsClient.getLeaveRequestsForEmployee).toHaveBeenCalledWith('employee-1');
    expect(component.leaveRequests).toEqual([request]);
    expect(fixture.nativeElement.textContent).toContain('10 Dec 2026');
  });
});
