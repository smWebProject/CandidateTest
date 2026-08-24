import {
  Component, Input, Output, EventEmitter, OnChanges,
  ChangeDetectorRef, inject,
} from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';

import { MatTableModule }      from '@angular/material/table';
import { MatSortModule, Sort } from '@angular/material/sort';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatChipsModule }      from '@angular/material/chips';
import { MatIconModule }       from '@angular/material/icon';

import {
  RequestDto,
  statusLabel,
  requestTypeLabel,
} from '../../../core/models/request.models';

@Component({
  selector: 'app-results-table',
  standalone: true,
  imports: [
    CommonModule,
    DatePipe,
    MatTableModule,
    MatSortModule,
    MatPaginatorModule,
    MatProgressSpinnerModule,
    MatChipsModule,
    MatIconModule,
  ],
  templateUrl: './results-table.component.html',
  styleUrls: ['./results-table.component.scss'],
})
export class ResultsTableComponent implements OnChanges {
  @Input() items:         RequestDto[]   = [];
  @Input() totalCount:    number         = 0;
  @Input() page:          number         = 1;
  @Input() pageSize:      number         = 20;
  @Input() loading:       boolean        = false;
  @Input() error:         string | null  = null;
  @Input() sortBy:        string         = 'createdAt';
  @Input() sortDirection: 'asc' | 'desc' = 'desc';

  @Output() sortChanged = new EventEmitter<{ sortBy: string; sortDirection: 'asc' | 'desc' }>();
  @Output() pageChanged = new EventEmitter<{ page: number; pageSize: number }>();

  get pageIndex(): number { return this.page - 1; }

  readonly displayedColumns = [
    'requestNumber', 'status', 'requestType',
    'customerId', 'ownerId', 'createdAt',
  ];
  readonly pageSizeOptions  = [10, 20, 50];
  readonly statusLabel      = statusLabel;
  readonly requestTypeLabel = requestTypeLabel;
  readonly min = Math.min;

  activeSort: string              = 'createdAt';
  sortDir:    'asc' | 'desc' | '' = 'desc';

  // Needed to trigger mat-sort UI update in zoneless mode
  private readonly cdr = inject(ChangeDetectorRef);

  ngOnChanges(): void {
    this.activeSort = this.sortBy;
    this.sortDir    = this.sortDirection;
    // In zoneless mode Angular doesn't automatically re-check Material components
    // when @Input values change — we need to tell it explicitly.
    this.cdr.markForCheck();
  }

  onSortChange(sort: Sort): void {
    if (!sort.active || sort.direction === '') {
      this.sortChanged.emit({ sortBy: 'createdAt', sortDirection: 'desc' });
      return;
    }
    this.sortChanged.emit({
      sortBy:        sort.active,
      sortDirection: sort.direction as 'asc' | 'desc',
    });
  }

  onPageChange(event: PageEvent): void {
    this.pageChanged.emit({
      page:     event.pageIndex + 1,
      pageSize: event.pageSize,
    });
  }
}
