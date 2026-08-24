# Requirements – Requests Search & Filter Feature

## Overview

Add search, filtering, sorting, and pagination to the existing Requests system.
The current implementation loads all records into memory before filtering — this
must be replaced with database-level filtering to support millions of records.

---

## Functional Requirements

### REQ-1: Search by Request Number (partial match)
- The API must accept a `requestNumber` query parameter
- Matching is case-insensitive partial match (LIKE %value%)
- Empty / missing parameter means no filter on this field

### REQ-2: Filter by Status (single or multiple)
- The API must accept one or more `status` query parameters
- Valid values: `New`, `InProgress`, `Completed`, `Cancelled` (enum names or integer values)
- Empty / missing means no filter on status

### REQ-3: Filter by Date Range
- The API must accept `createdFrom` and `createdTo` query parameters (ISO 8601 date)
- Both are optional; when both are provided the range is inclusive
- Invalid date format returns 400 Bad Request with a descriptive message

### REQ-4: Filter by Request Type
- The API must accept one or more `requestType` query parameters
- Valid values: `General`, `Legal`, `Payment`, `Appeal`
- Empty / missing means no filter on type

### REQ-5: Sorting
- The API must accept `sortBy` (field name) and `sortDirection` (`asc` / `desc`) parameters
- Sortable fields: `requestNumber`, `status`, `requestType`, `createdAt`
- Default: `createdAt desc`
- Invalid field name returns 400 Bad Request

### REQ-6: Pagination
- The API must accept `page` (1-based, default 1) and `pageSize` (default 20, max 100)
- The response must include: `items`, `totalCount`, `page`, `pageSize`, `totalPages`
- `pageSize` > 100 returns 400 Bad Request

### REQ-7: Authorization (server-enforced)
- Regular user: sees only Requests where `OwnerId == userId` OR `AssignedToUserId == userId`
- Administrator: sees all Requests
- The authorization filter is applied **at the database query level** (not in-memory)
- Identity is passed via headers: `X-User-Id` (int) and `X-Is-Admin` (true/false)

### REQ-8: Invalid Input Handling
- All validation errors return HTTP 400 with a JSON body: `{ "errors": { "field": ["message"] } }`
- Unknown `sortBy` field → 400
- `page` < 1 → 400
- `pageSize` out of range (< 1 or > 100) → 400
- Invalid date format → 400

---

## Non-Functional Requirements

### NFR-1: Performance
- All filtering, sorting, and pagination must be executed at the **database level** using `IQueryable`
- No `.ToList()` or `.AsEnumerable()` before filters are applied
- The query must be built composably: each active filter adds a `.Where()` to the query

### NFR-2: Correctness of existing behavior
- The existing `GET /api/requests` endpoint must remain unchanged (backward compatibility)
- The new endpoint is `GET /api/requests/search`

---

## API Contract

### Endpoint
```
GET /api/requests/search
```

### Query Parameters
| Parameter       | Type           | Default   | Description                        |
|-----------------|----------------|-----------|------------------------------------|
| requestNumber   | string         | –         | Partial match on RequestNumber     |
| status          | int[] / string[]| –         | Filter by one or more statuses     |
| requestType     | int[] / string[]| –         | Filter by one or more types        |
| createdFrom     | date (ISO 8601)| –         | Start of creation date range       |
| createdTo       | date (ISO 8601)| –         | End of creation date range         |
| sortBy          | string         | createdAt | Field to sort by                   |
| sortDirection   | asc/desc       | desc      | Sort direction                     |
| page            | int            | 1         | Page number (1-based)              |
| pageSize        | int            | 20        | Items per page (max 100)           |

### Request Headers
| Header       | Type    | Description                          |
|--------------|---------|--------------------------------------|
| X-User-Id    | int     | Current user ID (defaults to 1)      |
| X-Is-Admin   | bool    | "true" if administrator              |

### Success Response (200 OK)
```json
{
  "items": [
    {
      "id": 1,
      "requestNumber": "REQ-000001",
      "customerId": 1,
      "ownerId": 1,
      "assignedToUserId": 2,
      "status": "New",
      "requestType": "General",
      "createdAt": "2024-01-15T00:00:00Z"
    }
  ],
  "totalCount": 150,
  "page": 1,
  "pageSize": 20,
  "totalPages": 8
}
```

### Error Response (400 Bad Request)
```json
{
  "errors": {
    "sortBy": ["Invalid sort field 'xyz'. Valid fields: requestNumber, status, requestType, createdAt"],
    "pageSize": ["pageSize must be between 1 and 100"]
  }
}
```

---

## Frontend Requirements

### FR-1: Filter Form
- Input field: Request Number (text, debounced 300ms)
- Multi-select: Status (checkbox group or multi-select dropdown)
- Multi-select: Request Type (checkbox group or multi-select dropdown)
- Date pickers: Created From / Created To
- Sort selector: field + direction
- Submit button + Reset button

### FR-2: Results Table
- Columns: Request Number, Status, Type, Customer ID, Owner ID, Created At
- Clicking column header sorts by that column (toggle asc/desc)
- Rows are clickable (future detail view, noop for now)

### FR-3: Pagination
- Page navigation: Previous / Next + page number display
- Page size selector: 10 / 20 / 50 items per page
- Shows "Showing X–Y of Z results"

### FR-4: UX States
- Loading spinner while request is in-flight
- Error message if the API returns an error
- "No results found" empty state when totalCount = 0

### FR-5: URL State
- All active filters are reflected in the URL query string
- Navigating to a URL with query params pre-fills the filter form

---

## Out of Scope

- Real authentication (JWT/OAuth) — headers are sufficient for this exercise
- Create / Update / Delete operations
- Request detail page
- Export / download functionality
