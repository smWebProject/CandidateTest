using Microsoft.AspNetCore.Mvc;
using Requests.Application.Requests;
using Requests.Domain.Entities;

namespace Requests.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class RequestsController : ControllerBase
{
    private readonly IRequestService _service;

    public RequestsController(IRequestService service)
    {
        _service = service;
    }

    // ── Existing endpoint – unchanged ────────────────────────────────────────
    // X-User-Id: integer
    // X-Is-Admin: true|false
    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<RequestDto>>> Get(
        CancellationToken cancellationToken)
    {
        var userId  = ParseUserId(Request.Headers["X-User-Id"].FirstOrDefault());
        var isAdmin = ParseIsAdmin(Request.Headers["X-Is-Admin"].FirstOrDefault());

        var result = await _service.GetRequestsAsync(userId, isAdmin, cancellationToken);
        return Ok(result);
    }

    // ── New search endpoint ───────────────────────────────────────────────────
    // GET /api/requests/search?requestNumber=REQ&status=1&status=2&page=1&pageSize=20...
    [HttpGet("search")]
    public async Task<IActionResult> Search(
        [FromQuery] string?   requestNumber  = null,
        [FromQuery] int[]?    status         = null,
        [FromQuery] int[]?    requestType    = null,
        [FromQuery] string?   createdFrom    = null,
        [FromQuery] string?   createdTo      = null,
        [FromQuery] string    sortBy         = SearchRequestsQuery.DefaultSortBy,
        [FromQuery] string    sortDirection  = SearchRequestsQuery.DefaultSortDirection,
        [FromQuery] int       page           = SearchRequestsQuery.DefaultPage,
        [FromQuery] int       pageSize       = SearchRequestsQuery.DefaultPageSize,
        CancellationToken cancellationToken  = default)
    {
        // ── Validation ───────────────────────────────────────────────────────
        var errors = new Dictionary<string, List<string>>();

        // sortBy
        if (!SearchRequestsQuery.ValidSortFields.Contains(sortBy))
        {
            errors.AddError("sortBy",
                $"Invalid sort field '{sortBy}'. Valid fields: {string.Join(", ", SearchRequestsQuery.ValidSortFields)}");
        }

        // sortDirection
        if (!sortDirection.Equals("asc", StringComparison.OrdinalIgnoreCase) &&
            !sortDirection.Equals("desc", StringComparison.OrdinalIgnoreCase))
        {
            errors.AddError("sortDirection", "Must be 'asc' or 'desc'.");
        }

        // page
        if (page < 1)
            errors.AddError("page", "page must be greater than or equal to 1.");

        // pageSize
        if (pageSize < 1 || pageSize > SearchRequestsQuery.MaxPageSize)
            errors.AddError("pageSize",
                $"pageSize must be between 1 and {SearchRequestsQuery.MaxPageSize}.");

        // createdFrom – parse optional ISO-8601 date string
        DateTime? parsedFrom = null;
        if (!string.IsNullOrWhiteSpace(createdFrom))
        {
            if (!DateTime.TryParse(createdFrom, null,
                    System.Globalization.DateTimeStyles.RoundtripKind, out var dt))
                errors.AddError("createdFrom", $"'{createdFrom}' is not a valid date (ISO 8601 expected).");
            else
                parsedFrom = dt.ToUniversalTime();
        }

        // createdTo – parse optional ISO-8601 date string
        DateTime? parsedTo = null;
        if (!string.IsNullOrWhiteSpace(createdTo))
        {
            if (!DateTime.TryParse(createdTo, null,
                    System.Globalization.DateTimeStyles.RoundtripKind, out var dt))
                errors.AddError("createdTo", $"'{createdTo}' is not a valid date (ISO 8601 expected).");
            else
                parsedTo = dt.ToUniversalTime();
        }

        // date range sanity check
        if (parsedFrom.HasValue && parsedTo.HasValue && parsedFrom > parsedTo)
            errors.AddError("createdFrom", "createdFrom must not be later than createdTo.");

        // Return all validation errors at once (better DX than failing one at a time)
        if (errors.Count > 0)
            return BadRequest(new { errors });

        // ── Map int arrays → enum lists ──────────────────────────────────────
        // The query accepts enum values as integers (e.g. status=1&status=2).
        // Unknown integer values are silently ignored – they simply match nothing.
        var statuses     = (status      ?? Array.Empty<int>())
                            .Select(v => (RequestStatus)v).ToList();
        var requestTypes = (requestType ?? Array.Empty<int>())
                            .Select(v => (RequestType)v).ToList();

        // ── Build query object ───────────────────────────────────────────────
        var query = new SearchRequestsQuery(
            RequestNumber:  requestNumber,
            Statuses:       statuses,
            RequestTypes:   requestTypes,
            CreatedFrom:    parsedFrom,
            CreatedTo:      parsedTo,
            SortBy:         sortBy,
            SortDirection:  sortDirection,
            Page:           page,
            PageSize:       pageSize);

        // ── Read identity from headers (same pattern as existing endpoint) ───
        var userId  = ParseUserId(Request.Headers["X-User-Id"].FirstOrDefault());
        var isAdmin = ParseIsAdmin(Request.Headers["X-Is-Admin"].FirstOrDefault());

        var result = await _service.SearchRequestsAsync(query, userId, isAdmin, cancellationToken);
        return Ok(result);
    }

    // ── Helpers ──────────────────────────────────────────────────────────────

    private static int ParseUserId(string? value)
        => int.TryParse(value, out var id) ? id : 1;

    private static bool ParseIsAdmin(string? value)
        => string.Equals(value, "true", StringComparison.OrdinalIgnoreCase);
}

// ── Extension to accumulate validation errors cleanly ────────────────────────
internal static class ValidationExtensions
{
    public static void AddError(
        this Dictionary<string, List<string>> dict, string field, string message)
    {
        if (!dict.TryGetValue(field, out var list))
            dict[field] = list = new List<string>();
        list.Add(message);
    }
}
