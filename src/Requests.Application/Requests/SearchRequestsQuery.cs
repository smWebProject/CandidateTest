using Requests.Domain.Entities;

namespace Requests.Application.Requests;

/// <summary>
/// Encapsulates all filter, sort, and pagination parameters for the search endpoint.
/// Using a record keeps the service/repository signatures stable when new filters are added.
/// </summary>
public sealed record SearchRequestsQuery(
    string? RequestNumber,
    IReadOnlyList<RequestStatus> Statuses,
    IReadOnlyList<RequestType> RequestTypes,
    DateTime? CreatedFrom,
    DateTime? CreatedTo,
    string SortBy,
    string SortDirection,
    int Page,
    int PageSize
)
{
    // Valid field names accepted by sortBy
    public static readonly IReadOnlySet<string> ValidSortFields =
        new HashSet<string>(StringComparer.OrdinalIgnoreCase)
        {
            "requestNumber", "status", "requestType", "createdAt"
        };

    // Defaults – used by the controller when params are omitted
    public const string DefaultSortBy        = "createdAt";
    public const string DefaultSortDirection = "desc";
    public const int    DefaultPage          = 1;
    public const int    DefaultPageSize      = 20;
    public const int    MaxPageSize          = 100;
}
