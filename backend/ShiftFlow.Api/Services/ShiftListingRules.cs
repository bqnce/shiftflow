using System.Globalization;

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
    public const int DeadlineHourLocal = 14;

    private static readonly TimeZoneInfo BudapestTimeZone = ResolveBudapestTimeZone();

    private static TimeZoneInfo ResolveBudapestTimeZone()
    {
        try
        {
            return TimeZoneInfo.FindSystemTimeZoneById("Europe/Budapest");
        }
        catch (TimeZoneNotFoundException)
        {
            return TimeZoneInfo.FindSystemTimeZoneById("Central European Standard Time");
        }
    }

    // Előző munkanap (H-P) 14:00 magyar idő szerint, UTC-re váltva
    public static DateTimeOffset GetSubmissionDeadlineUtc(DateTimeOffset targetStartUtc)
    {
        var localStart = TimeZoneInfo.ConvertTime(targetStartUtc, BudapestTimeZone);
        var deadlineDate = localStart.Date.AddDays(-1);

        while (deadlineDate.DayOfWeek is DayOfWeek.Saturday or DayOfWeek.Sunday)
        {
            deadlineDate = deadlineDate.AddDays(-1);
        }

        var localDeadline = new DateTime(
            deadlineDate.Year,
            deadlineDate.Month,
            deadlineDate.Day,
            DeadlineHourLocal,
            0,
            0,
            DateTimeKind.Unspecified);

        var utcDeadline = TimeZoneInfo.ConvertTimeToUtc(localDeadline, BudapestTimeZone);
        return new DateTimeOffset(utcDeadline, TimeSpan.Zero);
    }

    public static bool IsDeadlinePassed(DateTimeOffset targetStartUtc, DateTimeOffset nowUtc)
    {
        return nowUtc > GetSubmissionDeadlineUtc(targetStartUtc);
    }

    public static string FormatDeadlineLocal(DateTimeOffset deadlineUtc)
    {
        var local = TimeZoneInfo.ConvertTime(deadlineUtc, BudapestTimeZone);
        return local.ToString("yyyy. MM. dd. HH:mm", CultureInfo.InvariantCulture);
    }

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

        var deadlineUtc = GetSubmissionDeadlineUtc(offerStartUtc);
        if (nowUtc > deadlineUtc)
        {
            return (false,
                $"A leadási határidő lejárt ({FormatDeadlineLocal(deadlineUtc)}). Műszakot legkésőbb az előző munkanap 14:00-ig lehet feladni.");
        }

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