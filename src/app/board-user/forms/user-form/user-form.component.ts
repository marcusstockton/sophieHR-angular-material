import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Component, OnInit, OnDestroy, ChangeDetectorRef } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { DomSanitizer } from '@angular/platform-browser';
import { ActivatedRoute } from '@angular/router';
import { Observable, Subscription } from 'rxjs';
import { CompaniesClient, DepartmentDetailDto, DepartmentsClient, EmployeeAddress, EmployeeCreateDto, EmployeeDetailDto, EmployeeListDto, EmployeesClient, KeyValuePairOfGuidAndstring } from 'src/app/client';
import { startWith, debounceTime, distinctUntilChanged, switchMap, map } from 'rxjs/operators';
import { MatSnackBar } from '@angular/material/snack-bar';
import { RandomUser } from 'src/app/models/RandomUser';
import { environment } from 'src/environments/environment';

@Component({
  selector: 'app-user-form',
  templateUrl: './user-form.component.html',
  styleUrls: ['./user-form.component.scss'],
  standalone: false
})
export class UserFormComponent implements OnInit, OnDestroy {
  imageSrc: any;
  userForm: FormGroup;
  public editing: boolean = false;
  public loading: boolean = false;
  public saving: boolean = false;
  public companies: KeyValuePairOfGuidAndstring[];
  public companyId: string = '';
  filteredOptions: Observable<any> | undefined;
  gettingTitles: boolean = false;

  titles: string[];
  managers: EmployeeListDto[] = [];
  departments: DepartmentDetailDto[];
  employeeTypes: string[] = [];
  public employeeType: string = "User";
  private routeSub: Subscription;
  private currentUserId: string | null = null;

  constructor(
    private formBuilder: FormBuilder,
    private route: ActivatedRoute,
    private employeeService: EmployeesClient,
    private companyService: CompaniesClient,
    private deptService: DepartmentsClient,
    private sanitizer: DomSanitizer,
    private http: HttpClient,
    private _snackBar: MatSnackBar,
    private cdr: ChangeDetectorRef
  ) {

  }

  public onValueChanged() {
    this.filteredOptions = this.userForm.controls['jobTitle'].valueChanges.pipe(
      startWith(''),
      debounceTime(400),
      distinctUntilChanged(),
      switchMap(val => {
        if (val && this.userForm.controls['jobTitle'].dirty) {
          return this.filter(val)
        }
        return "";
      })
    );
    this.gettingTitles = false;
  }

  filter(val: string): Observable<any> {
    this.gettingTitles = true;
    return this.employeeService.jobTitleAutoComplete(val)
      .pipe(
        map(response => response.filter(option => {
          return option;
        }, this.gettingTitles = false))
      );

  }

  onFileChange(event: any) {
    if (event.target.files && event.target.files.length) {
      const [file] = event.target.files;
      const objectUrl = URL.createObjectURL(file);
      this.imageSrc = this.sanitizer.bypassSecurityTrustUrl(objectUrl);
      this.cdr.detectChanges();

      const formData = new FormData();
      formData.append('avatar', file);

      if (this.editing) {
        const id = this.currentUserId;
        this.http.post(`${environment.base_url}/api/Employees/${id}/upload-avatar`, formData).subscribe({
          next: () => {
            this._snackBar.open('Avatar updated', 'OK', { duration: 5000, panelClass: ['success-snackbar'] });
            this.cdr.detectChanges();
          },
          error: (err) => this._snackBar.open(err, 'Ok', { duration: 5000, panelClass: ['error-snackbar'] })
        });
      }

      this.userForm.controls['avatar'].setValue(formData);
    }
  }

  ngOnInit(): void {

    this.userForm = this.formBuilder.group({
      id: [null],
      firstName: [null, [Validators.required]],
      middleName: [null],
      lastName: [null, [Validators.required]],
      userName: [null, [Validators.required]],
      title: [null, [Validators.required]],
      gender: [null, [Validators.required]],
      workEmailAddress: [null, [Validators.required, Validators.email]],
      personalEmailAddress: [null, [Validators.email]],
      workPhoneNumber: [null],
      workMobileNumber: [null],
      phoneNumber: [null],
      personalMobileNumber: [null],
      jobTitle: [null, [Validators.required]],
      holidayAllowance: [null, [Validators.required, Validators.min(0), Validators.max(60)]],
      dateOfBirth: [null, [Validators.required]],
      startOfEmployment: [null, [Validators.required]],
      address: this.formBuilder.group({
        line1: [null, [Validators.required]],
        line2: [null],
        line3: [null],
        line4: [null],
        postcode: [null, [Validators.required]],
        county: [null, [Validators.required]],
      }),
      managerId: [null, [Validators.required]],
      avatar: [null, [Validators.required]],
      departmentId: [null, [Validators.required]],
      companyId: [null, [Validators.required]],
      passportNumber: [null, []],
      nationalInsuranceNumber: [null, [Validators.pattern("^[A-Z]{0,2}[0-9]{0,6}[A-Z]{0,1}?$")]]
    });

    this.onValueChanged();

    this.loading = true;
    this.companyService.getCompanyNames().subscribe((result) => {
      this.companies = result;
      if (result.length === 1) {
        this.userForm.controls['companyId'].setValue(result[0].key);
        this.getManagersForComany(result[0].key!);
        this.getDepartmentsForCompany(result[0].key!);
        // this.loading = false;
      }
      this.cdr.detectChanges();
    })
    this.employeeService.getTitles().subscribe((result) => {
      this.titles = result;
      this.cdr.detectChanges();
    });

    this.employeeService.getRoles().subscribe((result) => {
      this.employeeTypes = result;
      this.cdr.detectChanges();
    });

    // Subscribe to param changes
    this.routeSub = this.route.paramMap.subscribe(params => {
      this.currentUserId = params.get('userid');
      if (this.currentUserId) {
        this.loadEmployee(this.currentUserId);
      } else {
        this.editing = false;
        this.loading = false;
      }
    });
  }

