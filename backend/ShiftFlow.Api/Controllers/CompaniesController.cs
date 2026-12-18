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

    // Bejelentkezett felhasználó cégei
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
                m.Role == CompanyRole.Admin ? m.Company.InviteCode : null))
            .ToListAsync();

        return Ok(companies);
    }

    // Új cég létrehozása -> a létrehozó automatikusan Admin lesz benne
    [HttpPost]
    public async Task<ActionResult<UserCompanyDto>> CreateCompany(CreateCompanyRequest request)
    {
        if (!CompanyAccessService.TryGetUserId(User, out var userId))
            return Unauthorized();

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

        var membership = new CompanyMembership
        {
            UserId = userId,
            Company = company,
            Role = CompanyRole.Admin,
            IsActive = true
        };

        _db.Companies.Add(company);
        _db.CompanyMemberships.Add(membership);
        await _db.SaveChangesAsync();

        return Created(
            $"/api/companies/{company.Id}",
            new UserCompanyDto(company.Id, company.Name, CompanyRole.Admin.ToString(), company.InviteCode));
    }

    // Csatlakozás meglévő céghez meghívókóddal -> Employee szerepkörrel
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

        var membership = new CompanyMembership
        {
            UserId = userId,
            CompanyId = company.Id,
            Role = CompanyRole.Employee,
            IsActive = true
        };

        _db.CompanyMemberships.Add(membership);
        await _db.SaveChangesAsync();

        return Ok(new UserCompanyDto(company.Id, company.Name, CompanyRole.Employee.ToString(), null));
    }

    // Adott cég dolgozóinak listázása (csak az adott cég Adminja)
    [HttpGet("{companyId:int}/members")]
    public async Task<ActionResult<List<CompanyMemberDto>>> GetMembers(int companyId)
    {
        if (!CompanyAccessService.TryGetUserId(User, out var userId))
            return Unauthorized();

        if (!await _access.IsAdminAsync(userId, companyId))
            return Forbid();

        var members = await _db.CompanyMemberships
            .AsNoTracking()
            .Include(m => m.User)
            .Where(m => m.CompanyId == companyId && m.User.IsActive)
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

    // Tag szerepkörének módosítása (Admin <-> Employee), az utolsó Admin nem fokozható le
    [HttpPatch("{companyId:int}/members/{memberUserId:int}/role")]
    public async Task<ActionResult<CompanyMemberDto>> UpdateMemberRole(
        int companyId,
        int memberUserId,
        UpdateMemberRoleRequest request)
    {
        if (!CompanyAccessService.TryGetUserId(User, out var userId))
            return Unauthorized();

        if (!await _access.IsAdminAsync(userId, companyId))
            return Forbid();

        if (!Enum.TryParse<CompanyRole>(request.Role, ignoreCase: true, out var newRole))
            return BadRequest(new { message = "Érvénytelen szerepkör. Engedélyezett: Employee, Admin." });

        var membership = await _db.CompanyMemberships
            .Include(m => m.User)
            .SingleOrDefaultAsync(m => m.CompanyId == companyId && m.UserId == memberUserId);

        if (membership is null)
            return NotFound(new { message = "A felhasználó nem tagja ennek a cégnek." });

        if (membership.Role == CompanyRole.Admin && newRole == CompanyRole.Employee)
        {
            var activeAdminCount = await _db.CompanyMemberships.CountAsync(m =>
                m.CompanyId == companyId &&
                m.IsActive &&
                m.Role == CompanyRole.Admin);

            if (activeAdminCount <= 1)
                return BadRequest(new { message = "A cégben legalább egy aktív Adminnak maradnia kell." });
        }

        membership.Role = newRole;
        await _db.SaveChangesAsync();

        return Ok(new CompanyMemberDto(
            membership.UserId,
            membership.User.FullName,
            membership.User.Email,
            membership.Role.ToString(),
            membership.IsActive,
            membership.JoinedAt));
    }
}