using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using ShiftFlow.Api.Data;
using ShiftFlow.Api.DTOs;
using ShiftFlow.Api.Models;
using ShiftFlow.Api.Services;

namespace ShiftFlow.Api.Controllers;

[ApiController]
[Route("api/companies/{companyId:int}/shifts")]
[Authorize]
public class ShiftsController : ControllerBase
{
    private readonly AppDbContext _db;
    private readonly CompanyAccessService _access;

    public ShiftsController(AppDbContext db, CompanyAccessService access)
    {
        _db = db;
        _access = access;
    }

    // Saját műszakok az adott cégben
    [HttpGet("my")]
    public async Task<ActionResult<List<ShiftDto>>> GetMyShifts(
        int companyId,
        [FromQuery] DateTimeOffset? from,
        [FromQuery] DateTimeOffset? to)
    {
        if (!CompanyAccessService.TryGetUserId(User, out var userId))
            return Unauthorized();

        var membership = await _access.GetActiveMembershipAsync(userId, companyId);
        if (membership is null)
            return Forbid();

        var query = _db.Shifts
            .AsNoTracking()
            .Include(s => s.User)
            .Where(s => s.CompanyId == companyId && s.UserId == userId);

        if (from.HasValue)
            query = query.Where(s => s.EndTime >= from.Value.ToUniversalTime());

        if (to.HasValue)
            query = query.Where(s => s.StartTime <= to.Value.ToUniversalTime());

        var shifts = await query
            .OrderBy(s => s.StartTime)
            .Select(s => ToDto(s))
            .ToListAsync();

        return Ok(shifts);
    }

    // Teljes csapatbeosztás az adott cégben (Admin)
    [HttpGet]
    public async Task<ActionResult<List<ShiftDto>>> GetAllShifts(
        int companyId,
        [FromQuery] DateTimeOffset? from,
        [FromQuery] DateTimeOffset? to)
    {
        if (!CompanyAccessService.TryGetUserId(User, out var userId))
            return Unauthorized();

        if (!await _access.IsManagerAsync(userId, companyId))
            return Forbid();

        var query = _db.Shifts
            .AsNoTracking()
            .Include(s => s.User)
            .Where(s => s.CompanyId == companyId);

        if (from.HasValue)
            query = query.Where(s => s.EndTime >= from.Value.ToUniversalTime());

        if (to.HasValue)
            query = query.Where(s => s.StartTime <= to.Value.ToUniversalTime());

        var shifts = await query
            .OrderBy(s => s.StartTime)
            .Select(s => ToDto(s))
            .ToListAsync();

        return Ok(shifts);
    }

    // Új műszak létrehozása az adott cégben (Admin)
    [HttpPost]
    public async Task<ActionResult<ShiftDto>> CreateShift(int companyId, CreateShiftRequest request)
    {
        if (!CompanyAccessService.TryGetUserId(User, out var userId))
            return Unauthorized();

        if (!await _access.IsManagerAsync(userId, companyId))
            return Forbid();

        var startUtc = request.StartTime.ToUniversalTime();
        var endUtc = request.EndTime.ToUniversalTime();

        var (isValid, error) = ShiftRules.ValidateTimeRange(startUtc, endUtc);
        if (!isValid)
            return BadRequest(new { message = error });

        User? assignedUser = null;
        if (request.UserId.HasValue)
        {
            var targetMembership = await _db.CompanyMemberships
                .Include(m => m.User)
                .SingleOrDefaultAsync(m =>
                    m.CompanyId == companyId &&
                    m.UserId == request.UserId.Value &&
                    m.IsActive &&
                    m.User.IsActive);

            if (targetMembership is null)
                return BadRequest(new { message = "A kiválasztott dolgozó nem aktív tagja ennek a cégnek." });

            assignedUser = targetMembership.User;

            var hasOverlap = await _db.Shifts.AnyAsync(s =>
                s.CompanyId == companyId &&
                s.UserId == request.UserId.Value &&
                s.StartTime < endUtc &&
                startUtc < s.EndTime);

            if (hasOverlap)
                return Conflict(new { message = "A dolgozónak már van átfedő műszakja ebben a cégben." });
        }

        var shift = new Shift
        {
            CompanyId = companyId,
            UserId = request.UserId,
            StartTime = startUtc,
            EndTime = endUtc,
            Position = request.Position.Trim(),
            Notes = string.IsNullOrWhiteSpace(request.Notes) ? null : request.Notes.Trim()
        };

        _db.Shifts.Add(shift);
        await _db.SaveChangesAsync();

        shift.User = assignedUser;
        return Created($"/api/companies/{companyId}/shifts/{shift.Id}", ToDto(shift));
    }

