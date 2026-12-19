using ShiftFlow.Api.Services;

namespace ShiftFlow.Tests;

public class ShiftListingRulesTests
{
    // 2026-12-18 péntek 11:00 CET (10:00 UTC) -> határidőn belül a 2026-12-21 hétfői műszakhoz (határidő: péntek 14:00 CET)
    private static readonly DateTimeOffset Now = new(2026, 12, 18, 10, 0, 0, TimeSpan.Zero);
    private static readonly DateTimeOffset ShiftStart = new(2026, 12, 21, 8, 0, 0, TimeSpan.Zero);
    private static readonly DateTimeOffset ShiftEnd = new(2026, 12, 21, 16, 0, 0, TimeSpan.Zero);

    [Fact]
    public void ValidateOfferRange_FullShift_ReturnsValid()
    {
        var (isValid, error) = ShiftListingRules.ValidateOfferRange(
            ShiftStart, ShiftEnd, ShiftStart, ShiftEnd, Now);

        Assert.True(isValid);
        Assert.Null(error);
    }

    [Fact]
    public void ValidateOfferRange_Partial3HoursAtEnd_ReturnsValid()
    {
        var (isValid, error) = ShiftListingRules.ValidateOfferRange(
            ShiftStart, ShiftEnd, ShiftStart.AddHours(5), ShiftEnd, Now);

        Assert.True(isValid);
        Assert.Null(error);
    }

    [Fact]
    public void ValidateOfferRange_PartialUnder3Hours_ReturnsInvalid()
    {
        var (isValid, error) = ShiftListingRules.ValidateOfferRange(
            ShiftStart, ShiftEnd, ShiftStart.AddHours(5.5), ShiftEnd, Now);

        Assert.False(isValid);
        Assert.NotNull(error);
    }

    [Fact]
    public void ValidateOfferRange_LeavesRemainderUnder1Hour_ReturnsInvalid()
    {
        var (isValid, error) = ShiftListingRules.ValidateOfferRange(
            ShiftStart, ShiftEnd, ShiftStart.AddMinutes(30), ShiftEnd, Now);

        Assert.False(isValid);
        Assert.NotNull(error);
    }

    [Fact]
    public void ValidateOfferRange_OutsideOriginalShift_ReturnsInvalid()
    {
        var (isValid, _) = ShiftListingRules.ValidateOfferRange(
            ShiftStart, ShiftEnd, ShiftStart.AddHours(-1), ShiftEnd, Now);

        Assert.False(isValid);
    }

    [Fact]
    public void ValidateOfferRange_AlreadyStarted_ReturnsInvalid()
    {
        var pastNow = ShiftStart.AddMinutes(10);
        var (isValid, _) = ShiftListingRules.ValidateOfferRange(
            ShiftStart, ShiftEnd, ShiftStart, ShiftEnd, pastNow);

        Assert.False(isValid);
    }

    [Fact]
    public void ComputeSplitPlan_MiddleSlice_CreatesThreeSegments()
    {
        var offerStart = ShiftStart.AddHours(2);
        var offerEnd = ShiftStart.AddHours(5);

        var plan = ShiftListingRules.ComputeSplitPlan(ShiftStart, ShiftEnd, offerStart, offerEnd);

        Assert.False(plan.IsFullTransfer);
        Assert.NotNull(plan.SellerBefore);
        Assert.NotNull(plan.SellerAfter);
        Assert.Equal(ShiftStart, plan.SellerBefore!.Start);
        Assert.Equal(offerStart, plan.SellerBefore.End);
        Assert.Equal(offerStart, plan.BuyerSegment.Start);
        Assert.Equal(offerEnd, plan.BuyerSegment.End);
        Assert.Equal(offerEnd, plan.SellerAfter!.Start);
        Assert.Equal(ShiftEnd, plan.SellerAfter.End);
    }

    [Fact]
    public void ComputeSplitPlan_FullShift_IsFullTransfer()
    {
        var plan = ShiftListingRules.ComputeSplitPlan(ShiftStart, ShiftEnd, ShiftStart, ShiftEnd);

        Assert.True(plan.IsFullTransfer);
        Assert.Null(plan.SellerBefore);
        Assert.Null(plan.SellerAfter);
    }

    // --- 14:00 munkanapi határidő tesztek ---

