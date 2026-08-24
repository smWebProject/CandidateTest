# Design – Requests Search & Filter Feature

## Architecture Overview

The solution follows the existing Clean Architecture layering:

```
Requests.Api          → HTTP concerns, validation, controller
Requests.Application  → IRequestService, DTOs, query objects
Requests.Domain       → Entities, enums (unchanged)
Requests.Infrastructure → IQueryable repository, EF Core
frontend/             → Angular 17 standalone app
```

---

## Backend Design

### 1. New Query Object: `SearchRequestsQuery`

Location: `Requests.Application/Requests/SearchRequestsQuery.cs`

Encapsulates all filter, sort, and pagination parameters.
Separating the query from the method signature keeps the interface stable
when new filters are added.

```csharp
public sealed record SearchRequestsQuery(
    string? RequestNumber,
    IReadOnlyList<RequestStatus> Statuses,
    IReadOnlyList<RequestType> RequestTypes,
    DateTime? CreatedFrom,
    DateTime? CreatedTo,
    string SortBy,           // default: "createdAt"
    string SortDirection,    // "asc" | "desc"
    int Page,                // 1-based
    int PageSize             // max 100
);
```

### 2. New Response DTO: `PagedResult<T>`

Location: `Requests.Application/Common/PagedResult.cs`

Generic wrapper so pagination can be reused across features.

```csharp
public sealed record PagedResult<T>(
    IReadOnlyList<T> Items,
    int TotalCount,
    int Page,
    int PageSize
)
{
    public int TotalPages => (int)Math.Ceiling((double)TotalCount / PageSize);
}
```

### 3. Extended Repository Interface

Location: `Requests.Application/Requests/IRequestRepository.cs`

Add a new method alongside the existing one (no breaking change):

```csharp
Task<(List<Request> Items, int TotalCount)> SearchAsync(
    SearchRequestsQuery query,
    int currentUserId,
    bool isAdministrator,
    CancellationToken cancellationToken = default);
```

**Why the repository gets userId/isAdmin:**
The authorization filter must be part of the SQL query (not in-memory).
The repository is the layer that owns the `IQueryable`, so it's the right place
to apply the security predicate before any `.ToList()`.

### 4. Repository Implementation

Location: `Requests.Infrastructure/Repositories/RequestRepository.cs`

Build the query composably:

```
IQueryable<Request> query = _db.Requests;

// 1. Authorization (always applied)
if (!isAdministrator)
    query = query.Where(r => r.OwnerId == userId || r.AssignedToUserId == userId);

// 2. Optional filters (each only applied if parameter is present)
if (!string.IsNullOrWhiteSpace(q.RequestNumber))
    query = query.Where(r => r.RequestNumber.Contains(q.RequestNumber));

if (q.Statuses.Count > 0)
    query = query.Where(r => q.Statuses.Contains(r.Status));

if (q.RequestTypes.Count > 0)
    query = query.Where(r => q.RequestTypes.Contains(r.RequestType));

if (q.CreatedFrom.HasValue)
    query = query.Where(r => r.CreatedAt >= q.CreatedFrom.Value);

if (q.CreatedTo.HasValue)
    query = query.Where(r => r.CreatedAt <= q.CreatedTo.Value);

// 3. Count BEFORE pagination (single DB call with COUNT)
int totalCount = await query.CountAsync(cancellationToken);

// 4. Sorting
query = (q.SortBy, q.SortDirection) switch {
    ("requestNumber", "asc")  => query.OrderBy(r => r.RequestNumber),
    ("requestNumber", "desc") => query.OrderByDescending(r => r.RequestNumber),
    ("status", "asc")         => query.OrderBy(r => r.Status),
    ("status", "desc")        => query.OrderByDescending(r => r.Status),
    ("requestType", "asc")    => query.OrderBy(r => r.RequestType),
    ("requestType", "desc")   => query.OrderByDescending(r => r.RequestType),
    ("createdAt", "asc")      => query.OrderBy(r => r.CreatedAt),
    _                         => query.OrderByDescending(r => r.CreatedAt), // default
};

// 5. Pagination
var items = await query
    .Skip((q.Page - 1) * q.PageSize)
    .Take(q.PageSize)
    .ToListAsync(cancellationToken);
```

**Note:** `CountAsync` is called before `Skip/Take` so the total count reflects
all matching records, not just the current page.

### 5. Service Layer

Location: `Requests.Application/Requests/IRequestService.cs` + `RequestService.cs`