  ngOnDestroy(): void {
    if (this.routeSub) {
      this.routeSub.unsubscribe();
    }
  }

  private loadEmployee(id: string): void {
    console.log('Loading employee for edit:', id);
    this.loading = true;
    this.editing = true;

    this.employeeService.getEmployee(id).subscribe({
      next: user => {
        console.log('Employee loaded for edit:', user.firstName);
        this.imageSrc = this.sanitizer.bypassSecurityTrustUrl("data:image/png;base64, " + user.avatar?.avatar);
        this.userForm.patchValue(this.mapEmployeeToForm(user));
        this.loading = false;
        const companyId = user.company?.id ?? user.companyId;
        if (companyId) {
          this.getManagersForComany(companyId);
          this.getDepartmentsForCompany(companyId);
        }
        this.cdr.detectChanges();
      },
      error: err => {
        console.log('Error loading employee:', err);
        this.loading = false;
        this.showError(`An Error Occured ${err}`);
        this.cdr.detectChanges();
      }
    });
  }

  companyChange(companyId: string): void {
    this.companyId = companyId;
    this.userForm.controls['companyId'].setValue(companyId);
    this.userForm.controls['managerId'].reset();
    this.userForm.controls['departmentId'].reset();
    this.getManagersForComany(companyId);
    this.getDepartmentsForCompany(companyId);
  }

  departmentChange(departmentId: string): void {
    this.userForm.controls['departmentId'].setValue(departmentId);
    const matchingManagers = this.managers.filter(manager => manager.departmentId === departmentId);
    const managerControl = this.userForm.controls['managerId'];

    if (matchingManagers.length === 1) {
      managerControl.setValue(matchingManagers[0].id ?? null);
      return;
    }

    if (!matchingManagers.some(manager => manager.id === managerControl.value)) {
      managerControl.reset();
    }
  }

  employeeTypeChange(employeeType: string): void {
    this.employeeType = employeeType;
    const managerControl = this.userForm.controls['managerId'];

    if (employeeType === 'Manager') {
      managerControl.clearValidators();
    } else {
      managerControl.setValidators(Validators.required);
    }

    managerControl.updateValueAndValidity();
  }

  get managerIsOptional(): boolean {
    return !this.editing && this.employeeType === 'Manager';
  }

  get managersForSelectedDepartment(): EmployeeListDto[] {
    const departmentId = this.userForm?.controls['departmentId']?.value;
    return departmentId
      ? this.managers.filter(manager => manager.departmentId === departmentId)
      : [];
  }

  private getManagersForComany(companyId: string) {
    this.loading = true;
    this.employeeService.getManagersForCompanyId(companyId).subscribe((result: EmployeeListDto[]) => {
      this.managers = result ?? [];
      this.departmentChange(this.userForm.controls['departmentId'].value);
      this.loading = false;
      this.cdr.detectChanges();
    });
  }

  private getDepartmentsForCompany(companyId: string): void {
    this.loading = true;
    this.deptService.getDepartmentsByCompanyId(companyId).subscribe((depts: DepartmentDetailDto[]) => {
      this.departments = depts;
      this.loading = false;
      this.cdr.detectChanges();
    })
  }

  get userFormControl() {
    return this.userForm.controls;
  }
  get addressControls() {
    return ((this.userForm.get('address') as FormGroup).controls)
  }

