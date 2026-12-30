# Starts ScanSOS for PHONE testing: same as start-scansos.ps1, plus a free https tunnel
# (Cloudflare quick tunnel, no account) in front of the website on port 3000.
# Why: phones refuse geolocation on plain http / LAN IPs, and a QR pointing at localhost
# can never be opened from a phone. The backend stays private on this laptop;
# only the website is exposed, and its /api calls are proxied to the backend as usual.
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

# --- Find or download cloudflared (first run only, into .tools\ in this project) ---
function Get-Cloudflared {
    $cmd = Get-Command cloudflared -ErrorAction SilentlyContinue
    if ($cmd) { return $cmd.Source }

    $local = Join-Path $root '.tools\cloudflared.exe'
    if (Test-Path $local) { return $local }

    Write-Host 'First phone-demo run: downloading the free Cloudflare tunnel tool (one time)...'
    New-Item -ItemType Directory -Force -Path (Split-Path $local) | Out-Null
    Invoke-WebRequest -Uri 'https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-windows-amd64.exe' -OutFile $local
    if (-not (Test-Path $local) -or (Get-Item $local).Length -lt 10MB) {
        Write-Host 'Tunnel tool download failed. Check your internet connection and try again.' -ForegroundColor Red
        exit 1
    }
    return $local
}

$cloudflared = Get-Cloudflared

# --- Start the website, wait until it answers ---
Start-Process powershell -WorkingDirectory "$root\frontend" -ArgumentList '-NoExit', '-Command', 'npm.cmd run dev' | Out-Null

$siteUp = $false
for ($i = 0; $i -lt 30; $i++) {
    try {
        $r = Invoke-WebRequest -Uri 'http://localhost:3000/' -UseBasicParsing -TimeoutSec 2
        if ($r.StatusCode -eq 200) { $siteUp = $true; break }
    } catch { Start-Sleep -Seconds 1 }
}
if (-not $siteUp) {
    Write-Host 'Website did not start on http://localhost:3000. Check the website window, then try again.' -ForegroundColor Red
    exit 1
}

# --- Start the https tunnel and wait for its public URL ---
$stamp = [guid]::NewGuid().ToString('N')
$tunnelOut = Join-Path $env:TEMP "scansos-tunnel-$stamp.out.log"
$tunnelErr = Join-Path $env:TEMP "scansos-tunnel-$stamp.err.log"
$tunnel = Start-Process -FilePath $cloudflared -ArgumentList 'tunnel', '--url', 'http://localhost:3000', '--no-autoupdate' `
    -RedirectStandardOutput $tunnelOut -RedirectStandardError $tunnelErr -PassThru -WindowStyle Hidden

$publicUrl = $null
for ($i = 0; $i -lt 60 -and -not $publicUrl; $i++) {
    if ($tunnel.HasExited) { break }
    $logText = ''
    if (Test-Path $tunnelErr) { $logText += Get-Content $tunnelErr -Raw -ErrorAction SilentlyContinue }
    if (Test-Path $tunnelOut) { $logText += Get-Content $tunnelOut -Raw -ErrorAction SilentlyContinue }
    if ($logText -match 'https://[a-z0-9-]+\.trycloudflare\.com') { $publicUrl = $Matches[0] }
    if (-not $publicUrl) { Start-Sleep -Seconds 1 }
}

if (-not $publicUrl) {
    Write-Host 'Tunnel did not start. Last tunnel output:' -ForegroundColor Red
    if (Test-Path $tunnelErr) { Get-Content $tunnelErr -Tail 20 }
    if (-not $tunnel.HasExited) { Stop-Process -Id $tunnel.Id -Force -ErrorAction SilentlyContinue }
    exit 1
}

# The public hostname can take a few seconds to appear in DNS; wait until the link actually answers.
$tunnelUp = $false
for ($i = 0; $i -lt 30 -and -not $tunnelUp; $i++) {
    try {
        $r = Invoke-WebRequest -Uri "$publicUrl/" -UseBasicParsing -TimeoutSec 5
        if ($r.StatusCode -eq 200) { $tunnelUp = $true }
    } catch { Start-Sleep -Seconds 1 }
}
if (-not $tunnelUp) {
    Write-Host "Tunnel URL was created but does not answer yet: $publicUrl" -ForegroundColor Yellow
    Write-Host 'It usually works within a minute - try opening it on the phone anyway.'
}

# QR codes and public links are built from the frontend URL, and the login cookie
# is marked Secure over https, so the backend must start with the tunnel URL.
$env:APP_FRONTEND_URL = $publicUrl
$env:APP_BASE_URL = $publicUrl

$database = if ($env:SCANSOS_DATABASE_URL) { 'Neon' } else { 'local file on this laptop' }
$redis = if ($env:SPRING_DATA_REDIS_URL) { 'Upstash Redis' } else { 'in-memory (limits reset on restart)' }
$email = if ($env:BREVO_API_KEY -and $env:BREVO_SENDER_EMAIL) { 'real emails through Brevo' } else { 'demo mode (code 0000)' }
$payment = if ($env:RAZORPAY_KEY_ID -and $env:RAZORPAY_KEY_SECRET) { 'Razorpay' } else { 'demo mode (unlocks for free)' }

Write-Host ''
Write-Host '============================================================' -ForegroundColor Yellow
Write-Host ' PHONE DEMO LINK (open this on your phone):' -ForegroundColor Green
Write-Host " $publicUrl" -ForegroundColor Green
Write-Host '============================================================' -ForegroundColor Yellow
Write-Host "Database : $database"
Write-Host "Redis    : $redis"
Write-Host "Email    : $email"
Write-Host "Payment  : $payment"
Write-Host ''
Write-Host 'How to test on the phone:'
Write-Host ' 1. Open the link above on your phone. Create a profile there (or log in).'
Write-Host ' 2. Pay the test Rs.99 if asked, then copy the public link / download the QR.'
Write-Host ' 3. Scan that QR with the phone camera -> public profile opens.'
Write-Host ' 4. Tap "Notify contacts" -> browser asks for location -> tap Allow.'
Write-Host '    The emergency contacts then get an email with a Google Maps link.'
Write-Host ''
Write-Host 'IMPORTANT: this link changes every run. After a restart, copy the new public'
Write-Host 'link and download a fresh QR - printed stickers from an earlier run will not open.'
Write-Host 'To stop: press Ctrl+C in this window, then Ctrl+C in the website window.'
Write-Host 'The tunnel stops automatically when this window exits.'
Write-Host ''

try {
    Set-Location $root
    & .\mvnw.cmd spring-boot:run '-Dspring-boot.run.profiles=local'
} finally {
    if (-not $tunnel.HasExited) { Stop-Process -Id $tunnel.Id -Force -ErrorAction SilentlyContinue }
    Remove-Item $tunnelOut, $tunnelErr -Force -ErrorAction SilentlyContinue
    Write-Host 'Tunnel stopped. Press Ctrl+C in the website window too, if it is still running.'
}
