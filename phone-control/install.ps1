# scrcpy auto-installer for Windows 10/11
# Installs scrcpy (screen mirror + full control for Android) locally for the current user.

$ErrorActionPreference = "Stop"
$ProgressPreference = "SilentlyContinue"

$target = Join-Path $env:LOCALAPPDATA "scrcpy"
$repo = "Genymobile/scrcpy"

function Test-Command($name) {
    return [bool](Get-Command $name -ErrorAction SilentlyContinue)
}

Write-Host ""
Write-Host "=== Phone Control Setup (scrcpy) ===" -ForegroundColor Cyan
Write-Host ""

if (Test-Command "winget") {
    Write-Host "[1/2] Installing scrcpy via winget..."
    winget install -e --id Genymobile.scrcpy --accept-source-agreements --accept-package-agreements
    if ($LASTEXITCODE -ne 0) {
        Write-Host "winget install failed, falling back to direct download..." -ForegroundColor Yellow
    } else {
        Write-Host ""
        Write-Host "Done! scrcpy is installed." -ForegroundColor Green
        Write-Host "Now double-click '2-Start-PhoneControl.bat' to connect your phone." -ForegroundColor Green
        exit 0
    }
}

Write-Host "[1/2] Downloading latest scrcpy for Windows..."

$release = Invoke-RestMethod -Uri "https://api.github.com/repos/$repo/releases/latest" -UseBasicParsing
$asset = $release.assets | Where-Object { $_.name -match "^scrcpy-win64-.*\.zip$" } | Select-Object -First 1
if (-not $asset) { throw "Could not find a scrcpy-win64 asset in the latest release." }

$zip = Join-Path $env:TEMP $asset.name
Write-Host "Downloading $($asset.name) ..."
Invoke-WebRequest -Uri $asset.browser_download_url -OutFile $zip -UseBasicParsing

Write-Host "[2/2] Extracting to $target ..."
if (Test-Path $target) { Remove-Item $target -Recurse -Force }
Expand-Archive -Path $zip -DestinationPath $target -Force
Remove-Item $zip -Force

$scrcpyDir = Get-ChildItem $target -Directory | Select-Object -First 1
if ($scrcpyDir) { $target = $scrcpyDir.FullName }

$userPath = [Environment]::GetEnvironmentVariable("Path", "User")
if ($userPath -notlike "*$target*") {
    [Environment]::SetEnvironmentVariable("Path", "$userPath;$target", "User")
}

Write-Host ""
Write-Host "Done! scrcpy $($release.tag_name) installed at $target" -ForegroundColor Green
Write-Host "NOTE: Close and reopen any open window for PATH to refresh." -ForegroundColor Yellow
Write-Host "Now double-click '2-Start-PhoneControl.bat' to connect your phone." -ForegroundColor Green
