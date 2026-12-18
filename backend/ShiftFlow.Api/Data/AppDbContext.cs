using Microsoft.EntityFrameworkCore;
using ShiftFlow.Api.Models;

namespace ShiftFlow.Api.Data;

public class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options) { }

    public DbSet<User> Users => Set<User>();
    public DbSet<Company> Companies => Set<Company>();
    public DbSet<CompanyMembership> CompanyMemberships => Set<CompanyMembership>();
    public DbSet<Shift> Shifts => Set<Shift>();
    public DbSet<ShiftListing> ShiftListings => Set<ShiftListing>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        modelBuilder.Entity<User>(entity =>
        {
            entity.HasIndex(u => u.Email).IsUnique();
            entity.Property(u => u.FullName).HasMaxLength(100).IsRequired();
            entity.Property(u => u.Email).HasMaxLength(150).IsRequired();
            entity.Property(u => u.PasswordHash).IsRequired();
        });

        modelBuilder.Entity<Company>(entity =>
        {
            entity.Property(c => c.Name).HasMaxLength(120).IsRequired();
            entity.Property(c => c.InviteCode).HasMaxLength(20).IsRequired();
            entity.HasIndex(c => c.InviteCode).IsUnique();
        });

        modelBuilder.Entity<CompanyMembership>(entity =>
        {
            entity.HasIndex(m => new { m.UserId, m.CompanyId }).IsUnique();
            entity.Property(m => m.Role)
                  .HasConversion<string>()
                  .HasMaxLength(20)
                  .IsRequired();

            entity.HasOne(m => m.User)
                  .WithMany(u => u.Memberships)
                  .HasForeignKey(m => m.UserId)
                  .OnDelete(DeleteBehavior.Cascade);

            entity.HasOne(m => m.Company)
                  .WithMany(c => c.Memberships)
                  .HasForeignKey(m => m.CompanyId)
                  .OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<Shift>(entity =>
        {
            entity.Property(s => s.Position).HasMaxLength(80).IsRequired();
            entity.Property(s => s.Notes).HasMaxLength(300);

            entity.HasOne(s => s.Company)
                  .WithMany(c => c.Shifts)
                  .HasForeignKey(s => s.CompanyId)
                  .OnDelete(DeleteBehavior.Cascade);

            entity.HasOne(s => s.User)
                  .WithMany()
                  .HasForeignKey(s => s.UserId)
                  .OnDelete(DeleteBehavior.SetNull);

            entity.HasIndex(s => new { s.CompanyId, s.UserId, s.StartTime, s.EndTime });
        });

        modelBuilder.Entity<ShiftListing>(entity =>
        {
            entity.Property(l => l.Status)
                  .HasConversion<string>()
                  .HasMaxLength(25)
                  .IsRequired();

            entity.Property(l => l.SellerNote).HasMaxLength(300);
            entity.Property(l => l.ReviewNote).HasMaxLength(300);

            entity.HasOne(l => l.Company)
                  .WithMany()
                  .HasForeignKey(l => l.CompanyId)
                  .OnDelete(DeleteBehavior.Cascade);

            entity.HasOne(l => l.Shift)
                  .WithMany()
                  .HasForeignKey(l => l.ShiftId)
                  .OnDelete(DeleteBehavior.Cascade);

            entity.HasOne(l => l.SellerUser)
                  .WithMany()
                  .HasForeignKey(l => l.SellerUserId)
                  .OnDelete(DeleteBehavior.Restrict);

            entity.HasOne(l => l.BuyerUser)
                  .WithMany()
                  .HasForeignKey(l => l.BuyerUserId)
                  .OnDelete(DeleteBehavior.Restrict);

            entity.HasOne(l => l.ReviewedByUser)
                  .WithMany()
                  .HasForeignKey(l => l.ReviewedByUserId)
                  .OnDelete(DeleteBehavior.SetNull);

            entity.HasIndex(l => new { l.CompanyId, l.Status });
            entity.HasIndex(l => new { l.ShiftId, l.Status });
        });
    }
}