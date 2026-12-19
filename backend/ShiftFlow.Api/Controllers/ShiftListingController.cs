using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using ShiftFlow.Api.Data;
using ShiftFlow.Api.DTOs;
using ShiftFlow.Api.Models;
using ShiftFlow.Api.Services;

namespace ShiftFlow.Api.Controllers;

[ApiController]
[Route("api/companies/{companyId:int}/listings")]
[Authorize]
public class ShiftListingsController : ControllerBase
{
    private readonly AppDbContext _db;
    private readonly CompanyAccessService _access;

    public ShiftListingsController(AppDbContext db, CompanyAccessService access)
    {
        _db = db;
        _access = access;
    }

    // 1. Műszakbörze: csak a még határidőn belüli, nyitott műszakok
    [HttpGet("market")]
    public async Task<ActionResult<List<ShiftListingDto>>> GetMarketListings(int companyId)
    {
        if (!CompanyAccessService.TryGetUserId(User, out var userId))
            return Unauthorized();

        if (await _access.GetActiveMembershipAsync(userId, companyId) is null)
            return Forbid();

        var now = DateTimeOffset.UtcNow;

        var listings = await BaseQuery(companyId)
            .Where(l => l.Status == ShiftListingStatus.Open && l.OfferStartTime > now)
            .OrderBy(l => l.OfferStartTime)
            .ToListAsync();

        var activeListings = listings
            .Where(l => !ShiftListingRules.IsDeadlinePassed(l.OfferStartTime, now))
            .Select(l => ToDto(l, now))
            .ToList();

        return Ok(activeListings);
    }

    // 2. Saját eladásaim és általam elvitt műszakok
    [HttpGet("my")]
    public async Task<ActionResult<List<ShiftListingDto>>> GetMyListings(int companyId)
    {
        if (!CompanyAccessService.TryGetUserId(User, out var userId))
            return Unauthorized();

        if (await _access.GetActiveMembershipAsync(userId, companyId) is null)
            return Forbid();

        var now = DateTimeOffset.UtcNow;

        var listings = await BaseQuery(companyId)
            .Where(l => l.SellerUserId == userId || l.BuyerUserId == userId)
            .OrderByDescending(l => l.CreatedAt)
            .ToListAsync();

        return Ok(listings.Select(l => ToDto(l, now)).ToList());
    }

    // 3. Vezetői jóváhagyási lista
    [HttpGet("approvals")]
    public async Task<ActionResult<List<ShiftListingDto>>> GetApprovals(int companyId)
    {
        if (!CompanyAccessService.TryGetUserId(User, out var userId))
            return Unauthorized();

        if (!await _access.IsManagerAsync(userId, companyId))
            return Forbid();

        var now = DateTimeOffset.UtcNow;

        var listings = await BaseQuery(companyId)
            .Where(l =>
                l.Status == ShiftListingStatus.PendingApproval ||
                l.Status == ShiftListingStatus.Approved ||
                l.Status == ShiftListingStatus.Rejected)
            .OrderBy(l => l.Status == ShiftListingStatus.PendingApproval ? 0 : 1)
            .ThenByDescending(l => l.ClaimedAt ?? l.CreatedAt)
            .ToListAsync();

        return Ok(listings.Select(l => ToDto(l, now)).ToList());
    }

