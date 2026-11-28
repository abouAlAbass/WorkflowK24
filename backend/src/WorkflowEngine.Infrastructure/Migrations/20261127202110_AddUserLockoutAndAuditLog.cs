using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace WorkflowEngine.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddUserLockoutAndAuditLog : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "FailedLoginCount",
                table: "SystemUsers",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.AddColumn<DateTime>(
                name: "LockoutEnd",
                table: "SystemUsers",
                nullable: true);

            migrationBuilder.CreateTable(
                name: "UserAuditLogs",
                columns: table => new
                {
                    Id = table.Column<string>(maxLength: 100, nullable: false),
                    ActorId = table.Column<string>(maxLength: 100, nullable: false),
                    ActorEmail = table.Column<string>(maxLength: 255, nullable: false),
                    Action = table.Column<string>(maxLength: 100, nullable: false),
                    TargetUserId = table.Column<string>(maxLength: 100, nullable: false),
                    TargetEmail = table.Column<string>(maxLength: 255, nullable: false),
                    Details = table.Column<string>(maxLength: 2000, nullable: true),
                    OccurredAt = table.Column<DateTime>(nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_UserAuditLogs", x => x.Id);
                });

            migrationBuilder.CreateIndex(
                name: "IX_UserAuditLogs_OccurredAt",
                table: "UserAuditLogs",
                column: "OccurredAt");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "UserAuditLogs");

            migrationBuilder.DropColumn(
                name: "FailedLoginCount",
                table: "SystemUsers");

            migrationBuilder.DropColumn(
                name: "LockoutEnd",
                table: "SystemUsers");
        }
    }
}