Add a new method to the interface:

```csharp
Task<PagedResult<RequestDto>> SearchRequestsAsync(
    SearchRequestsQuery query,
    int currentUserId,
    bool isAdministrator,
    CancellationToken cancellationToken = default);
```

Implementation delegates to the repository and maps `Request` → `RequestDto`.

### 6. Controller Endpoint

Location: `Requests.Api/Controllers/RequestsController.cs`

New action method on the existing controller:

```
GET /api/requests/search
```

The controller:
1. Reads `X-User-Id` and `X-Is-Admin` headers (same as existing endpoint)
2. Binds query parameters with `[FromQuery]`
3. Validates: invalid sortBy, pageSize > 100, page < 1, invalid dates
4. Returns `400 BadRequest` with error dictionary on validation failure
5. Calls service, returns `200 OK` with `PagedResult<RequestDto>`

### 7. CORS Configuration

The Angular app runs on a different port, so CORS must be enabled for the dev
environment. Added in `Program.cs`:

```csharp
builder.Services.AddCors(options =>
    options.AddDefaultPolicy(p =>
        p.WithOrigins("http://localhost:4200").AllowAnyHeader().AllowAnyMethod()));
app.UseCors();
```

---

## Frontend Design (Angular)

### Project Setup

- Angular 17 standalone components (no NgModules needed)
- Angular Material for UI components (table, form fields, paginator, datepicker)
- HttpClient for API calls
- Router for URL state management

### Folder Structure

```
frontend/
├── src/
│   ├── app/
│   │   ├── core/
│   │   │   ├── models/          ← TypeScript interfaces matching API DTOs
│   │   │   └── services/
│   │   │       └── requests.service.ts  ← HttpClient wrapper
│   │   ├── features/
│   │   │   └── requests/
│   │   │       ├── search-form/         ← Filter form component
│   │   │       ├── results-table/       ← Table + pagination component
│   │   │       └── requests-page/       ← Parent page component
│   │   └── app.component.ts
│   └── environments/
│       └── environment.ts    ← API base URL
```

### State Management Strategy

No NgRx needed for this scale. State lives in `RequestsPageComponent`:
- Current filter values (form model)
- Current page / pageSize / sortBy / sortDirection
- API response (items, totalCount)
- Loading / error flags

Filters are synced to/from URL using Angular Router's `queryParams`.

### API Service

```typescript
searchRequests(params: SearchParams, userId: number, isAdmin: boolean): Observable<PagedResult<RequestDto>>
```

Builds `HttpParams` from the filter object, attaches headers, calls
`GET /api/requests/search`.

### Filter Form Flow

1. User changes a filter field
2. 300ms debounce fires (for text input)
3. Page resets to 1
4. URL query params updated via `router.navigate`
5. Component reacts to `queryParams` change → calls API

---

## Key Design Decisions

### Decision 1: Authorization at DB level (not service level)
**Chosen:** Apply security WHERE clause in the repository, before any data is fetched.
**Alternative:** Filter in-memory in RequestService (current approach).
**Why:** With millions of rows, loading all rows and filtering in memory is O(n) memory and time. DB-level filtering is O(log n) with an index on OwnerId.

### Decision 2: IQueryable composition over Stored Procedures
**Chosen:** Build filter predicates by chaining `.Where()` on `IQueryable<Request>`.
**Alternative:** Raw SQL / stored procedures.
**Why:** Type-safe, testable, composable. Each filter is independent and easy to add/remove. EF Core translates this to efficient parameterized SQL.

### Decision 3: New `/search` endpoint over modifying existing `/` endpoint
**Chosen:** Keep `GET /api/requests` unchanged, add `GET /api/requests/search`.
**Alternative:** Add query params to the existing endpoint.
**Why:** Backward compatibility — existing clients are not broken. The new endpoint has a different contract (paginated response vs. flat list).

### Decision 4: PagedResult as a generic wrapper
**Chosen:** `PagedResult<T>` generic record in Application/Common.
**Alternative:** Hard-code pagination fields in `RequestDto`.
**Why:** Reusable across any future paginated endpoint (Documents, Customers, etc.).

### Decision 5: Angular Material over custom CSS
**Chosen:** Angular Material for table, paginator, form controls.
**Alternative:** Plain HTML / TailwindCSS.
**Why:** Faster to build, consistent UX, accessible by default (WCAG 2.1), and matches the "show competence not art" goal of a candidate test.
