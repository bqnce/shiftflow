using System.Security.Claims;
using Microsoft.EntityFrameworkCore;
using ShiftFlow.Api.Data;
using ShiftFlow.Api.Models;

namespace ShiftFlow.Api.Services;

public class CompanyAccessService
{
    private readonly AppDbContext _db;

    public CompanyAccessService(AppDbContext db)
    {
        _db = db;
    }

    public static bool TryGetUserId(ClaimsPrincipal principal, out int userId)
    {
        var claim = principal.FindFirstValue(ClaimTypes.NameIdentifier);
        return int.TryParse(claim, out userId);
    }

    public Task<bool> IsSystemAdminAsync(int userId)
    {
        return _db.Users
            .AsNoTracking()
            .AnyAsync(u => u.Id == userId && u.IsActive && u.IsSystemAdmin);
    }

    public Task<CompanyMembership?> GetActiveMembershipAsync(int userId, int companyId)
    {
        return _db.CompanyMemberships
            .AsNoTracking()
            .SingleOrDefaultAsync(m =>
                m.UserId == userId &&
                m.CompanyId == companyId &&
                m.IsActive);
    }

    public async Task<bool> IsManagerAsync(int userId, int companyId)
    {
        var membership = await GetActiveMembershipAsync(userId, companyId);
        return membership is not null && membership.Role == CompanyRole.Manager;
    }
}