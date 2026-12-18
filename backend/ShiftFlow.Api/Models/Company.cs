namespace ShiftFlow.Api.Models;

public class Company
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string InviteCode { get; set; } = string.Empty;
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;

    public ICollection<CompanyMembership> Memberships { get; set; } = new List<CompanyMembership>();
    public ICollection<Shift> Shifts { get; set; } = new List<Shift>();
}