using Requests.Domain.Entities;

namespace Requests.Application.Requests;

public interface IRequestRepository
{
    // Existing method – unchanged for backward compatibility
    Task<List<Request>> GetAllAsync(CancellationToken cancellationToken = default);

    /// <summary>
    /// Searches requests with filtering, sorting, and pagination applied at the
    /// database level. Authorization is enforced inside the query:
    ///   - admin → no restriction
    ///   - regular user → only rows where OwnerId or AssignedToUserId matches
    /// Returns the matching page AND the total count (needed for pagination UI).
    /// </summary>
    Task<(List<Request> Items, int TotalCount)> SearchAsync(
        SearchRequestsQuery query,
        int currentUserId,
        bool isAdministrator,
        CancellationToken cancellationToken = default);
}
