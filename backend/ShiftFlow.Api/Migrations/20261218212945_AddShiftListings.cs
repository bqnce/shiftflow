using System;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace ShiftFlow.Api.Migrations;

/// <inheritdoc />
public partial class _20261218212945_AddShiftListings : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.CreateTable(
            name: "ShiftListings",
            columns: table => new
            {
                Id = table.Column<int>(type: "integer", nullable: false)
                    .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                CompanyId = table.Column<int>(type: "integer", nullable: false),
                ShiftId = table.Column<int>(type: "integer", nullable: false),
                SellerUserId = table.Column<int>(type: "integer", nullable: false),
                BuyerUserId = table.Column<int>(type: "integer", nullable: true),
                OfferStartTime = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                OfferEndTime = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                Status = table.Column<string>(type: "character varying(25)", maxLength: 25, nullable: false),
                SellerNote = table.Column<string>(type: "character varying(300)", maxLength: 300, nullable: true),
                ReviewedByUserId = table.Column<int>(type: "integer", nullable: true),
                ReviewNote = table.Column<string>(type: "character varying(300)", maxLength: 300, nullable: true),
                CreatedAt = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                ClaimedAt = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                ReviewedAt = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_ShiftListings", x => x.Id);
                table.ForeignKey(
                    name: "FK_ShiftListings_Companies_CompanyId",
                    column: x => x.CompanyId,
                    principalTable: "Companies",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
                table.ForeignKey(
                    name: "FK_ShiftListings_Shifts_ShiftId",
                    column: x => x.ShiftId,
                    principalTable: "Shifts",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
                table.ForeignKey(
                    name: "FK_ShiftListings_Users_BuyerUserId",
                    column: x => x.BuyerUserId,
                    principalTable: "Users",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Restrict);
                table.ForeignKey(
                    name: "FK_ShiftListings_Users_ReviewedByUserId",
                    column: x => x.ReviewedByUserId,
                    principalTable: "Users",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.SetNull);
                table.ForeignKey(
                    name: "FK_ShiftListings_Users_SellerUserId",
                    column: x => x.SellerUserId,
                    principalTable: "Users",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Restrict);
            });

        migrationBuilder.CreateIndex(
            name: "IX_ShiftListings_BuyerUserId",
            table: "ShiftListings",
            column: "BuyerUserId");

        migrationBuilder.CreateIndex(
            name: "IX_ShiftListings_CompanyId_Status",
            table: "ShiftListings",
            columns: new[] { "CompanyId", "Status" });

        migrationBuilder.CreateIndex(
            name: "IX_ShiftListings_ReviewedByUserId",
            table: "ShiftListings",
            column: "ReviewedByUserId");

        migrationBuilder.CreateIndex(
            name: "IX_ShiftListings_SellerUserId",
            table: "ShiftListings",
            column: "SellerUserId");

        migrationBuilder.CreateIndex(
            name: "IX_ShiftListings_ShiftId_Status",
            table: "ShiftListings",
            columns: new[] { "ShiftId", "Status" });
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropTable(
            name: "ShiftListings");
    }
}
