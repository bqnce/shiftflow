namespace ShiftFlow.Api.Services;

public record TimeRange(DateTimeOffset Start, DateTimeOffset End);

public record ShiftSplitPlan(
    bool IsFullTransfer,
    TimeRange? SellerBefore,
    TimeRange BuyerSegment,
    TimeRange? SellerAfter
);

public static class ShiftListingRules
{
    public const double MinPartialListingHours = 3.0;
    public const double MinRemainderHours = 1.0;

    public static (bool IsValid, string? Error) ValidateOfferRange(
        DateTimeOffset shiftStartUtc,
        DateTimeOffset shiftEndUtc,
        DateTimeOffset offerStartUtc,
        DateTimeOffset offerEndUtc,
        DateTimeOffset nowUtc)
    {
        if (offerEndUtc <= offerStartUtc)
            return (false, "A feladott idősáv vége nem lehet korábbi vagy azonos a kezdéssel.");

        if (offerStartUtc < shiftStartUtc || offerEndUtc > shiftEndUtc)
            return (false, "A feladott idősávnak teljes egészében az eredeti műszakon belül kell lennie.");

        if (offerStartUtc <= nowUtc)
            return (false, "Már elkezdődött vagy múltbeli műszakrész nem adható fel eladásra.");

        var isFullShift = offerStartUtc == shiftStartUtc && offerEndUtc == shiftEndUtc;
        if (!isFullShift)
        {
            var offerHours = (offerEndUtc - offerStartUtc).TotalHours;
            if (offerHours < MinPartialListingHours)
                return (false, $"Részműszak eladásánál a feladott idősávnak legalább {MinPartialListingHours} órásnak kell lennie.");

            var beforeHours = (offerStartUtc - shiftStartUtc).TotalHours;
            if (beforeHours > 0 && beforeHours < MinRemainderHours)
                return (false, $"Az eladás előtt megmaradó műszakrész legalább {MinRemainderHours} órás kell legyen.");

            var afterHours = (shiftEndUtc - offerEndUtc).TotalHours;
            if (afterHours > 0 && afterHours < MinRemainderHours)
                return (false, $"Az eladás után megmaradó műszakrész legalább {MinRemainderHours} órás kell legyen.");
        }

        return (true, null);
    }

    public static ShiftSplitPlan ComputeSplitPlan(
        DateTimeOffset shiftStartUtc,
        DateTimeOffset shiftEndUtc,
        DateTimeOffset offerStartUtc,
        DateTimeOffset offerEndUtc)
    {
        var hasBefore = offerStartUtc > shiftStartUtc;
        var hasAfter = offerEndUtc < shiftEndUtc;

        if (!hasBefore && !hasAfter)
        {
            return new ShiftSplitPlan(
                IsFullTransfer: true,
                SellerBefore: null,
                BuyerSegment: new TimeRange(shiftStartUtc, shiftEndUtc),
                SellerAfter: null);
        }

        return new ShiftSplitPlan(
            IsFullTransfer: false,
            SellerBefore: hasBefore ? new TimeRange(shiftStartUtc, offerStartUtc) : null,
            BuyerSegment: new TimeRange(offerStartUtc, offerEndUtc),
            SellerAfter: hasAfter ? new TimeRange(offerEndUtc, shiftEndUtc) : null);
    }
}