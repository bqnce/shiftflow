namespace ShiftFlow.Api.Services;

public static class ShiftRules
{
    public static (bool IsValid, string? ErrorMessage) ValidateTimeRange(
        DateTimeOffset startTime,
        DateTimeOffset endTime)
    {
        if (endTime <= startTime)
            return (false, "A műszak vége nem lehet korábbi vagy azonos a kezdéssel.");

        var duration = endTime - startTime;
        if (duration < TimeSpan.FromHours(1))
            return (false, "Egy műszak legalább 1 órás kell legyen.");

        if (duration > TimeSpan.FromHours(16))
            return (false, "Egy műszak legfeljebb 16 órás lehet.");

        return (true, null);
    }

    public static bool HasOverlap(
        DateTimeOffset startA,
        DateTimeOffset endA,
        DateTimeOffset startB,
        DateTimeOffset endB)
    {
        return startA < endB && startB < endA;
    }
}