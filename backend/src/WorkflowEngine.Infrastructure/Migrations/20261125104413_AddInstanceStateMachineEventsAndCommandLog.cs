using System;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace WorkflowEngine.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddInstanceStateMachineEventsAndCommandLog : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<DateTime>(
                name: "SuspendedAt",
                table: "WorkflowInstances",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "SuspendedFromStatus",
                table: "WorkflowInstances",
                maxLength: 30,
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "Version",
                table: "WorkflowInstances",
                nullable: false,
                defaultValue: 1);

            migrationBuilder.CreateTable(
                name: "CommandLogs",
                columns: table => new
                {
                    CommandId = table.Column<Guid>(nullable: false),
                    InstanceId = table.Column<string>(maxLength: 50, nullable: false),
                    CommandType = table.Column<string>(maxLength: 50, nullable: false),
                    ResultJson = table.Column<string>(nullable: false),
                    CreatedAt = table.Column<DateTime>(nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_CommandLogs", x => x.CommandId);
                    table.ForeignKey(
                        name: "FK_CommandLogs_Instances",
                        column: x => x.InstanceId,
                        principalTable: "WorkflowInstances",
                        principalColumn: "InstanceId",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "InstanceEvents",
                columns: table => new
                {
                    Id = table.Column<long>(nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1")
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    InstanceId = table.Column<string>(maxLength: 50, nullable: false),
                    Seq = table.Column<int>(nullable: false),
                    Type = table.Column<string>(maxLength: 100, nullable: false),
                    NodeId = table.Column<string>(maxLength: 100, nullable: true),
                    ActorId = table.Column<string>(maxLength: 255, nullable: true),
                    ActorType = table.Column<string>(maxLength: 50, nullable: false),
                    PayloadJson = table.Column<string>(nullable: true),
                    CreatedAt = table.Column<DateTime>(nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_InstanceEvents", x => x.Id);
                    table.ForeignKey(
                        name: "FK_InstanceEvents_Instances",
                        column: x => x.InstanceId,
                        principalTable: "WorkflowInstances",
                        principalColumn: "InstanceId",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_CommandLogs_InstanceId",
                table: "CommandLogs",
                column: "InstanceId");

            migrationBuilder.CreateIndex(
                name: "IX_InstanceEvents_InstanceId_Seq",
                table: "InstanceEvents",
                columns: new[] { "InstanceId", "Seq" },
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "CommandLogs");

            migrationBuilder.DropTable(
                name: "InstanceEvents");

            migrationBuilder.DropColumn(
                name: "SuspendedAt",
                table: "WorkflowInstances");

            migrationBuilder.DropColumn(
                name: "SuspendedFromStatus",
                table: "WorkflowInstances");

            migrationBuilder.DropColumn(
                name: "Version",
                table: "WorkflowInstances");
        }
    }
}
