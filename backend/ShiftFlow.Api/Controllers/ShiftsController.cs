using System.Security.Claims;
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
public class ShiftsController : ControllerBase
{
    private readonly AppDbContext _db;

    public ShiftsController(AppDbContext db)
    {
        _db = db;
    }

    // Bejelentkezett dolgozó saját műszakjai
    [HttpGet("my")]
    public async Task<ActionResult<List<ShiftDto>>> GetMyShifts(
        [FromQuery] DateTimeOffset? from,
        [FromQuery] DateTimeOffset? to)
    {
        var idClaim = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (!int.TryParse(idClaim, out var userId))
            return Unauthorized();

        var query = _db.Shifts
            .AsNoTracking()
            .Include(s => s.User)
            .Where(s => s.UserId == userId);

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

    // Teljes beosztás (Admin)
    [HttpGet]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult<List<ShiftDto>>> GetAllShifts(
        [FromQuery] DateTimeOffset? from,
        [FromQuery] DateTimeOffset? to)
    {
        var query = _db.Shifts
            .AsNoTracking()
            .Include(s => s.User)
            .AsQueryable();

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

    // Új műszak létrehozása (Admin)
    [HttpPost]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult<ShiftDto>> CreateShift(CreateShiftRequest request)
    {
        var startUtc = request.StartTime.ToUniversalTime();
        var endUtc = request.EndTime.ToUniversalTime();

        var (isValid, error) = ShiftRules.ValidateTimeRange(startUtc, endUtc);
        if (!isValid)
            return BadRequest(new { message = error });

        User? assignedUser = null;
        if (request.UserId.HasValue)
        {
            assignedUser = await _db.Users.SingleOrDefaultAsync(u => u.Id == request.UserId.Value);
            if (assignedUser is null || !assignedUser.IsActive)
                return BadRequest(new { message = "A kiválasztott dolgozó nem található vagy inaktív." });

            var hasOverlap = await _db.Shifts.AnyAsync(s =>
                s.UserId == request.UserId.Value &&
                s.StartTime < endUtc &&
                startUtc < s.EndTime);

            if (hasOverlap)
                return Conflict(new { message = "A dolgozónak már van átfedő műszakja ebben az idősávban." });
        }

        var shift = new Shift
        {
            UserId = request.UserId,
            StartTime = startUtc,
            EndTime = endUtc,
            Position = request.Position.Trim(),
            Notes = string.IsNullOrWhiteSpace(request.Notes) ? null : request.Notes.Trim()
        };

        _db.Shifts.Add(shift);
        await _db.SaveChangesAsync();

        shift.User = assignedUser;
        return Created($"/api/shifts/{shift.Id}", ToDto(shift));
    }

    // Műszak szerkesztése / átosztása (Admin)
    [HttpPut("{id:int}")]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult<ShiftDto>> UpdateShift(int id, UpdateShiftRequest request)
    {
        var shift = await _db.Shifts.SingleOrDefaultAsync(s => s.Id == id);
        if (shift is null)
            return NotFound(new { message = "A műszak nem található." });

        var startUtc = request.StartTime.ToUniversalTime();
        var endUtc = request.EndTime.ToUniversalTime();

        var (isValid, error) = ShiftRules.ValidateTimeRange(startUtc, endUtc);
        if (!isValid)
            return BadRequest(new { message = error });

        User? assignedUser = null;
        if (request.UserId.HasValue)
        {
            assignedUser = await _db.Users.SingleOrDefaultAsync(u => u.Id == request.UserId.Value);
            if (assignedUser is null || !assignedUser.IsActive)
                return BadRequest(new { message = "A kiválasztott dolgozó nem található vagy inaktív." });

            var hasOverlap = await _db.Shifts.AnyAsync(s =>
                s.UserId == request.UserId.Value &&
                s.Id != id &&
                s.StartTime < endUtc &&
                startUtc < s.EndTime);

            if (hasOverlap)
                return Conflict(new { message = "A dolgozónak már van átfedő műszakja ebben az idősávban." });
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

    // Műszak törlése (Admin)
    [HttpDelete("{id:int}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> DeleteShift(int id)
    {
        var shift = await _db.Shifts.SingleOrDefaultAsync(s => s.Id == id);
        if (shift is null)
            return NotFound(new { message = "A műszak nem található." });

        _db.Shifts.Remove(shift);
        await _db.SaveChangesAsync();

        return NoContent();
    }

    private static ShiftDto ToDto(Shift s) => new(
        s.Id,
        s.UserId,
        s.User?.FullName,
        s.StartTime,
        s.EndTime,
        s.Position,
        s.Notes
    );
}