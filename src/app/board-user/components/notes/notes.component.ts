import { ChangeDetectorRef, Component, EventEmitter, Input, Output } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { finalize, timeout } from 'rxjs';
import { NoteDetailDto, NotesClient, NoteType } from 'src/app/client';
import { NoteFormDialogComponent } from 'src/app/dialogs/notes/note-form-dialog/note-form-dialog.component';

@Component({
  selector: 'app-notes',
  templateUrl: './notes.component.html',
  styleUrls: ['./notes.component.scss'],
  standalone: false
})
export class NotesComponent {

  notes: NoteDetailDto[] = [];
  isLoading = false;
  loadError = false;
  private employeeIdValue: string | undefined;

  constructor(
    readonly dialog: MatDialog,
    private notesClient: NotesClient,
    private cdr: ChangeDetectorRef) { }
  @Input()
  set employeeId(value: string | undefined) {
    if (value && value !== this.employeeIdValue) {
      this.employeeIdValue = value;
      this.getEmployeeNotes(value);
    }
  }
  get employeeId(): string | undefined {
    return this.employeeIdValue;
  }
  @Output() noteChangedEvent = new EventEmitter<boolean>();

  public openNoteDialog(note: any) {
    const dialogRef = this.dialog.open(NoteFormDialogComponent, {
      width: '620px',
      maxWidth: 'calc(100vw - 32px)',
      panelClass: 'professional-dialog',
      data: { note, employeeId: this.employeeId }
    });
    dialogRef.afterClosed().subscribe({
      next: (res: any) => {
        if (res?.data === 'created' || res?.data === 'updated' || res?.data === 'deleted') {
          this.getEmployeeNotes(this.employeeId);
        }
      },
      error: () => { },
    });
  };

  getEmployeeNotes(employeeId: string | undefined = this.employeeId) {
    if (!employeeId) {
      this.isLoading = false;
      this.loadError = true;
      this.cdr.detectChanges();
      return;
    }

    this.isLoading = true;
    this.loadError = false;
    this.notesClient.getNotesForEmployee(employeeId).pipe(
      timeout({ first: 10000 }),
      finalize(() => {
        this.isLoading = false;
        this.cdr.detectChanges();
      })
    ).subscribe({
      next: (result: NoteDetailDto[]) => {
        this.notes = (result ?? []).sort((a, b) =>
          new Date(b.createdDate ?? 0).getTime() - new Date(a.createdDate ?? 0).getTime());
        this.loadError = false;
      },
      error: error => {
        this.notes = [];
        this.loadError = true;
        console.error('Failed to load employee notes', error);
      }
    });
  }

  getNoteTypeNameByValue(value: number) {
    return NoteType[value];
  }

}
