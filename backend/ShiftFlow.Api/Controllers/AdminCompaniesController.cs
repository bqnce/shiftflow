using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using ShiftFlow.Api.Data;
using ShiftFlow.Api.DTOs;
using ShiftFlow.Api.Models;
using ShiftFlow.Api.Services;

namespace ShiftFlow.Api.Controllers;

[ApiController]
[Route("api/admin/companies")]
[Authorize]
public class AdminCompaniesController : ControllerBase
{
    private readonly AppDbContext _db;
    private readonly CompanyAccessService _access;

    public AdminCompaniesController(AppDbContext db, CompanyAccessService access)
    {
        _db = db;
        _access = access;
    }

    // Összes cég listázása (műszakok és meghívókód nélkül)
    [HttpGet]
    public async Task<ActionResult<List<AdminCompanySummaryDto>>> GetAllCompanies()
    {
        if (!CompanyAccessService.TryGetUserId(User, out var userId))
            return Unauthorized();

        if (!await _access.IsSystemAdminAsync(userId))
            return Forbid();

        var companies = await _db.Companies
            .AsNoTracking()
            .Include(c => c.Memberships.Where(m => m.IsActive))
                .ThenInclude(m => m.User)
            .OrderBy(c => c.Name)
            .Select(c => new AdminCompanySummaryDto(
                c.Id,
                c.Name,
                c.CreatedAt,
                c.Memberships.Count(m => m.IsActive),
                c.Memberships
                    .Where(m => m.IsActive && m.Role == CompanyRole.Manager)
                    .OrderBy(m => m.User.FullName)
                    .Select(m => new AdminManagerSummaryDto(m.UserId, m.User.FullName, m.User.Email))
                    .ToList()))
            .ToListAsync();

        return Ok(companies);
    }

    // Új cég létrehozása (a rendszer-Admin NEM lesz automatikusan tag, így műszakot sem lát)
    [HttpPost]
    public async Task<ActionResult<AdminCompanySummaryDto>> CreateCompany(CreateCompanyRequest request)
    {
        if (!CompanyAccessService.TryGetUserId(User, out var userId))
            return Unauthorized();

        if (!await _access.IsSystemAdminAsync(userId))
            return Forbid();

        User? initialManager = null;
        if (!string.IsNullOrWhiteSpace(request.InitialManagerEmail))
        {
            var normalizedEmail = request.InitialManagerEmail.Trim().ToLowerInvariant();
            initialManager = await _db.Users
                .SingleOrDefaultAsync(u => u.Email == normalizedEmail && u.IsActive);

            if (initialManager is null)
                return NotFound(new { message = "A megadott vezetői e-mail címmel nincs regisztrált aktív felhasználó." });
        }

        string inviteCode;
        do
        {
            inviteCode = InviteCodeGenerator.Generate();
        } while (await _db.Companies.AnyAsync(c => c.InviteCode == inviteCode));

        var company = new Company
        {
            Name = request.Name.Trim(),
            InviteCode = inviteCode
        };

        _db.Companies.Add(company);

        var managers = new List<AdminManagerSummaryDto>();
        if (initialManager is not null)
        {
            _db.CompanyMemberships.Add(new CompanyMembership
            {
                UserId = initialManager.Id,
                Company = company,
                Role = CompanyRole.Manager,
                IsActive = true
            });
            managers.Add(new AdminManagerSummaryDto(
                initialManager.Id,
                initialManager.FullName,
                initialManager.Email));
        }

        await _db.SaveChangesAsync();

        return Created(
            $"/api/admin/companies/{company.Id}",
            new AdminCompanySummaryDto(
                company.Id,
                company.Name,
                company.CreatedAt,
                managers.Count,
                managers));
    }

    // Vezető kinevezése e-mail alapján (ha még nem tag, felveszi; ha dolgozó, előlépteti)
    [HttpPost("{companyId:int}/managers")]
    public async Task<ActionResult<AdminManagerSummaryDto>> AssignManager(
        int companyId,
        AddMemberByEmailRequest request)
    {
        if (!CompanyAccessService.TryGetUserId(User, out var userId))
            return Unauthorized();

        if (!await _access.IsSystemAdminAsync(userId))
            return Forbid();

        var companyExists = await _db.Companies.AnyAsync(c => c.Id == companyId);
        if (!companyExists)
            return NotFound(new { message = "A cég nem található." });

        var normalizedEmail = request.Email.Trim().ToLowerInvariant();
        var targetUser = await _db.Users
            .SingleOrDefaultAsync(u => u.Email == normalizedEmail && u.IsActive);

        if (targetUser is null)
            return NotFound(new { message = "Nincs ilyen e-mail címmel regisztrált aktív felhasználó." });

        var membership = await _db.CompanyMemberships
            .SingleOrDefaultAsync(m => m.CompanyId == companyId && m.UserId == targetUser.Id);

        if (membership is null)
        {
            _db.CompanyMemberships.Add(new CompanyMembership
            {
                CompanyId = companyId,
                UserId = targetUser.Id,
                Role = CompanyRole.Manager,
                IsActive = true
            });
        }
        else if (membership.IsActive && membership.Role == CompanyRole.Manager)
        {
            return Conflict(new { message = "Ez a felhasználó már Vezető ebben a cégben." });
        }
        else
        {
            membership.IsActive = true;
            membership.Role = CompanyRole.Manager;
        }

        await _db.SaveChangesAsync();

        return Ok(new AdminManagerSummaryDto(targetUser.Id, targetUser.FullName, targetUser.Email));
    }

    // Vezetői jog elvétele (visszaminősítés Dolgozóvá)
    [HttpDelete("{companyId:int}/managers/{targetUserId:int}")]
    public async Task<IActionResult> RevokeManager(int companyId, int targetUserId)
    {
        if (!CompanyAccessService.TryGetUserId(User, out var userId))
            return Unauthorized();

        if (!await _access.IsSystemAdminAsync(userId))
            return Forbid();

        var membership = await _db.CompanyMemberships
            .SingleOrDefaultAsync(m =>
                m.CompanyId == companyId &&
                m.UserId == targetUserId &&
                m.IsActive &&
                m.Role == CompanyRole.Manager);

        if (membership is null)
            return NotFound(new { message = "A megadott felhasználó nem Vezető ebben a cégben." });

        membership.Role = CompanyRole.Employee;
        await _db.SaveChangesAsync();

        return NoContent();
    }
}