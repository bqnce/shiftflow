using System.ComponentModel.DataAnnotations;

namespace ShiftFlow.Api.DTOs;

public class RegisterRequest
{
    [Required(ErrorMessage = "A teljes név megadása kötelező.")]
    [MaxLength(100)]
    public string FullName { get; set; } = string.Empty;

    [Required(ErrorMessage = "Az e-mail cím megadása kötelező.")]
    [EmailAddress(ErrorMessage = "Érvénytelen e-mail formátum.")]
    [MaxLength(150)]
    public string Email { get; set; } = string.Empty;

    [Required(ErrorMessage = "A jelszó megadása kötelező.")]
    [MinLength(8, ErrorMessage = "A jelszónak legalább 8 karakter hosszúnak kell lennie.")]
    public string Password { get; set; } = string.Empty;
}

public class LoginRequest
{
    [Required]
    [EmailAddress]
    public string Email { get; set; } = string.Empty;

    [Required]
    public string Password { get; set; } = string.Empty;
}

public record UserCompanyDto(
    int CompanyId,
    string CompanyName,
    string Role,
    string? InviteCode
);

public record UserDto(
    int Id,
    string FullName,
    string Email,
    bool IsSystemAdmin,
    List<UserCompanyDto> Companies
);

public record AuthResponse(string Token, UserDto User);