using Microsoft.EntityFrameworkCore;
using Requests.Application.Requests;
using Requests.Domain.Entities;
using Requests.Infrastructure.Persistence;

namespace Requests.Infrastructure.Repositories;

public sealed class RequestRepository : IRequestRepository
{
    private readonly RequestsDbContext _db;

    public RequestRepository(RequestsDbContext db)
    {
        _db = db;
    }

    // Existing method – unchanged
    public Task<List<Request>> GetAllAsync(CancellationToken cancellationToken = default)
        => _db.Requests.ToListAsync(cancellationToken);

    public async Task<(List<Request> Items, int TotalCount)> SearchAsync(
        SearchRequestsQuery q,
        int currentUserId,
        bool isAdministrator,
        CancellationToken cancellationToken = default)
    {
        // Start with the full table as an IQueryable – nothing is executed yet
        IQueryable<Request> query = _db.Requests;

        // ── 1. AUTHORIZATION ────────────────────────────────────────────────
        // Applied first so every subsequent filter runs on the already-secured set.
        // This becomes a SQL WHERE clause – no data leaves the DB before this check.
        if (!isAdministrator)
        {
            query = query.Where(r =>
                r.OwnerId == currentUserId ||
                r.AssignedToUserId == currentUserId);
        }

        // ── 2. OPTIONAL FILTERS ──────────────────────────────────────────────
        // Each block only appends a WHERE if the parameter was actually supplied.

        if (!string.IsNullOrWhiteSpace(q.RequestNumber))
        {
            // Case-insensitive partial match → SQL: WHERE RequestNumber LIKE '%value%'
            query = query.Where(r => r.RequestNumber.Contains(q.RequestNumber));
        }

        if (q.Statuses.Count > 0)
        {
            // SQL: WHERE Status IN (1, 2, ...)
            query = query.Where(r => q.Statuses.Contains(r.Status));
        }

        if (q.RequestTypes.Count > 0)
        {
            // SQL: WHERE RequestType IN (1, 2, ...)
            query = query.Where(r => q.RequestTypes.Contains(r.RequestType));
        }

        if (q.CreatedFrom.HasValue)
        {
            query = query.Where(r => r.CreatedAt >= q.CreatedFrom.Value);
        }

        if (q.CreatedTo.HasValue)
        {
            // Include the entire end day by going to end-of-day
            var endOfDay = q.CreatedTo.Value.Date.AddDays(1).AddTicks(-1);
            query = query.Where(r => r.CreatedAt <= endOfDay);
        }

        // ── 3. COUNT (before pagination) ────────────────────────────────────
        // Runs a SELECT COUNT(*) with all filters applied.
        // Must happen before Skip/Take so we get the total matching count.
        var totalCount = await query.CountAsync(cancellationToken);

        // ── 4. SORTING ───────────────────────────────────────────────────────
        // switch expression maps (field, direction) → OrderBy / OrderByDescending
        var sortDir = q.SortDirection.Equals("asc", StringComparison.OrdinalIgnoreCase)
            ? "asc" : "desc";

        query = q.SortBy.ToLowerInvariant() switch
        {
            "requestnumber" when sortDir == "asc"  => query.OrderBy(r => r.RequestNumber),
            "requestnumber"                         => query.OrderByDescending(r => r.RequestNumber),
            "status"        when sortDir == "asc"  => query.OrderBy(r => r.Status),
            "status"                                => query.OrderByDescending(r => r.Status),
            "requesttype"   when sortDir == "asc"  => query.OrderBy(r => r.RequestType),
            "requesttype"                           => query.OrderByDescending(r => r.RequestType),
            _               when sortDir == "asc"  => query.OrderBy(r => r.CreatedAt),
            _                                       => query.OrderByDescending(r => r.CreatedAt),
        };

        // ── 5. PAGINATION ────────────────────────────────────────────────────
        // Skip/Take translates to SQL OFFSET / FETCH NEXT (or LIMIT/OFFSET).
        // Only this page's rows are transferred from DB to application memory.
        var items = await query
            .Skip((q.Page - 1) * q.PageSize)
            .Take(q.PageSize)
            .ToListAsync(cancellationToken);

        return (items, totalCount);
    }
}
