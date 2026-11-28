using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace WorkflowEngine.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddSmartFormsAndAttachments : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "FormAttachments",
                columns: table => new
                {
                    Id = table.Column<string>(maxLength: 100, nullable: false),
                    FileName = table.Column<string>(maxLength: 255, nullable: false),
                    ContentType = table.Column<string>(maxLength: 150, nullable: false),
                    SizeBytes = table.Column<long>(nullable: false),
                    StoragePath = table.Column<string>(maxLength: 500, nullable: false),
                    Sha256Hash = table.Column<string>(maxLength: 128, nullable: false),
                    UploadedBy = table.Column<string>(maxLength: 255, nullable: false),
                    UploadedAt = table.Column<DateTime>(nullable: false, defaultValueSql: "CURRENT_TIMESTAMP")
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_FormAttachments", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "SmartForms",
                columns: table => new
                {
                    Id = table.Column<string>(maxLength: 100, nullable: false),
                    Name = table.Column<string>(maxLength: 150, nullable: false),
                    Title = table.Column<string>(maxLength: 255, nullable: false),
                    Description = table.Column<string>(maxLength: 1000, nullable: true),
                    Category = table.Column<string>(maxLength: 100, nullable: false, defaultValue: "General"),
                    LinkedSmartObjectId = table.Column<string>(maxLength: 100, nullable: true),
                    LinkedWorkflowKey = table.Column<string>(maxLength: 100, nullable: true),
                    Status = table.Column<string>(maxLength: 50, nullable: false, defaultValue: "Published"),
                    FieldsJson = table.Column<string>(nullable: false, defaultValue: "[]"),
                    SubmissionsCount = table.Column<int>(nullable: false, defaultValue: 0),
                    CreatedAt = table.Column<DateTime>(nullable: false, defaultValueSql: "CURRENT_TIMESTAMP"),
                    UpdatedAt = table.Column<DateTime>(nullable: false, defaultValueSql: "CURRENT_TIMESTAMP")
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_SmartForms", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "SmartFormSubmissions",
                columns: table => new
                {
                    Id = table.Column<string>(maxLength: 100, nullable: false),
                    SmartFormId = table.Column<string>(maxLength: 100, nullable: false),
                    SubmittedBy = table.Column<string>(maxLength: 255, nullable: false),
                    DataJson = table.Column<string>(nullable: false, defaultValue: "{}"),
                    LinkedInstanceId = table.Column<string>(maxLength: 100, nullable: true),
                    SubmittedAt = table.Column<DateTime>(nullable: false, defaultValueSql: "CURRENT_TIMESTAMP")
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_SmartFormSubmissions", x => x.Id);
                });

            migrationBuilder.CreateIndex(
                name: "IX_SmartFormSubmissions_FormId",
                table: "SmartFormSubmissions",
                column: "SmartFormId");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "FormAttachments");

            migrationBuilder.DropTable(
                name: "SmartForms");

            migrationBuilder.DropTable(
                name: "SmartFormSubmissions");
        }
    }
}