  submit(form: FormGroup) {
    if (!form.valid) {
      form.markAllAsTouched();
      return;
    }
    if (this.saving) {
      return;
    }

    this.saving = true;
    if (this.editing) {
      var employeeId = this.currentUserId;
      var address = { ...form.value.address } as EmployeeAddress;
      var empDetails = { ...form.value } as EmployeeDetailDto;
      empDetails.address = address;

      this.employeeService.putEmployee(employeeId!, empDetails).subscribe({
        next: (result: EmployeeDetailDto) => {
          this.saving = false;
          this._snackBar.open("Employee updated successfully", "OK", {
            duration: 2000,
            panelClass: ['success-snackbar']
          });
          this.cdr.detectChanges();
        },
        error: err => {
          this.saving = false;
          this.showError(`An Error Occured ${err}`);
          this.cdr.detectChanges();
        }
      })
    } else {
      // creating
      var address = { ...form.value.address } as EmployeeAddress;
      var ef2 = { ...form.value } as EmployeeCreateDto;
      ef2.username = form.value.userName;
      console.log("NEW EMPLOYEE DEETS: " + ef2.username);
      ef2.address = address;

      this.employeeService.createEmployee(this.employeeType, ef2).subscribe({
        next: (result: EmployeeDetailDto) => {
          if (result.id) {
            var formData = form.controls['avatar'].value;
            this.http.post(`${environment.base_url}/api/Employees/${result.id}/upload-avatar`, formData).subscribe({
              next: res => {
                this.saving = false;
                this._snackBar.open("Employee created successfully", "Ok", { duration: 5000, panelClass: ["success-snackbar"] });
                this.cdr.detectChanges();
              }, error: err => {
                this.saving = false;
                this.showError(`An Error Occured ${err}`)
                this.cdr.detectChanges();
              }
            })
          } else {
            this.saving = false;
            this.showError('The employee was created, but the server did not return an employee ID.');
            this.cdr.detectChanges();
          }
        },
        error: (err: any) => {
          this.saving = false;
          this.showError(`An Error Occured ${err}`);
          this.cdr.detectChanges();
        }
      });
    }


  }

  updateTitle(event: any) {
    this.userForm.controls['title'].setValue(event.value);
  }


  uppercaseNationalInsurance(event: Event): void {
    const input = event.target as HTMLInputElement;
    const value = input.value.toUpperCase();
    if (input.value !== value) {
      input.value = value;
      this.userForm.controls['nationalInsuranceNumber'].setValue(value);
    }
  }


  private mapEmployeeToForm(user: EmployeeDetailDto): any {
    return {
      id: user.id,
      firstName: user.firstName,
      middleName: user.middleName,
      lastName: user.lastName,
      userName: user.userName,
      title: user.title,
      gender: user.gender,
      workEmailAddress: user.workEmailAddress,
      personalEmailAddress: user.personalEmailAddress,
      workPhoneNumber: user.workPhoneNumber,
      workMobileNumber: user.workMobileNumber,
      phoneNumber: user.phoneNumber,
      personalMobileNumber: user.personalMobileNumber,
      jobTitle: user.jobTitle,
      holidayAllowance: user.holidayAllowance,
      dateOfBirth: user.dateOfBirth,
      startOfEmployment: user.startOfEmployment,
      address: {
        line1: user.address?.line1,
        line2: user.address?.line2,
        line3: user.address?.line3,
        line4: user.address?.line4,
        postcode: user.address?.postcode,
        county: user.address?.county,
      },
      managerId: user.managerId,
      avatar: user.avatar,
      employeeAvatarId: user.avatar?.id,
      departmentId: user.department?.id,
      companyId: user.company?.id,
      passportNumber: user.passportNumber,
      nationalInsuranceNumber: user.nationalInsuranceNumber
    };
  }

  private showError(message: string) {
    this._snackBar.open(message, "OK", { duration: 5000, panelClass: ['error-snackbar'] });
  }


  /// This and the titleCaseWord funciton are just for me when deving as i'm lazy and just need some demo data...
  // TODO: Remove before this goes anywhere other than a dev env lol
  // TODO: Remove - doesn't seem to work - getting CORS error - need to fix this
  generateRandomUserData() {
    const url = "https://randomuser.me/api/?nat=gb";

    // Create headers
    const headers = new HttpHeaders({
      'Access-Control-Allow-Origin': '*',
      'content-type': 'application/json',
      'Access-Control-Allow-Headers': 'Origin, X-Requested-With, Content-Type, Accept',
    });
    this.http.get<RandomUser>(url, { headers }).subscribe(
      {
        next: (data) => {
          this.userForm.patchValue({
            firstName: data.results[0].name.first,
            lastName: data.results[0].name.last,
            userName: data.results[0].login.username + '@example.com',
            title: data.results[0].name.title,
            gender: this.titleCaseWord(data.results[0].gender),
            workEmailAddress: data.results[0].email,
            workPhoneNumber: data.results[0].phone,
            workMobileNumber: data.results[0].cell,
            dateOfBirth: new Date(data.results[0].dob.date),
            startOfEmployment: new Date(),
            holidayAllowance: (Math.random() * 40 | 7) + 1,
            nationalInsuranceNumber: data.results[0].id.value.replace(/\s/g, ""),
            address: {
              line1: data.results[0].location.street.number + " " + data.results[0].location.street.name,
              postcode: data.results[0].location.postcode,
              county: data.results[0].location.state,
            },
          });
        },
        error: (err) => {
          this.showError(`An Error Occured ${err}`);
        }
      }
    )

  }
  // TODO: Remove before this goes anywhere other than a dev env lol
  titleCaseWord(word: string) {
    if (!word) return word;
    return word[0].toUpperCase() + word.substr(1).toLowerCase();
  }


}
