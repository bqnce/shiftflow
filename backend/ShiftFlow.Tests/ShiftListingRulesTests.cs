using ShiftFlow.Api.Services;

namespace ShiftFlow.Tests;

public class ShiftListingRulesTests
{
    private static readonly DateTimeOffset Now = new(2026, 12, 20, 6, 0, 0, TimeSpan.Zero);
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
        // 08:30-16:00 -> elöl csak 30 perc maradna az eladónak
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
        // 08:00-16:00 műszakból 10:00-13:00 eladva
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
}