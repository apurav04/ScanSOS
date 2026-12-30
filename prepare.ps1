# Used by start-scansos.ps1 and start-scansos-phone.ps1; you don't need to run this yourself.
# Finds Java and Node.js on this computer, and installs the website's packages the first time.
param([Parameter(Mandatory)][string]$Root)

function Test-Jdk($folder) {
    if (-not $folder -or -not (Test-Path "$folder\bin\javac.exe") -or -not (Test-Path "$folder\release")) { return $false }
    $version = Select-String -Path "$folder\release" -Pattern 'JAVA_VERSION="(\d+)' | Select-Object -First 1
    return $version -and [int]$version.Matches[0].Groups[1].Value -ge 17
}

$places = @(Get-ChildItem "$env:ProgramFiles\Eclipse Adoptium\jdk-17*" -Directory -ErrorAction SilentlyContinue |
    Sort-Object LastWriteTime -Descending | ForEach-Object FullName)
# Also check JDKs downloaded by IDEs (e.g. IntelliJ keeps them in ~/.jdks)
$places += Get-ChildItem "$env:USERPROFILE\.jdks\*" -Directory -ErrorAction SilentlyContinue | ForEach-Object FullName
$places += $env:JAVA_HOME
$java = Get-Command java -ErrorAction SilentlyContinue
if ($java) { $places += Split-Path (Split-Path $java.Source) }

$jdk = $places | Where-Object { Test-Jdk $_ } | Select-Object -First 1
if (-not $jdk) {
    Write-Host 'Java 17 was not found. Install the Java 17 JDK (see RUN.md), open a new PowerShell window and try again.' -ForegroundColor Red
    exit 1
}
$env:JAVA_HOME = $jdk

if (-not (Get-Command npm.cmd -ErrorAction SilentlyContinue)) {
    Write-Host 'Node.js was not found. Install it (see RUN.md), open a new PowerShell window and try again.' -ForegroundColor Red
    exit 1
}

if (-not (Test-Path "$Root\frontend\node_modules\vite")) {
    Write-Host 'First run here: installing the website packages. This happens only once.'
    Push-Location "$Root\frontend"
    & npm.cmd install
    $installed = $LASTEXITCODE -eq 0
    Pop-Location
    if (-not $installed) {
        Write-Host 'The website packages could not be installed. Check your internet connection and try again.' -ForegroundColor Red
        exit 1
    }
}
exit 0
