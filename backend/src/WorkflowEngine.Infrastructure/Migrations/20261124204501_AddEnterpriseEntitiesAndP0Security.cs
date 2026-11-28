using System;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace WorkflowEngine.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddEnterpriseEntitiesAndP0Security : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "ExecutionStackJson",
                table: "WorkflowInstances",
                nullable: true);

            migrationBuilder.CreateTable(
                name: "SmartObjectRecords",
                columns: table => new
                {
                    Id = table.Column<long>(nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1")
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    SmartObjectId = table.Column<string>(maxLength: 100, nullable: false),
                    RecordKey = table.Column<string>(maxLength: 150, nullable: false),
                    DataJson = table.Column<string>(nullable: false, defaultValue: "{}"),
                    CreatedAt = table.Column<DateTime>(nullable: false, defaultValueSql: "CURRENT_TIMESTAMP"),
                    UpdatedAt = table.Column<DateTime>(nullable: false, defaultValueSql: "CURRENT_TIMESTAMP")
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_SmartObjectRecords", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "SmartObjects",
                columns: table => new
                {
                    Id = table.Column<string>(maxLength: 100, nullable: false),
                    Name = table.Column<string>(maxLength: 150, nullable: false),
                    DisplayName = table.Column<string>(maxLength: 255, nullable: false),
                    Description = table.Column<string>(maxLength: 1000, nullable: true),
                    Category = table.Column<string>(maxLength: 100, nullable: false, defaultValue: "Custom"),
                    RecordsCount = table.Column<int>(nullable: false, defaultValue: 0),
                    FieldsJson = table.Column<string>(nullable: false, defaultValue: "[]"),
                    CreatedAt = table.Column<DateTime>(nullable: false, defaultValueSql: "CURRENT_TIMESTAMP"),
                    UpdatedAt = table.Column<DateTime>(nullable: false, defaultValueSql: "CURRENT_TIMESTAMP")
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_SmartObjects", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "SystemSettings",
                columns: table => new
                {
                    Key = table.Column<string>(maxLength: 150, nullable: false),
                    Value = table.Column<string>(nullable: false, defaultValue: ""),
                    Category = table.Column<string>(maxLength: 100, nullable: false, defaultValue: "General"),
                    UpdatedAt = table.Column<DateTime>(nullable: false, defaultValueSql: "CURRENT_TIMESTAMP")
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_SystemSettings", x => x.Key);
                });

            migrationBuilder.CreateTable(
                name: "SystemUsers",
                columns: table => new
                {
                    Id = table.Column<string>(maxLength: 100, nullable: false),
                    Name = table.Column<string>(maxLength: 150, nullable: false),
                    Email = table.Column<string>(maxLength: 255, nullable: false),
                    PasswordHash = table.Column<string>(maxLength: 500, nullable: false, defaultValue: ""),
                    Role = table.Column<string>(maxLength: 100, nullable: false, defaultValue: "End User"),
                    Group = table.Column<string>(maxLength: 100, nullable: false, defaultValue: "General"),
                    Status = table.Column<string>(maxLength: 50, nullable: false, defaultValue: "Active"),
                    AvatarUrl = table.Column<string>(maxLength: 1000, nullable: true),
                    CreatedAt = table.Column<DateTime>(nullable: false, defaultValueSql: "CURRENT_TIMESTAMP"),
                    UpdatedAt = table.Column<DateTime>(nullable: false, defaultValueSql: "CURRENT_TIMESTAMP")
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_SystemUsers", x => x.Id);
                });

            migrationBuilder.CreateIndex(
                name: "UQ_SmartObjectRecords_Object_Key",
                table: "SmartObjectRecords",
                columns: new[] { "SmartObjectId", "RecordKey" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "UQ_SmartObjects_Name",
                table: "SmartObjects",
                column: "Name",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "UQ_SystemUsers_Email",
                table: "SystemUsers",
                column: "Email",
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "SmartObjectRecords");

            migrationBuilder.DropTable(
                name: "SmartObjects");

            migrationBuilder.DropTable(
                name: "SystemSettings");

            migrationBuilder.DropTable(
                name: "SystemUsers");

            migrationBuilder.DropColumn(
                name: "ExecutionStackJson",
                table: "WorkflowInstances");
        }
    }
}
