using System;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace ShiftFlow.Api.Migrations;

/// <inheritdoc />
public partial class _20261218175032_AddMultiTenancy : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropIndex(
            name: "IX_Shifts_UserId_StartTime_EndTime",
            table: "Shifts");

        migrationBuilder.DropColumn(
            name: "Role",
            table: "Users");

        migrationBuilder.AddColumn<int>(
            name: "CompanyId",
            table: "Shifts",
            type: "integer",
            nullable: false,
            defaultValue: 0);

        migrationBuilder.CreateTable(
            name: "Companies",
            columns: table => new
            {
                Id = table.Column<int>(type: "integer", nullable: false)
                    .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                Name = table.Column<string>(type: "character varying(120)", maxLength: 120, nullable: false),
                InviteCode = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: false),
                CreatedAt = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_Companies", x => x.Id);
            });

        migrationBuilder.CreateTable(
            name: "CompanyMemberships",
            columns: table => new
            {
                Id = table.Column<int>(type: "integer", nullable: false)
                    .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                UserId = table.Column<int>(type: "integer", nullable: false),
                CompanyId = table.Column<int>(type: "integer", nullable: false),
                Role = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: false),
                IsActive = table.Column<bool>(type: "boolean", nullable: false),
                JoinedAt = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_CompanyMemberships", x => x.Id);
                table.ForeignKey(
                    name: "FK_CompanyMemberships_Companies_CompanyId",
                    column: x => x.CompanyId,
                    principalTable: "Companies",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
                table.ForeignKey(
                    name: "FK_CompanyMemberships_Users_UserId",
                    column: x => x.UserId,
                    principalTable: "Users",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateIndex(
            name: "IX_Shifts_CompanyId_UserId_StartTime_EndTime",
            table: "Shifts",
            columns: new[] { "CompanyId", "UserId", "StartTime", "EndTime" });

        migrationBuilder.CreateIndex(
            name: "IX_Shifts_UserId",
            table: "Shifts",
            column: "UserId");

        migrationBuilder.CreateIndex(
            name: "IX_Companies_InviteCode",
            table: "Companies",
            column: "InviteCode",
            unique: true);

        migrationBuilder.CreateIndex(
            name: "IX_CompanyMemberships_CompanyId",
            table: "CompanyMemberships",
            column: "CompanyId");

        migrationBuilder.CreateIndex(
            name: "IX_CompanyMemberships_UserId_CompanyId",
            table: "CompanyMemberships",
            columns: new[] { "UserId", "CompanyId" },
            unique: true);

        migrationBuilder.AddForeignKey(
            name: "FK_Shifts_Companies_CompanyId",
            table: "Shifts",
            column: "CompanyId",
            principalTable: "Companies",
            principalColumn: "Id",
            onDelete: ReferentialAction.Cascade);
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropForeignKey(
            name: "FK_Shifts_Companies_CompanyId",
            table: "Shifts");

        migrationBuilder.DropTable(
            name: "CompanyMemberships");

        migrationBuilder.DropTable(
            name: "Companies");

        migrationBuilder.DropIndex(
            name: "IX_Shifts_CompanyId_UserId_StartTime_EndTime",
            table: "Shifts");

        migrationBuilder.DropIndex(
            name: "IX_Shifts_UserId",
            table: "Shifts");

        migrationBuilder.DropColumn(
            name: "CompanyId",
            table: "Shifts");

        migrationBuilder.AddColumn<string>(
            name: "Role",
            table: "Users",
            type: "character varying(20)",
            maxLength: 20,
            nullable: false,
            defaultValue: "");

        migrationBuilder.CreateIndex(
            name: "IX_Shifts_UserId_StartTime_EndTime",
            table: "Shifts",
            columns: new[] { "UserId", "StartTime", "EndTime" });
    }
}
