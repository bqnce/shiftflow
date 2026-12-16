using ShiftFlow.Api.Services;

namespace ShiftFlow.Tests;

public class ShiftRulesTests
{
    [Fact]
    public void ValidateTimeRange_Valid8HourShift_ReturnsValid()
    {
        var start = new DateTimeOffset(2026, 12, 20, 8, 0, 0, TimeSpan.Zero);
        var end = new DateTimeOffset(2026, 12, 20, 16, 0, 0, TimeSpan.Zero);

        var (isValid, error) = ShiftRules.ValidateTimeRange(start, end);

        Assert.True(isValid);
        Assert.Null(error);
    }

    [Fact]
    public void ValidateTimeRange_EndBeforeStart_ReturnsInvalid()
    {
        var start = new DateTimeOffset(2026, 12, 20, 16, 0, 0, TimeSpan.Zero);
        var end = new DateTimeOffset(2026, 12, 20, 8, 0, 0, TimeSpan.Zero);

        var (isValid, _) = ShiftRules.ValidateTimeRange(start, end);

        Assert.False(isValid);
    }

    [Theory]
    [InlineData(30)]   // túl rövid (< 1 óra)
    [InlineData(1020)] // túl hosszú (17 óra)
    public void ValidateTimeRange_OutOfBoundsDuration_ReturnsInvalid(int durationMinutes)
    {
        var start = new DateTimeOffset(2026, 12, 20, 8, 0, 0, TimeSpan.Zero);
        var end = start.AddMinutes(durationMinutes);

        var (isValid, _) = ShiftRules.ValidateTimeRange(start, end);

        Assert.False(isValid);
    }

    [Fact]
    public void HasOverlap_PartiallyOverlappingShifts_ReturnsTrue()
    {
        var startA = new DateTimeOffset(2026, 12, 20, 8, 0, 0, TimeSpan.Zero);
        var endA = new DateTimeOffset(2026, 12, 20, 16, 0, 0, TimeSpan.Zero);
        var startB = new DateTimeOffset(2026, 12, 20, 14, 0, 0, TimeSpan.Zero);
        var endB = new DateTimeOffset(2026, 12, 20, 22, 0, 0, TimeSpan.Zero);

        Assert.True(ShiftRules.HasOverlap(startA, endA, startB, endB));
    }

    [Fact]
    public void HasOverlap_BackToBackShifts_ReturnsFalse()
    {
        var startA = new DateTimeOffset(2026, 12, 20, 8, 0, 0, TimeSpan.Zero);
        var endA = new DateTimeOffset(2026, 12, 20, 16, 0, 0, TimeSpan.Zero);
        var startB = new DateTimeOffset(2026, 12, 20, 16, 0, 0, TimeSpan.Zero);
        var endB = new DateTimeOffset(2026, 12, 20, 22, 0, 0, TimeSpan.Zero);

        Assert.False(ShiftRules.HasOverlap(startA, endA, startB, endB));
    }
}