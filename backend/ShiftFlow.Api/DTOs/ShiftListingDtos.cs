using System.ComponentModel.DataAnnotations;

namespace ShiftFlow.Api.DTOs;

public class CreateShiftListingRequest
{
    [Required]
    public int ShiftId { get; set; }

    // Ha null, a teljes műszak kerül feladásra
    public DateTimeOffset? OfferStartTime { get; set; }
    public DateTimeOffset? OfferEndTime { get; set; }

    [MaxLength(300)]
    public string? SellerNote { get; set; }
}

public class ReviewShiftListingRequest
{
    [MaxLength(300)]
    public string? ReviewNote { get; set; }
}

public record ShiftListingDto(
    int Id,
    int CompanyId,
    int ShiftId,
    string Position,
    DateTimeOffset OriginalShiftStart,
    DateTimeOffset OriginalShiftEnd,
    DateTimeOffset OfferStartTime,
    DateTimeOffset OfferEndTime,
    bool IsPartial,
    int SellerUserId,
    string SellerFullName,
    int? BuyerUserId,
    string? BuyerFullName,
    string Status,
    string? SellerNote,
    string? ReviewNote,
    string? ReviewedByFullName,
    DateTimeOffset CreatedAt,
    DateTimeOffset? ClaimedAt,
    DateTimeOffset? ReviewedAt,
    DateTimeOffset ApprovalDeadline,
    bool IsDeadlineExpired
);