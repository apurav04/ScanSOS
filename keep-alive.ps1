# ScanSOS keep-alive: pings the Render URL every 10 minutes so the
# free instance never spins down. Runs hidden via Task Scheduler.
$Url = "https://scansos-oqqe.onrender.com"
while ($true) {
    try {
        Invoke-WebRequest -Uri $Url -UseBasicParsing -TimeoutSec 60 | Out-Null
    } catch {
        # Sleep or network error — ignore and retry next cycle
    }
    Start-Sleep -Seconds 600
}
