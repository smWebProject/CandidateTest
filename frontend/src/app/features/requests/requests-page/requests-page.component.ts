import { Component, OnInit, OnDestroy, inject, ChangeDetectorRef } from '@angular/core';
import { CommonModule }        from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { Subject, takeUntil, switchMap, tap, catchError, of, distinctUntilChanged } from 'rxjs';
import { map } from 'rxjs/operators';

import { MatToolbarModule }     from '@angular/material/toolbar';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { FormsModule }          from '@angular/forms';

import { RequestsService }       from '../../../core/services/requests.service';
import { SearchFormComponent }   from '../search-form/search-form.component';
import { ResultsTableComponent } from '../results-table/results-table.component';
import {
  SearchParams, RequestDto, PagedResult, RequestStatus, RequestType,
} from '../../../core/models/request.models';

@Component({
  selector: 'app-requests-page',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatToolbarModule,
    MatSlideToggleModule,
    SearchFormComponent,
    ResultsTableComponent,
  ],
  templateUrl: './requests-page.component.html',
  styleUrls:   ['./requests-page.component.scss'],
})
export class RequestsPageComponent implements OnInit, OnDestroy {
  userId  = 1;
  isAdmin = false;

  currentParams: SearchParams = {
    sortBy:        'createdAt',
    sortDirection: 'desc',
    page:          1,
    pageSize:      20,
  };

  items:      RequestDto[] = [];
  totalCount  = 0;
  loading     = false;
  errorMsg:   string | null = null;

  private readonly route    = inject(ActivatedRoute);
  private readonly router   = inject(Router);
  private readonly service  = inject(RequestsService);
  private readonly cdr      = inject(ChangeDetectorRef);
  private readonly destroy$ = new Subject<void>();

  ngOnInit(): void {
    this.route.queryParams.pipe(
      map(p => this.paramsFromQuery(p)),
      distinctUntilChanged((a, b) => JSON.stringify(a) === JSON.stringify(b)),
      tap(params => {
        this.currentParams = params;
        this.loading  = true;
        this.errorMsg = null;
      }),
      switchMap(params =>
        this.service.searchRequests(params, this.userId, this.isAdmin).pipe(
          catchError(err => {
            this.errorMsg = err?.error?.title ?? 'An error occurred. Please try again.';
            this.loading  = false;
            return of(null);
          }),
        ),
      ),
      takeUntil(this.destroy$),
    ).subscribe((result: PagedResult<RequestDto> | null) => {
      if (result) {
        this.items      = result.items;
        this.totalCount = result.totalCount;
      }
      this.loading = false;
      // Tell Angular zoneless to re-render after async data arrives
      this.cdr.markForCheck();
    });

    if (!Object.keys(this.route.snapshot.queryParams).length) {
      this.navigate(this.currentParams);
    }
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  onFiltersChanged(filters: Partial<SearchParams>): void {
    this.navigate({ ...this.currentParams, ...filters, page: 1 });
  }

  onReset(): void {
    this.navigate({ sortBy: 'createdAt', sortDirection: 'desc', page: 1, pageSize: 20 });
  }

  onSortChanged(sort: { sortBy: string; sortDirection: 'asc' | 'desc' }): void {
    this.navigate({ ...this.currentParams, ...sort, page: 1 });
  }

  onPageChanged(page: { page: number; pageSize: number }): void {
    this.navigate({ ...this.currentParams, ...page });
  }

  // userId/isAdmin are NOT part of the URL, so changing them won't trigger
  // the queryParams subscription. We call the service directly instead.
  onAdminToggle(): void {
    this.loading  = true;
    this.errorMsg = null;
    this.service.searchRequests(this.currentParams, this.userId, this.isAdmin)
      .pipe(
        catchError(err => {
          this.errorMsg = err?.error?.title ?? 'An error occurred.';
          this.loading  = false;
          return of(null);
        }),
        takeUntil(this.destroy$),
      )
      .subscribe((result: PagedResult<RequestDto> | null) => {
        if (result) {
          this.items      = result.items;
          this.totalCount = result.totalCount;
        }
        this.loading = false;
        this.cdr.markForCheck();
      });
  }

  private navigate(params: SearchParams): void {
    const qp: Record<string, string | string[]> = {
      sortBy:        params.sortBy,
      sortDirection: params.sortDirection,
      page:          String(params.page),
      pageSize:      String(params.pageSize),
    };
    if (params.requestNumber)    qp['requestNumber'] = params.requestNumber;
    if (params.createdFrom)      qp['createdFrom']   = params.createdFrom;
    if (params.createdTo)        qp['createdTo']     = params.createdTo;
    if (params.status?.length)   qp['status']        = params.status.map(String);
    if (params.requestType?.length) qp['requestType'] = params.requestType.map(String);

    this.router.navigate([], {
      relativeTo:          this.route,
      queryParams:         qp,
      queryParamsHandling: 'replace',
    });
  }

  private paramsFromQuery(q: Record<string, string | string[]>): SearchParams {
    const toIntArray = (v: string | string[] | undefined): number[] => {
      if (!v) return [];
      return (Array.isArray(v) ? v : [v]).map(Number).filter(n => !isNaN(n));
    };
    return {
      requestNumber:  q['requestNumber'] as string | undefined,
      status:         toIntArray(q['status'])      as RequestStatus[],
      requestType:    toIntArray(q['requestType']) as RequestType[],
      createdFrom:    q['createdFrom'] as string | undefined,
      createdTo:      q['createdTo']   as string | undefined,
      sortBy:         (q['sortBy']        as string) || 'createdAt',
      sortDirection:  ((q['sortDirection'] as string) || 'desc') as 'asc' | 'desc',
      page:           Number(q['page'])     || 1,
      pageSize:       Number(q['pageSize']) || 20,
    };
  }
}
