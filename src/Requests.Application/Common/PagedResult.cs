namespace Requests.Application.Common;

/// <summary>
/// Generic pagination wrapper returned by any paginated endpoint.
/// TotalPages is computed from TotalCount / PageSize so the client
/// doesn't need to calculate it.
/// </summary>
public sealed record PagedResult<T>(
    IReadOnlyList<T> Items,
    int TotalCount,
    int Page,
    int PageSize)
{
    public int TotalPages => PageSize > 0
        ? (int)Math.Ceiling((double)TotalCount / PageSize)
        : 0;
}
