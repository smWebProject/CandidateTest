# Tasks – Requests Search & Filter Feature

## Phase 1 – Backend

- [ ] **TASK-1** Add `SearchRequestsQuery` record to `Requests.Application/Requests/`
- [ ] **TASK-2** Add `PagedResult<T>` generic record to `Requests.Application/Common/`
- [ ] **TASK-3** Extend `IRequestRepository` with `SearchAsync` method
- [ ] **TASK-4** Implement `SearchAsync` in `RequestRepository` using `IQueryable` composition
- [ ] **TASK-5** Extend `IRequestService` with `SearchRequestsAsync` method
- [ ] **TASK-6** Implement `SearchRequestsAsync` in `RequestService`
- [ ] **TASK-7** Add `Search` action to `RequestsController` with validation
- [ ] **TASK-8** Configure CORS in `Program.cs`
- [ ] **TASK-9** Verify backend builds and Swagger shows the new endpoint

## Phase 2 – Frontend

- [ ] **TASK-10** Scaffold Angular project with Angular Material
- [ ] **TASK-11** Create TypeScript models (`RequestDto`, `PagedResult`, `SearchParams`)
- [ ] **TASK-12** Create `RequestsService` (HttpClient wrapper)
- [ ] **TASK-13** Build `SearchFormComponent`
- [ ] **TASK-14** Build `ResultsTableComponent` with sorting
- [ ] **TASK-15** Build `RequestsPageComponent` (parent, URL state, pagination)
- [ ] **TASK-16** Wire routing and bootstrap the app

## Phase 3 – Docs

- [ ] **TASK-17** Write `README.md`
- [ ] **TASK-18** Write `AI-usage.md`
- [ ] **TASK-19** Add architecture diagram sketch (Part B)
- [ ] **TASK-20** Add cloud diagram sketch (Part C)
