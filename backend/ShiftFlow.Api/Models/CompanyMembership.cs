namespace ShiftFlow.Api.Models;

public enum CompanyRole
{
    Employee,
    Manager
}

public class CompanyMembership
{
    public int Id { get; set; }
    public int UserId { get; set; }
    public User User { get; set; } = null!;

    public int CompanyId { get; set; }
    public Company Company { get; set; } = null!;

    public CompanyRole Role { get; set; } = CompanyRole.Employee;
    public bool IsActive { get; set; } = true;
    public DateTimeOffset JoinedAt { get; set; } = DateTimeOffset.UtcNow;
}