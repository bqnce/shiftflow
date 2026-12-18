using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace ShiftFlow.Api.Migrations;

/// <inheritdoc />
public partial class _20261218203804_AddSystemAdminAndManagerRole : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.AddColumn<bool>(
            name: "IsSystemAdmin",
            table: "Users",
            type: "boolean",
            nullable: false,
            defaultValue: false);
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropColumn(
            name: "IsSystemAdmin",
            table: "Users");
    }
}
