// Mirrors the C# RequestStatus enum values (integers sent over the wire)
export enum RequestStatus {
  New        = 1,
  InProgress = 2,
  Completed  = 3,
  Cancelled  = 4,
}

// Mirrors the C# RequestType enum values
export enum RequestType {
  General = 1,
  Legal   = 2,
  Payment = 3,
  Appeal  = 4,
}

// Mirrors C# RequestDto – what the API returns per item
export interface RequestDto {
  id:                number;
  requestNumber:     string;
  customerId:        number;
  ownerId:           number;
  assignedToUserId:  number | null;
  status:            RequestStatus;
  requestType:       RequestType;
  createdAt:         string; // ISO 8601 string from JSON
}

// Mirrors C# PagedResult<T>
export interface PagedResult<T> {
  items:      T[];
  totalCount: number;
  page:       number;
  pageSize:   number;
  totalPages: number;
}

// Parameters we send to GET /api/requests/search
export interface SearchParams {
  requestNumber?: string;
  status?:        RequestStatus[];
  requestType?:   RequestType[];
  createdFrom?:   string;  // ISO date string e.g. "2024-01-01"
  createdTo?:     string;
  sortBy:         string;
  sortDirection:  'asc' | 'desc';
  page:           number;
  pageSize:       number;
}

// Human-readable label maps used by the filter form dropdowns
export const STATUS_OPTIONS: { value: RequestStatus; label: string }[] = [
  { value: RequestStatus.New,        label: 'New'         },
  { value: RequestStatus.InProgress, label: 'In Progress' },
  { value: RequestStatus.Completed,  label: 'Completed'   },
  { value: RequestStatus.Cancelled,  label: 'Cancelled'   },
];

export const REQUEST_TYPE_OPTIONS: { value: RequestType; label: string }[] = [
  { value: RequestType.General, label: 'General' },
  { value: RequestType.Legal,   label: 'Legal'   },
  { value: RequestType.Payment, label: 'Payment' },
  { value: RequestType.Appeal,  label: 'Appeal'  },
];

// Helper: display-friendly label for a status integer
export function statusLabel(s: RequestStatus): string {
  return STATUS_OPTIONS.find(o => o.value === s)?.label ?? String(s);
}

// Helper: display-friendly label for a type integer
export function requestTypeLabel(t: RequestType): string {
  return REQUEST_TYPE_OPTIONS.find(o => o.value === t)?.label ?? String(t);
}
