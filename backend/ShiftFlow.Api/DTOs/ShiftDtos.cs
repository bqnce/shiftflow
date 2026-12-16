using System.ComponentModel.DataAnnotations;

namespace ShiftFlow.Api.DTOs;

public class CreateShiftRequest
{
    public int? UserId { get; set; }

    [Required(ErrorMessage = "A kezdési időpont kötelező.")]
    public DateTimeOffset StartTime { get; set; }

    [Required(ErrorMessage = "A befejezési időpont kötelező.")]
    public DateTimeOffset EndTime { get; set; }

    [Required(ErrorMessage = "A pozíció/részleg megadása kötelező.")]
    [MaxLength(80)]
    public string Position { get; set; } = string.Empty;

    [MaxLength(300)]
    public string? Notes { get; set; }
}

public class UpdateShiftRequest : CreateShiftRequest { }

public record ShiftDto(
    int Id,
    int? UserId,
    string? UserFullName,
    DateTimeOffset StartTime,
    DateTimeOffset EndTime,
    string Position,
    string? Notes
);

public record EmployeeSummaryDto(
    int Id,
    string FullName,
    string Email,
    string Role,
    bool IsActive
);