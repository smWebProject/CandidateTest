import {
  Component, Output, EventEmitter, Input,
} from '@angular/core';
import { FormsModule } from '@angular/forms';

import { MatFormFieldModule }  from '@angular/material/form-field';
import { MatInputModule }      from '@angular/material/input';
import { MatSelectModule }     from '@angular/material/select';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { MatButtonModule }     from '@angular/material/button';
import { MatIconModule }       from '@angular/material/icon';
import { CommonModule }        from '@angular/common';

import {
  SearchParams,
  STATUS_OPTIONS,
  REQUEST_TYPE_OPTIONS,
} from '../../../core/models/request.models';

@Component({
  selector: 'app-search-form',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,          // ngModel instead of ReactiveFormsModule
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatDatepickerModule,
    MatNativeDateModule,
    MatButtonModule,
    MatIconModule,
  ],
  templateUrl: './search-form.component.html',
  styleUrls: ['./search-form.component.scss'],
})
export class SearchFormComponent {
  @Input() initialParams: Partial<SearchParams> = {};
  @Output() filtersChanged = new EventEmitter<Partial<SearchParams>>();
  @Output() resetRequested = new EventEmitter<void>();

  readonly statusOptions      = STATUS_OPTIONS;
  readonly requestTypeOptions = REQUEST_TYPE_OPTIONS;

  // Simple model fields — no FormGroup, no valueChanges
  requestNumber = '';
  status:        number[] = [];
  requestType:   number[] = [];
  createdFrom:   Date | null = null;
  createdTo:     Date | null = null;

  // Called directly from template on every change event
  onFieldChange(): void {
    this.filtersChanged.emit({
      requestNumber: this.requestNumber.trim() || undefined,
      status:        this.status.length      ? [...this.status]      : undefined,
      requestType:   this.requestType.length ? [...this.requestType] : undefined,
      createdFrom:   this.createdFrom ? this.toDateString(this.createdFrom) : undefined,
      createdTo:     this.createdTo   ? this.toDateString(this.createdTo)   : undefined,
    });
  }

  onReset(): void {
    this.requestNumber = '';
    this.status        = [];
    this.requestType   = [];
    this.createdFrom   = null;
    this.createdTo     = null;
    this.resetRequested.emit();
  }

  private toDateString(date: Date): string {
    return date.toISOString().split('T')[0];
  }
}
