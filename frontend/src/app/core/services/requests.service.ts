import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { PagedResult, RequestDto, SearchParams } from '../models/request.models';
import { environment } from '../../../environments/environment';

@Injectable({ providedIn: 'root' })
export class RequestsService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/api/requests`;

  /**
   * Calls GET /api/requests/search with all active filters.
   *
   * The server expects enum values as integers (status=1&status=2).
   * Arrays are serialized as repeated params (not status[]=1) because
   * that's what ASP.NET Core's int[]? binding expects by default.
   *
   * Headers simulate the auth mechanism used by the existing API:
   *   X-User-Id  : current user id
   *   X-Is-Admin : "true" | "false"
   */
  searchRequests(
    params: SearchParams,
    userId: number   = 1,
    isAdmin: boolean = false,
  ): Observable<PagedResult<RequestDto>> {
    const headers = new HttpHeaders({
      'X-User-Id':  String(userId),
      'X-Is-Admin': String(isAdmin),
    });

    let httpParams = new HttpParams()
      .set('sortBy',        params.sortBy)
      .set('sortDirection', params.sortDirection)
      .set('page',          String(params.page))
      .set('pageSize',      String(params.pageSize));

    // Optional string filter
    if (params.requestNumber?.trim()) {
      httpParams = httpParams.set('requestNumber', params.requestNumber.trim());
    }

    // Optional date range
    if (params.createdFrom) {
      httpParams = httpParams.set('createdFrom', params.createdFrom);
    }
    if (params.createdTo) {
      httpParams = httpParams.set('createdTo', params.createdTo);
    }

    // Arrays: append each value as a separate param (ASP.NET Core style)
    // e.g. status=1&status=3  (not status[0]=1)
    if (params.status?.length) {
      params.status.forEach(s => {
        httpParams = httpParams.append('status', String(s));
      });
    }
    if (params.requestType?.length) {
      params.requestType.forEach(t => {
        httpParams = httpParams.append('requestType', String(t));
      });
    }

    return this.http.get<PagedResult<RequestDto>>(
      `${this.baseUrl}/search`,
      { headers, params: httpParams },
    );
  }
}