    // 4. Saját műszak feladása eladásra (előző munkanap 14:00-ig)
    [HttpPost]
    public async Task<ActionResult<ShiftListingDto>> CreateListing(
        int companyId,
        CreateShiftListingRequest request)
    {
        if (!CompanyAccessService.TryGetUserId(User, out var userId))
            return Unauthorized();

        if (await _access.GetActiveMembershipAsync(userId, companyId) is null)
            return Forbid();

        var shift = await _db.Shifts
            .Include(s => s.User)
            .SingleOrDefaultAsync(s => s.Id == request.ShiftId && s.CompanyId == companyId);

        if (shift is null)
            return NotFound(new { message = "A műszak nem található ebben a cégben." });

        if (shift.UserId != userId)
            return Forbid();

        var alreadyListed = await _db.ShiftListings.AnyAsync(l =>
            l.ShiftId == shift.Id &&
            (l.Status == ShiftListingStatus.Open || l.Status == ShiftListingStatus.PendingApproval));

        if (alreadyListed)
            return Conflict(new { message = "Erre a műszakra már van aktív eladási hirdetésed." });

        var now = DateTimeOffset.UtcNow;
        var offerStart = (request.OfferStartTime ?? shift.StartTime).ToUniversalTime();
        var offerEnd = (request.OfferEndTime ?? shift.EndTime).ToUniversalTime();

        var (isValid, error) = ShiftListingRules.ValidateOfferRange(
            shift.StartTime.ToUniversalTime(),
            shift.EndTime.ToUniversalTime(),
            offerStart,
            offerEnd,
            now);

        if (!isValid)
            return BadRequest(new { message = error });

        var listing = new ShiftListing
        {
            CompanyId = companyId,
            ShiftId = shift.Id,
            SellerUserId = userId,
            OfferStartTime = offerStart,
            OfferEndTime = offerEnd,
            Status = ShiftListingStatus.Open,
            SellerNote = string.IsNullOrWhiteSpace(request.SellerNote) ? null : request.SellerNote.Trim()
        };

        _db.ShiftListings.Add(listing);
        await _db.SaveChangesAsync();

        var created = await BaseQuery(companyId).SingleAsync(l => l.Id == listing.Id);
        return Created($"/api/companies/{companyId}/listings/{listing.Id}", ToDto(created, now));
    }

    // 5. Eladó visszavonja a még nyitott hirdetését
    [HttpPost("{listingId:int}/cancel")]
    public async Task<ActionResult<ShiftListingDto>> CancelListing(int companyId, int listingId)
    {
        if (!CompanyAccessService.TryGetUserId(User, out var userId))
            return Unauthorized();

        if (await _access.GetActiveMembershipAsync(userId, companyId) is null)
            return Forbid();

        var listing = await _db.ShiftListings
            .SingleOrDefaultAsync(l => l.Id == listingId && l.CompanyId == companyId);

        if (listing is null)
            return NotFound(new { message = "A hirdetés nem található." });

        if (listing.SellerUserId != userId)
            return Forbid();

        if (listing.Status != ShiftListingStatus.Open)
            return Conflict(new { message = "Csak még el nem vitt (nyitott) hirdetés vonható vissza." });

        listing.Status = ShiftListingStatus.Cancelled;
        await _db.SaveChangesAsync();

        var now = DateTimeOffset.UtcNow;
        var updated = await BaseQuery(companyId).SingleAsync(l => l.Id == listingId);
        return Ok(ToDto(updated, now));
    }

    // 6. Másik dolgozó elviszi a műszakot (csak a határidőig)
    [HttpPost("{listingId:int}/claim")]
    public async Task<ActionResult<ShiftListingDto>> ClaimListing(int companyId, int listingId)
    {
        if (!CompanyAccessService.TryGetUserId(User, out var userId))
            return Unauthorized();

        if (await _access.GetActiveMembershipAsync(userId, companyId) is null)
            return Forbid();

        var listing = await _db.ShiftListings
            .Include(l => l.Shift)
            .SingleOrDefaultAsync(l => l.Id == listingId && l.CompanyId == companyId);

        if (listing is null)
            return NotFound(new { message = "A hirdetés nem található." });

        if (listing.Status != ShiftListingStatus.Open)
            return Conflict(new { message = "Ezt a műszakot már elvitték vagy visszavonták." });

        if (listing.SellerUserId == userId)
            return BadRequest(new { message = "A saját meghirdetett műszakodat nem viheted el." });

        var now = DateTimeOffset.UtcNow;
        if (listing.OfferStartTime <= now)
            return BadRequest(new { message = "Ez a műszakrész már elkezdődött, nem vihető el." });

        var deadlineUtc = ShiftListingRules.GetSubmissionDeadlineUtc(listing.OfferStartTime);
        if (now > deadlineUtc)
        {
            return BadRequest(new
            {
                message = $"A műszak átvételi határideje lejárt ({ShiftListingRules.FormatDeadlineLocal(deadlineUtc)})."
            });
        }

        var hasOverlap = await _db.Shifts.AnyAsync(s =>
            s.CompanyId == companyId &&
            s.UserId == userId &&
            s.StartTime < listing.OfferEndTime &&
            listing.OfferStartTime < s.EndTime);

        if (hasOverlap)
            return Conflict(new { message = "Ebben az idősávban már van saját műszakod ebben a cégben." });

        listing.BuyerUserId = userId;
        listing.Status = ShiftListingStatus.PendingApproval;
        listing.ClaimedAt = now;

        await _db.SaveChangesAsync();

        var updated = await BaseQuery(companyId).SingleAsync(l => l.Id == listingId);
        return Ok(ToDto(updated, now));
    }

