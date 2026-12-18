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
public class AuthController : ControllerBase
{
    private readonly AppDbContext _db;
    private readonly JwtService _jwt;

    public AuthController(AppDbContext db, JwtService jwt)
    {
        _db = db;
        _jwt = jwt;
    }

    [HttpPost("register")]
    public async Task<ActionResult<AuthResponse>> Register(RegisterRequest request)
    {
        var normalizedEmail = request.Email.Trim().ToLowerInvariant();

        var exists = await _db.Users.AnyAsync(u => u.Email == normalizedEmail);
        if (exists)
            return Conflict(new { message = "Ezzel az e-mail címmel már regisztráltak." });

        var user = new User
        {
            FullName = request.FullName.Trim(),
            Email = normalizedEmail,
            PasswordHash = BCrypt.Net.BCrypt.HashPassword(request.Password),
            IsActive = true
        };

        _db.Users.Add(user);
        await _db.SaveChangesAsync();

        var token = _jwt.GenerateToken(user);
        return Created(string.Empty, new AuthResponse(token, ToDto(user)));
    }

    [HttpPost("login")]
    public async Task<ActionResult<AuthResponse>> Login(LoginRequest request)
    {
        var normalizedEmail = request.Email.Trim().ToLowerInvariant();

        var user = await _db.Users
            .Include(u => u.Memberships.Where(m => m.IsActive))
                .ThenInclude(m => m.Company)
            .SingleOrDefaultAsync(u => u.Email == normalizedEmail);

        if (user is null || !BCrypt.Net.BCrypt.Verify(request.Password, user.PasswordHash))
            return Unauthorized(new { message = "Hibás e-mail cím vagy jelszó." });

        if (!user.IsActive)
            return Unauthorized(new { message = "A fiók inaktív." });

        var token = _jwt.GenerateToken(user);
        return Ok(new AuthResponse(token, ToDto(user)));
    }

    [Authorize]
    [HttpGet("me")]
    public async Task<ActionResult<UserDto>> Me()
    {
        if (!CompanyAccessService.TryGetUserId(User, out var userId))
            return Unauthorized();

        var user = await _db.Users
            .AsNoTracking()
            .Include(u => u.Memberships.Where(m => m.IsActive))
                .ThenInclude(m => m.Company)
            .SingleOrDefaultAsync(u => u.Id == userId);

        if (user is null || !user.IsActive)
            return Unauthorized();

        return Ok(ToDto(user));
    }

    private static UserDto ToDto(User u) => new(
        u.Id,
        u.FullName,
        u.Email,
        u.IsSystemAdmin,
        u.Memberships
            .OrderBy(m => m.Company.Name)
            .Select(m => new UserCompanyDto(
                m.CompanyId,
                m.Company.Name,
                m.Role.ToString(),
                m.Role == CompanyRole.Manager ? m.Company.InviteCode : null))
            .ToList()
    );
}