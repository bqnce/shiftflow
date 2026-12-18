using System.ComponentModel.DataAnnotations;

namespace ShiftFlow.Api.DTOs;

public class CreateCompanyRequest
{
    [Required(ErrorMessage = "A cég nevének megadása kötelező.")]
    [MinLength(2, ErrorMessage = "A cégnév legalább 2 karakter legyen.")]
    [MaxLength(120)]
    public string Name { get; set; } = string.Empty;
}

public class JoinCompanyRequest
{
    [Required(ErrorMessage = "A meghívókód megadása kötelező.")]
    [MaxLength(20)]
    public string InviteCode { get; set; } = string.Empty;
}

public class UpdateMemberRoleRequest
{
    [Required]
    public string Role { get; set; } = string.Empty; // "Employee" vagy "Admin"
}

public record CompanyMemberDto(
    int UserId,
    string FullName,
    string Email,
    string Role,
    bool IsActive,
    DateTimeOffset JoinedAt
);