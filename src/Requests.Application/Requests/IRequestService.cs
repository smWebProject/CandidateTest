using Requests.Application.Common;

namespace Requests.Application.Requests;

public interface IRequestService
{
    // Existing method – unchanged
    Task<IReadOnlyList<RequestDto>> GetRequestsAsync(
        int currentUserId,
        bool isAdministrator,
        CancellationToken cancellationToken = default);

    // New: paginated search with all filters
    Task<PagedResult<RequestDto>> SearchRequestsAsync(
        SearchRequestsQuery query,
        int currentUserId,
        bool isAdministrator,
        CancellationToken cancellationToken = default);
}