    // 7. Vezető jóváhagyja (szigorúan előző munkanap 14:00-ig)
    [HttpPost("{listingId:int}/approve")]
    public async Task<ActionResult<ShiftListingDto>> ApproveListing(
        int companyId,
        int listingId,
        [FromBody] ReviewShiftListingRequest? request)
    {
        if (!CompanyAccessService.TryGetUserId(User, out var userId))
            return Unauthorized();

        if (!await _access.IsManagerAsync(userId, companyId))
            return Forbid();

        await using var tx = await _db.Database.BeginTransactionAsync();

        var listing = await _db.ShiftListings
            .Include(l => l.Shift)
            .SingleOrDefaultAsync(l => l.Id == listingId && l.CompanyId == companyId);

        if (listing is null)
            return NotFound(new { message = "A hirdetés nem található." });

        if (listing.Status != ShiftListingStatus.PendingApproval || !listing.BuyerUserId.HasValue)
            return Conflict(new { message = "Csak jóváhagyásra váró műszakeladás hagyható jóvá." });

        var now = DateTimeOffset.UtcNow;
        var deadlineUtc = ShiftListingRules.GetSubmissionDeadlineUtc(listing.OfferStartTime);
        if (now > deadlineUtc)
        {
            return BadRequest(new
            {
                message = $"A jóváhagyási határidő lejárt ({ShiftListingRules.FormatDeadlineLocal(deadlineUtc)}). Ez a műszakátadás már nem hagyható jóvá."
            });
        }

        var shift = listing.Shift;
        if (shift.UserId != listing.SellerUserId)
            return Conflict(new { message = "Az eredeti műszak időközben már nem az eladó nevén van." });

        var buyerActive = await _db.CompanyMemberships.AnyAsync(m =>
            m.CompanyId == companyId &&
            m.UserId == listing.BuyerUserId.Value &&
            m.IsActive &&
            m.User.IsActive);

        if (!buyerActive)
            return Conflict(new { message = "A vevő már nem aktív tagja ennek a cégnek." });

        var buyerOverlap = await _db.Shifts.AnyAsync(s =>
            s.CompanyId == companyId &&
            s.UserId == listing.BuyerUserId.Value &&
            s.StartTime < listing.OfferEndTime &&
            listing.OfferStartTime < s.EndTime);

        if (buyerOverlap)
            return Conflict(new { message = "A vevőnek időközben átfedő műszakja lett ebben az idősávban." });

        var plan = ShiftListingRules.ComputeSplitPlan(
            shift.StartTime.ToUniversalTime(),
            shift.EndTime.ToUniversalTime(),
            listing.OfferStartTime.ToUniversalTime(),
            listing.OfferEndTime.ToUniversalTime());

        if (plan.IsFullTransfer)
        {
            shift.UserId = listing.BuyerUserId.Value;
        }
        else
        {
            if (plan.SellerBefore is not null)
            {
                shift.StartTime = plan.SellerBefore.Start;
                shift.EndTime = plan.SellerBefore.End;

                if (plan.SellerAfter is not null)
                {
                    _db.Shifts.Add(new Shift
                    {
                        CompanyId = companyId,
                        UserId = listing.SellerUserId,
                        StartTime = plan.SellerAfter.Start,
                        EndTime = plan.SellerAfter.End,
                        Position = shift.Position,
                        Notes = shift.Notes
                    });
                }
            }
            else if (plan.SellerAfter is not null)
            {
                shift.StartTime = plan.SellerAfter.Start;
                shift.EndTime = plan.SellerAfter.End;
            }

            _db.Shifts.Add(new Shift
            {
                CompanyId = companyId,
                UserId = listing.BuyerUserId.Value,
                StartTime = plan.BuyerSegment.Start,
                EndTime = plan.BuyerSegment.End,
                Position = shift.Position,
                Notes = shift.Notes
            });
        }

        listing.Status = ShiftListingStatus.Approved;
        listing.ReviewedByUserId = userId;
        listing.ReviewNote = string.IsNullOrWhiteSpace(request?.ReviewNote) ? null : request.ReviewNote.Trim();
        listing.ReviewedAt = now;

        await _db.SaveChangesAsync();
        await tx.CommitAsync();

        var updated = await BaseQuery(companyId).SingleAsync(l => l.Id == listingId);
        return Ok(ToDto(updated, now));
    }

