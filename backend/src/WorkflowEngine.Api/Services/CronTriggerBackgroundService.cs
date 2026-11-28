using WorkflowEngine.Application.Services;

namespace WorkflowEngine.Api.Services;

/// <summary>
/// Periodic background worker evaluating published workflows with CRON schedules every minute
/// and triggering at most one instance per schedule window via ICronTriggerService.
/// </summary>
public sealed class CronTriggerBackgroundService : BackgroundService
{
    private readonly IServiceScopeFactory _scopeFactory;
    private readonly IConfiguration _configuration;
    private readonly ILogger<CronTriggerBackgroundService> _logger;

    public CronTriggerBackgroundService(
        IServiceScopeFactory scopeFactory,
        IConfiguration configuration,
        ILogger<CronTriggerBackgroundService> logger)
    {
        _scopeFactory = scopeFactory;
        _configuration = configuration;
        _logger = logger;
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        bool enabled = _configuration.GetValue("CronTrigger:Enabled", true);
        if (!enabled)
        {
            return;
        }

        int intervalSeconds = Math.Max(10, _configuration.GetValue("CronTrigger:IntervalSeconds", 60));
        using var timer = new PeriodicTimer(TimeSpan.FromSeconds(intervalSeconds));

        while (!stoppingToken.IsCancellationRequested)
        {
            try
            {
                if (!await timer.WaitForNextTickAsync(stoppingToken))
                {
                    break;
                }

                using var scope = _scopeFactory.CreateScope();
                var cronService = scope.ServiceProvider.GetRequiredService<ICronTriggerService>();
                var result = await cronService.EvaluateAndTriggerDueWorkflowsAsync(ct: stoppingToken);
                if (result.TriggeredCount > 0)
                {
                    _logger.LogInformation("CRON trigger worker started {Count} workflow instance(s).", result.TriggeredCount);
                }
            }
            catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested)
            {
                break;
            }
            catch (Exception ex)
            {
                _logger.LogWarning(ex, "CRON trigger background tick encountered an error.");
            }
        }
    }
}
