using Requests.Application.Common;

namespace Requests.Application.Requests;

public sealed class RequestService : IRequestService
{
    private readonly IRequestRepository _repository;

    public RequestService(IRequestRepository repository)
    {
        _repository = repository;
    }

    // ── Existing method (kept as-is for backward compatibility) ──────────────
    // Note: this still filters in-memory. The new SearchRequestsAsync is the
    // performant path for the search endpoint.
    public async Task<IReadOnlyList<RequestDto>> GetRequestsAsync(
        int currentUserId,
        bool isAdministrator,
        CancellationToken cancellationToken = default)
    {
        var requests = await _repository.GetAllAsync(cancellationToken);

        if (!isAdministrator)
        {
            requests = requests
                .Where(x => x.OwnerId == currentUserId || x.AssignedToUserId == currentUserId)
                .ToList();
        }

        return requests.Select(ToDto).ToList();
    }

    // ── New: search with DB-level filtering, sorting, and pagination ─────────
    public async Task<PagedResult<RequestDto>> SearchRequestsAsync(
        SearchRequestsQuery query,
        int currentUserId,
        bool isAdministrator,
        CancellationToken cancellationToken = default)
    {
        // Delegate all filtering/sorting/pagination to the repository (IQueryable layer).
        // The service's only job here is to map domain entities → DTOs and wrap in PagedResult.
        var (items, totalCount) = await _repository.SearchAsync(
            query, currentUserId, isAdministrator, cancellationToken);

        return new PagedResult<RequestDto>(
            Items:      items.Select(ToDto).ToList(),
            TotalCount: totalCount,
            Page:       query.Page,
            PageSize:   query.PageSize);
    }

    // ── Shared mapping ───────────────────────────────────────────────────────
    // Extracted to avoid duplication between the two methods above.
    private static RequestDto ToDto(Domain.Entities.Request r) => new(
        r.Id,
        r.RequestNumber,
        r.CustomerId,
        r.OwnerId,
        r.AssignedToUserId,
        r.Status,
        r.RequestType,
        r.CreatedAt);
}
