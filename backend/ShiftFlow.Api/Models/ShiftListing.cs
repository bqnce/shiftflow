namespace ShiftFlow.Api.Models;

public enum ShiftListingStatus
{
    Open,
    PendingApproval,
    Approved,
    Rejected,
    Cancelled
}

public class ShiftListing
{
    public int Id { get; set; }

    public int CompanyId { get; set; }
    public Company Company { get; set; } = null!;

    public int ShiftId { get; set; }
    public Shift Shift { get; set; } = null!;

    public int SellerUserId { get; set; }
    public User SellerUser { get; set; } = null!;

    public int? BuyerUserId { get; set; }
    public User? BuyerUser { get; set; }

    public DateTimeOffset OfferStartTime { get; set; }
    public DateTimeOffset OfferEndTime { get; set; }

    public ShiftListingStatus Status { get; set; } = ShiftListingStatus.Open;

    public string? SellerNote { get; set; }
    public int? ReviewedByUserId { get; set; }
    public User? ReviewedByUser { get; set; }
    public string? ReviewNote { get; set; }

    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
    public DateTimeOffset? ClaimedAt { get; set; }
    public DateTimeOffset? ReviewedAt { get; set; }
}