    // 8. Vezető elutasítja (lejárt kérelem lezárására is engedélyezett)
    [HttpPost("{listingId:int}/reject")]
    public async Task<ActionResult<ShiftListingDto>> RejectListing(
        int companyId,
        int listingId,
        [FromBody] ReviewShiftListingRequest? request)
    {
        if (!CompanyAccessService.TryGetUserId(User, out var userId))
            return Unauthorized();

        if (!await _access.IsManagerAsync(userId, companyId))
            return Forbid();

        var listing = await _db.ShiftListings
            .SingleOrDefaultAsync(l => l.Id == listingId && l.CompanyId == companyId);

        if (listing is null)
            return NotFound(new { message = "A hirdetés nem található." });

        if (listing.Status != ShiftListingStatus.PendingApproval)
            return Conflict(new { message = "Csak jóváhagyásra váró műszakeladás utasítható el." });

        var now = DateTimeOffset.UtcNow;
        listing.Status = ShiftListingStatus.Rejected;
        listing.ReviewedByUserId = userId;
        listing.ReviewNote = string.IsNullOrWhiteSpace(request?.ReviewNote) ? null : request.ReviewNote.Trim();
        listing.ReviewedAt = now;

        await _db.SaveChangesAsync();

        var updated = await BaseQuery(companyId).SingleAsync(l => l.Id == listingId);
        return Ok(ToDto(updated, now));
    }

    private IQueryable<ShiftListing> BaseQuery(int companyId) =>
        _db.ShiftListings
            .AsNoTracking()
            .Include(l => l.Shift)
            .Include(l => l.SellerUser)
            .Include(l => l.BuyerUser)
            .Include(l => l.ReviewedByUser)
            .Where(l => l.CompanyId == companyId);

    private static ShiftListingDto ToDto(ShiftListing l, DateTimeOffset nowUtc)
    {
        var deadlineUtc = ShiftListingRules.GetSubmissionDeadlineUtc(l.OfferStartTime);
        return new ShiftListingDto(
            l.Id,
            l.CompanyId,
            l.ShiftId,
            l.Shift.Position,
            l.Shift.StartTime,
            l.Shift.EndTime,
            l.OfferStartTime,
            l.OfferEndTime,
            IsPartial: l.OfferStartTime > l.Shift.StartTime || l.OfferEndTime < l.Shift.EndTime,
            l.SellerUserId,
            l.SellerUser.FullName,
            l.BuyerUserId,
            l.BuyerUser?.FullName,
            l.Status.ToString(),
            l.SellerNote,
            l.ReviewNote,
            l.ReviewedByUser?.FullName,
            l.CreatedAt,
            l.ClaimedAt,
            l.ReviewedAt,
            deadlineUtc,
            IsDeadlineExpired: nowUtc > deadlineUtc
        );
    }
}