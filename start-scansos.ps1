# Starts the ScanSOS backend (this window) and website (a second window).
# Keys are asked for once and saved in your Windows user settings, never in this project.
# To enter the Brevo and Razorpay keys again, run it with -ResetKeys
param([switch]$ResetKeys)

$root = $PSScriptRoot

$settings = @(
    @{ Name = 'SCANSOS_DATABASE_URL'; Label = 'Neon link'; Key = $false },
    @{ Name = 'SPRING_DATA_REDIS_URL'; Label = 'Upstash Redis URL (rediss://...)'; Key = $true },
    @{ Name = 'BREVO_API_KEY'; Label = 'Brevo API key'; Key = $true },
    @{ Name = 'BREVO_SENDER_EMAIL'; Label = 'Brevo sender email'; Key = $true },
    @{ Name = 'RAZORPAY_KEY_ID'; Label = 'Razorpay key ID'; Key = $true },
    @{ Name = 'RAZORPAY_KEY_SECRET'; Label = 'Razorpay key secret'; Key = $true }
)

foreach ($port in 8080, 3000) {
    if (Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue) {
        Write-Host "Port $port is already in use. Stop the running app with Ctrl+C in its window, then try again." -ForegroundColor Red
        exit 1
    }
}

foreach ($s in $settings) {
    $value = [Environment]::GetEnvironmentVariable($s.Name, 'User')
    if (-not $value) { $value = [Environment]::GetEnvironmentVariable($s.Name, 'Process') }

    if (-not $value -or ($ResetKeys -and $s.Key)) {
        $typed = (Read-Host "Paste your $($s.Label) and press Enter (or just press Enter to skip)").Trim().Trim("'", '"')
        # Tolerate pasting "NAME=value" (e.g. REDIS_URL=rediss://...) by keeping only the value
        if ($typed -match '^\w+=') { $typed = $typed.Substring($typed.IndexOf('=') + 1).Trim().Trim("'", '"') }
        if ($typed) {
            $value = $typed
            [Environment]::SetEnvironmentVariable($s.Name, $value, 'User')
        }
    }
    [Environment]::SetEnvironmentVariable($s.Name, $value, 'Process')
}

# Wipe the pasted keys off the screen, so copying this window's output later can't leak them
Clear-Host

# Find Java and Node.js, and install the website packages if they are missing
& "$root\prepare.ps1" -Root $root
if ($LASTEXITCODE -ne 0) { exit 1 }

$database = if ($env:SCANSOS_DATABASE_URL) { 'Neon' } else { 'local file on this laptop' }
$redis = if ($env:SPRING_DATA_REDIS_URL) { 'Upstash Redis' } else { 'in-memory (limits reset on restart)' }
$email = if ($env:BREVO_API_KEY -and $env:BREVO_SENDER_EMAIL) { 'real emails through Brevo' } else { 'demo mode (code 0000)' }
$payment = if ($env:RAZORPAY_KEY_ID -and $env:RAZORPAY_KEY_SECRET) { 'Razorpay' } else { 'demo mode (unlocks for free)' }
Write-Host ''
Write-Host "Database : $database"
Write-Host "Redis    : $redis"
Write-Host "Email    : $email"
Write-Host "Payment  : $payment"
Write-Host ''
Write-Host 'Starting. When you see "Started EmergencyQrApplication", open http://localhost:3000' -ForegroundColor Green
Write-Host 'To stop, press Ctrl+C in this window and in the website window.'
Write-Host ''

Start-Process powershell -WorkingDirectory "$root\frontend" -ArgumentList '-NoExit', '-Command', 'npm.cmd run dev'

Set-Location $root
& .\mvnw.cmd spring-boot:run '-Dspring-boot.run.profiles=local'