    // Műszak módosítása az adott cégben (Admin)
    [HttpPut("{id:int}")]
    public async Task<ActionResult<ShiftDto>> UpdateShift(int companyId, int id, UpdateShiftRequest request)
    {
        if (!CompanyAccessService.TryGetUserId(User, out var userId))
            return Unauthorized();

        if (!await _access.IsManagerAsync(userId, companyId))
            return Forbid();

        var shift = await _db.Shifts.SingleOrDefaultAsync(s => s.Id == id && s.CompanyId == companyId);
        if (shift is null)
            return NotFound(new { message = "A műszak nem található ebben a cégben." });

        var startUtc = request.StartTime.ToUniversalTime();
        var endUtc = request.EndTime.ToUniversalTime();

        var (isValid, error) = ShiftRules.ValidateTimeRange(startUtc, endUtc);
        if (!isValid)
            return BadRequest(new { message = error });

        User? assignedUser = null;
        if (request.UserId.HasValue)
        {
            var targetMembership = await _db.CompanyMemberships
                .Include(m => m.User)
                .SingleOrDefaultAsync(m =>
                    m.CompanyId == companyId &&
                    m.UserId == request.UserId.Value &&
                    m.IsActive &&
                    m.User.IsActive);

            if (targetMembership is null)
                return BadRequest(new { message = "A kiválasztott dolgozó nem aktív tagja ennek a cégnek." });

            assignedUser = targetMembership.User;

            var hasOverlap = await _db.Shifts.AnyAsync(s =>
                s.CompanyId == companyId &&
                s.UserId == request.UserId.Value &&
                s.Id != id &&
                s.StartTime < endUtc &&
                startUtc < s.EndTime);

            if (hasOverlap)
                return Conflict(new { message = "A dolgozónak már van átfedő műszakja ebben a cégben." });
        }

        shift.UserId = request.UserId;
        shift.StartTime = startUtc;
        shift.EndTime = endUtc;
        shift.Position = request.Position.Trim();
        shift.Notes = string.IsNullOrWhiteSpace(request.Notes) ? null : request.Notes.Trim();

        await _db.SaveChangesAsync();

        shift.User = assignedUser;
        return Ok(ToDto(shift));
    }

    // Műszak törlése az adott cégben (Admin)
    [HttpDelete("{id:int}")]
    public async Task<IActionResult> DeleteShift(int companyId, int id)
    {
        if (!CompanyAccessService.TryGetUserId(User, out var userId))
            return Unauthorized();

        if (!await _access.IsManagerAsync(userId, companyId))
            return Forbid();

        var shift = await _db.Shifts.SingleOrDefaultAsync(s => s.Id == id && s.CompanyId == companyId);
        if (shift is null)
            return NotFound(new { message = "A műszak nem található ebben a cégben." });

        _db.Shifts.Remove(shift);
        await _db.SaveChangesAsync();

        return NoContent();
    }

    private static ShiftDto ToDto(Shift s) => new(
        s.Id,
        s.CompanyId,
        s.UserId,
        s.User?.FullName,
        s.StartTime,
        s.EndTime,
        s.Position,
        s.Notes
    );
}