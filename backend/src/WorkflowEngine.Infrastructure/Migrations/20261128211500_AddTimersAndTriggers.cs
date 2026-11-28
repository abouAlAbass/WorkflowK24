using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace WorkflowEngine.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddTimersAndTriggers : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "WaitingNodeId",
                table: "WorkflowInstances",
                type: "nvarchar(100)",
                maxLength: 100,
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "WakeUpAt",
                table: "WorkflowInstances",
                type: "datetime2",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "CronExpression",
                table: "WorkflowDefinitions",
                type: "nvarchar(100)",
                maxLength: 100,
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "LastCronTriggeredAt",
                table: "WorkflowDefinitions",
                type: "datetime2",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "TriggerConfigJson",
                table: "WorkflowDefinitions",
                type: "nvarchar(max)",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "WebhookSecretEncrypted",
                table: "WorkflowDefinitions",
                type: "nvarchar(max)",
                nullable: true);

            migrationBuilder.CreateIndex(
                name: "IX_WorkflowInstances_Status_WakeUpAt",
                table: "WorkflowInstances",
                columns: new[] { "Status", "WakeUpAt" });

            migrationBuilder.CreateIndex(
                name: "IX_WorkflowDefinitions_CronExpression",
                table: "WorkflowDefinitions",
                column: "CronExpression");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_WorkflowInstances_Status_WakeUpAt",
                table: "WorkflowInstances");

            migrationBuilder.DropIndex(
                name: "IX_WorkflowDefinitions_CronExpression",
                table: "WorkflowDefinitions");

            migrationBuilder.DropColumn(
                name: "WaitingNodeId",
                table: "WorkflowInstances");

            migrationBuilder.DropColumn(
                name: "WakeUpAt",
                table: "WorkflowInstances");

            migrationBuilder.DropColumn(
                name: "CronExpression",
                table: "WorkflowDefinitions");

            migrationBuilder.DropColumn(
                name: "LastCronTriggeredAt",
                table: "WorkflowDefinitions");

            migrationBuilder.DropColumn(
                name: "TriggerConfigJson",
                table: "WorkflowDefinitions");

            migrationBuilder.DropColumn(
                name: "WebhookSecretEncrypted",
                table: "WorkflowDefinitions");
        }
    }
}
