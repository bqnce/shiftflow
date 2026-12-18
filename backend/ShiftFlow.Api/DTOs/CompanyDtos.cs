using System.ComponentModel.DataAnnotations;

namespace ShiftFlow.Api.DTOs;

public class CreateCompanyRequest
{
    [Required(ErrorMessage = "A cég nevének megadása kötelező.")]
    [MinLength(2, ErrorMessage = "A cégnév legalább 2 karakter legyen.")]
    [MaxLength(120)]
    public string Name { get; set; } = string.Empty;

    [EmailAddress(ErrorMessage = "Érvénytelen vezetői e-mail formátum.")]
    public string? InitialManagerEmail { get; set; }
}

public class JoinCompanyRequest
{
    [Required(ErrorMessage = "A meghívókód megadása kötelező.")]
    [MaxLength(20)]
    public string InviteCode { get; set; } = string.Empty;
}

public class AddMemberByEmailRequest
{
    [Required(ErrorMessage = "Az e-mail cím megadása kötelező.")]
    [EmailAddress(ErrorMessage = "Érvénytelen e-mail formátum.")]
    public string Email { get; set; } = string.Empty;
}

public record CompanyMemberDto(
    int UserId,
    string FullName,
    string Email,
    string Role,
    bool IsActive,
    DateTimeOffset JoinedAt
);

public record AdminManagerSummaryDto(
    int UserId,
    string FullName,
    string Email
);

public record AdminCompanySummaryDto(
    int CompanyId,
    string Name,
    DateTimeOffset CreatedAt,
    int MemberCount,
    List<AdminManagerSummaryDto> Managers
);