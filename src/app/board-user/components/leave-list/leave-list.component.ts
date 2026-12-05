import { ChangeDetectorRef, Component, Input, OnChanges, SimpleChanges } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { LeaveRequest, LeaveRequestsClient } from 'src/app/client';
import { LeaveRequestFormComponent } from '../../dialogs/leave/leave-request-form/leave-request-form.component';
import { LeaveType } from 'src/app/client';
import { finalize, timeout } from 'rxjs';

@Component({
  selector: 'app-leave-list',
  templateUrl: './leave-list.component.html',
  styleUrls: ['./leave-list.component.scss'],
  standalone: false
})
export class LeaveListComponent implements OnChanges {

  @Input() employeeId: string | undefined;
  LeaveType: typeof LeaveType = LeaveType;

  public leaveRequests: LeaveRequest[] = [];
  public isLoading = false;
  public loadError = false;

  constructor(
  private leaveRequestClient: LeaveRequestsClient,
  readonly dialog: MatDialog,
  private cdr: ChangeDetectorRef
  ) { }

  ngOnChanges(changes: SimpleChanges): void {
  const employeeId = changes['employeeId']?.currentValue as string | undefined;
  if (employeeId) {
    this.loadLeaveRequests(employeeId);
  }
  }

  loadLeaveRequests(employeeId = this.employeeId): void {
  if (!employeeId) {
    this.leaveRequests = [];
    this.loadError = true;
    this.isLoading = false;
    this.cdr.detectChanges();
    return;
  }

  this.isLoading = true;
  this.loadError = false;
  this.leaveRequestClient.getLeaveRequestsForEmployee(employeeId).pipe(
    timeout({ first: 10000 }),
    finalize(() => {
      this.isLoading = false;
      this.cdr.detectChanges();
    })
  ).subscribe({
    next: (result: LeaveRequest[]) => {
      this.leaveRequests = (result ?? []).sort((a, b) =>
        new Date(b.startDate ?? 0).getTime() - new Date(a.startDate ?? 0).getTime());
    },
    error: error => {
      this.leaveRequests = [];
      this.loadError = true;
      console.error('Failed to load employee leave requests', error);
    }
  });
  }


  openLeaveDialog(leaveRequest: any) {
    let dialogRef = this.dialog.open(LeaveRequestFormComponent, {
      width: '800px',
      maxWidth: 'calc(100vw - 32px)',
      panelClass: 'professional-dialog',
      data: { leaveRequest, employeeId: this.employeeId }
    });
    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        this.loadLeaveRequests();
      }
    });
  }

  public getLeaveApproval(leaveRequest: LeaveRequest) {
    if (leaveRequest.approved && leaveRequest.approvedById) {
      // approved
      return "check";
    }
    else if (!leaveRequest.approved && leaveRequest.approvedById == null) {
      // In progress
      return "pending"
    }
    else if (!leaveRequest.approved) {
      // denied
      return "clear";
    }
    return "";
  }

  public getLeaveStatus(leaveRequest: LeaveRequest): string {
    if (leaveRequest.approved && leaveRequest.approvedById) {
      return 'Approved';
    }
    if (!leaveRequest.approved && leaveRequest.approvedById != null) {
      return 'Declined';
    }
    return 'Pending';
  }
}
