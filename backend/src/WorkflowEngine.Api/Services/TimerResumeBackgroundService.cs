using WorkflowEngine.Application.Services;

namespace WorkflowEngine.Api.Services;

/// <summary>
/// Periodic background worker polling Waiting workflow instances whose timer WakeUpAt &lt;= UtcNow
/// and resuming them via ITimerResumeService.
/// </summary>
public sealed class TimerResumeBackgroundService : BackgroundService
{
    private readonly IServiceScopeFactory _scopeFactory;
    private readonly IConfiguration _configuration;
    private readonly ILogger<TimerResumeBackgroundService> _logger;

    public TimerResumeBackgroundService(
        IServiceScopeFactory scopeFactory,
        IConfiguration configuration,
        ILogger<TimerResumeBackgroundService> logger)
    {
        _scopeFactory = scopeFactory;
        _configuration = configuration;
        _logger = logger;
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        bool enabled = _configuration.GetValue("TimerResume:Enabled", true);
        if (!enabled)
        {
            return;
        }

        int intervalSeconds = Math.Max(1, _configuration.GetValue("TimerResume:IntervalSeconds", 5));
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
                var resumeService = scope.ServiceProvider.GetRequiredService<ITimerResumeService>();
                var result = await resumeService.ProcessDueTimersAsync(ct: stoppingToken);
                if (result.ResumedCount > 0)
                {
                    _logger.LogInformation("Timer resume worker resumed {Count} waiting workflow instance(s).", result.ResumedCount);
                }
            }
            catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested)
            {
                break;
            }
            catch (Exception ex)
            {
                _logger.LogWarning(ex, "Timer resume background tick encountered an error.");
            }
        }
    }
}
