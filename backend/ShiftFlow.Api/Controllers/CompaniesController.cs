using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using ShiftFlow.Api.Data;
using ShiftFlow.Api.DTOs;
using ShiftFlow.Api.Models;
using ShiftFlow.Api.Services;

namespace ShiftFlow.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class CompaniesController : ControllerBase
{
    private readonly AppDbContext _db;
    private readonly CompanyAccessService _access;

    public CompaniesController(AppDbContext db, CompanyAccessService access)
    {
        _db = db;
        _access = access;
    }

    // Bejelentkezett felhasználó saját cégei (meghívókód kizárólag Vezetőnek látszik)
    [HttpGet]
    public async Task<ActionResult<List<UserCompanyDto>>> GetMyCompanies()
    {
        if (!CompanyAccessService.TryGetUserId(User, out var userId))
            return Unauthorized();

        var companies = await _db.CompanyMemberships
            .AsNoTracking()
            .Include(m => m.Company)
            .Where(m => m.UserId == userId && m.IsActive)
            .OrderBy(m => m.Company.Name)
            .Select(m => new UserCompanyDto(
                m.CompanyId,
                m.Company.Name,
                m.Role.ToString(),
                m.Role == CompanyRole.Manager ? m.Company.InviteCode : null))
            .ToListAsync();

        return Ok(companies);
    }

    // Dolgozó csatlakozása meghívókóddal
    [HttpPost("join")]
    public async Task<ActionResult<UserCompanyDto>> JoinCompany(JoinCompanyRequest request)
    {
        if (!CompanyAccessService.TryGetUserId(User, out var userId))
            return Unauthorized();

        var normalizedCode = request.InviteCode.Trim().ToUpperInvariant();
        var company = await _db.Companies.SingleOrDefaultAsync(c => c.InviteCode == normalizedCode);
        if (company is null)
            return NotFound(new { message = "Érvénytelen meghívókód." });

        var existing = await _db.CompanyMemberships
            .SingleOrDefaultAsync(m => m.UserId == userId && m.CompanyId == company.Id);

        if (existing is not null)
        {
            return existing.IsActive
                ? Conflict(new { message = "Már tagja vagy ennek a cégnek." })
                : StatusCode(StatusCodes.Status403Forbidden, new { message = "A tagságod ebben a cégben inaktiválva lett." });
        }

        _db.CompanyMemberships.Add(new CompanyMembership
        {
            UserId = userId,
            CompanyId = company.Id,
            Role = CompanyRole.Employee,
            IsActive = true
        });
        await _db.SaveChangesAsync();

        return Ok(new UserCompanyDto(company.Id, company.Name, CompanyRole.Employee.ToString(), null));
    }

    // Adott cég dolgozóinak listázása (csak az adott cég Vezetője)
    [HttpGet("{companyId:int}/members")]
    public async Task<ActionResult<List<CompanyMemberDto>>> GetMembers(int companyId)
    {
        if (!CompanyAccessService.TryGetUserId(User, out var userId))
            return Unauthorized();

        if (!await _access.IsManagerAsync(userId, companyId))
            return Forbid();

        var members = await _db.CompanyMemberships
            .AsNoTracking()
            .Include(m => m.User)
            .Where(m => m.CompanyId == companyId && m.IsActive && m.User.IsActive)
            .OrderBy(m => m.User.FullName)
            .Select(m => new CompanyMemberDto(
                m.UserId,
                m.User.FullName,
                m.User.Email,
                m.Role.ToString(),
                m.IsActive,
                m.JoinedAt))
            .ToListAsync();

        return Ok(members);
    }

    // Dolgozó hozzáadása a céghez e-mail alapján (csak az adott cég Vezetője, mindig Employee ranggal)
    [HttpPost("{companyId:int}/members")]
    public async Task<ActionResult<CompanyMemberDto>> AddMemberByEmail(
        int companyId,
        AddMemberByEmailRequest request)
    {
        if (!CompanyAccessService.TryGetUserId(User, out var userId))
            return Unauthorized();

        if (!await _access.IsManagerAsync(userId, companyId))
            return Forbid();

        var normalizedEmail = request.Email.Trim().ToLowerInvariant();
        var targetUser = await _db.Users
            .SingleOrDefaultAsync(u => u.Email == normalizedEmail && u.IsActive);

        if (targetUser is null)
            return NotFound(new { message = "Nincs ilyen e-mail címmel regisztrált felhasználó. Előbb regisztrálnia kell." });

        var existing = await _db.CompanyMemberships
            .SingleOrDefaultAsync(m => m.CompanyId == companyId && m.UserId == targetUser.Id);

        if (existing is not null)
        {
            if (existing.IsActive)
                return Conflict(new { message = "Ez a felhasználó már tagja a cégnek." });

            existing.IsActive = true;
            existing.Role = CompanyRole.Employee;
            await _db.SaveChangesAsync();

            return Ok(new CompanyMemberDto(
                targetUser.Id,
                targetUser.FullName,
                targetUser.Email,
                existing.Role.ToString(),
                existing.IsActive,
                existing.JoinedAt));
        }

        var membership = new CompanyMembership
        {
            CompanyId = companyId,
            UserId = targetUser.Id,
            Role = CompanyRole.Employee,
            IsActive = true
        };

        _db.CompanyMemberships.Add(membership);
        await _db.SaveChangesAsync();

        return Created(
            $"/api/companies/{companyId}/members",
            new CompanyMemberDto(
                targetUser.Id,
                targetUser.FullName,
                targetUser.Email,
                membership.Role.ToString(),
                membership.IsActive,
                membership.JoinedAt));
    }
}