    [Fact]
    public void Deadline_TuesdayShift_AllowedAtMonday1400Cet()
    {
        // 2026-12-22 kedd 08:00 CET (07:00 UTC)
        var tuesdayStart = new DateTimeOffset(2026, 12, 22, 7, 0, 0, TimeSpan.Zero);
        var tuesdayEnd = tuesdayStart.AddHours(8);
        // 2026-12-21 hétfő 14:00 CET (13:00 UTC)
        var monday1400Cet = new DateTimeOffset(2026, 12, 21, 13, 0, 0, TimeSpan.Zero);

        var (isValid, error) = ShiftListingRules.ValidateOfferRange(
            tuesdayStart, tuesdayEnd, tuesdayStart, tuesdayEnd, monday1400Cet);

        Assert.True(isValid);
        Assert.Null(error);
    }

    [Fact]
    public void Deadline_TuesdayShift_RejectedAtMonday1401Cet()
    {
        var tuesdayStart = new DateTimeOffset(2026, 12, 22, 7, 0, 0, TimeSpan.Zero);
        var tuesdayEnd = tuesdayStart.AddHours(8);
        // 2026-12-21 hétfő 14:01 CET (13:01 UTC)
        var monday1401Cet = new DateTimeOffset(2026, 12, 21, 13, 1, 0, TimeSpan.Zero);

        var (isValid, error) = ShiftListingRules.ValidateOfferRange(
            tuesdayStart, tuesdayEnd, tuesdayStart, tuesdayEnd, monday1401Cet);

        Assert.False(isValid);
        Assert.Contains("14:00", error);
    }

    [Fact]
    public void Deadline_WednesdayShift_AllowedOnMonday1500Cet()
    {
        // 2026-12-23 szerda 08:00 CET -> határidő kedd 14:00
        var wedStart = new DateTimeOffset(2026, 12, 23, 7, 0, 0, TimeSpan.Zero);
        var wedEnd = wedStart.AddHours(8);
        // 2026-12-21 hétfő 15:00 CET (14:00 UTC)
        var monday1500Cet = new DateTimeOffset(2026, 12, 21, 14, 0, 0, TimeSpan.Zero);

        var (isValid, _) = ShiftListingRules.ValidateOfferRange(
            wedStart, wedEnd, wedStart, wedEnd, monday1500Cet);

        Assert.True(isValid);
    }

    [Fact]
    public void Deadline_SameDayEveningShift_RejectedInMorning()
    {
        // 2026-12-22 kedd 18:00 CET -> határidő hétfő 14:00 volt
        var tuesdayEveningStart = new DateTimeOffset(2026, 12, 22, 17, 0, 0, TimeSpan.Zero);
        var tuesdayEveningEnd = tuesdayEveningStart.AddHours(4);
        // 2026-12-22 kedd 09:00 CET
        var tuesdayMorning = new DateTimeOffset(2026, 12, 22, 8, 0, 0, TimeSpan.Zero);

        var (isValid, _) = ShiftListingRules.ValidateOfferRange(
            tuesdayEveningStart, tuesdayEveningEnd, tuesdayEveningStart, tuesdayEveningEnd, tuesdayMorning);

        Assert.False(isValid);
    }

    [Theory]
    [InlineData(19)] // 2026-12-19 szombat -> péntek 14:00 CET (13:00 UTC)
    [InlineData(20)] // 2026-12-20 vasárnap -> péntek 14:00 CET (13:00 UTC)
    [InlineData(21)] // 2026-12-21 hétfő -> péntek 14:00 CET (13:00 UTC)
    public void Deadline_WeekendAndMondayShifts_AllPointToFriday1400Cet(int dayOfMonth)
    {
        var shiftStart = new DateTimeOffset(2026, 12, dayOfMonth, 7, 0, 0, TimeSpan.Zero);
        var expectedFriday1400CetInUtc = new DateTimeOffset(2026, 12, 18, 13, 0, 0, TimeSpan.Zero);

        var deadline = ShiftListingRules.GetSubmissionDeadlineUtc(shiftStart);

        Assert.Equal(expectedFriday1400CetInUtc, deadline);
    }

    [Fact]
    public void Deadline_SummerTime_UsesBudapestCestOffset()
    {
        // 2026-07-07 kedd 08:00 CEST (06:00 UTC) -> határidő 2026-07-06 hétfő 14:00 CEST = 12:00 UTC
        var julyTuesday = new DateTimeOffset(2026, 7, 7, 6, 0, 0, TimeSpan.Zero);
        var expectedMonday1400CestInUtc = new DateTimeOffset(2026, 7, 6, 12, 0, 0, TimeSpan.Zero);

        var deadline = ShiftListingRules.GetSubmissionDeadlineUtc(julyTuesday);

        Assert.Equal(expectedMonday1400CestInUtc, deadline);
    }
}