# Launcher for scrcpy: USB first, then WiFi (no cable needed afterwards)
$ErrorActionPreference = "Stop"

$localDir = Join-Path $env:LOCALAPPDATA "scrcpy"
$ipFile = Join-Path $localDir "last-ip.txt"

function Find-Tool($name) {
    $cmd = Get-Command $name -ErrorAction SilentlyContinue
    if ($cmd) { return $cmd.Source }
    if (Test-Path (Join-Path $localDir "$name.exe")) { return Join-Path $localDir "$name.exe" }
    $sub = Get-ChildItem $localDir -Recurse -Filter "$name.exe" -ErrorAction SilentlyContinue | Select-Object -First 1
    if ($sub) { return $sub.FullName }
    return $null
}

$scrcpy = Find-Tool "scrcpy"
$adb = Find-Tool "adb"

if (-not $scrcpy -or -not $adb) {
    Write-Host "scrcpy not found. Run '1-Install-PhoneControl.bat' first." -ForegroundColor Red
    pause
    exit 1
}

& $adb start-server | Out-Null

function Get-DeviceList {
    return (& $adb devices | Select-Object -Skip 1 | Where-Object { $_ -match "\tdevice$" }) -replace "\tdevice$", ""
}

function Get-PhoneIp {
    $route = & $adb shell ip route 2>$null | Select-Object -First 1
    if ($route -match "src (\d+\.\d+\.\d+\.\d+)") { return $Matches[1] }
    return $null
}

function Launch($serial) {
    Write-Host ""
    Write-Host "Starting scrcpy... (phone screen opens in a PC window)" -ForegroundColor Green
    Write-Host "Shortcuts: Ctrl+H=home  Ctrl+B=back  Ctrl+C=copy(phone->PC)  Ctrl+V=paste(PC->phone)  Ctrl+F=fullscreen  Ctrl+O=screen off" -ForegroundColor Yellow
    if ($serial) { & $scrcpy -s $serial --stay-awake } else { & $scrcpy --stay-awake }
    if ($LASTEXITCODE -ne 0) {
        Write-Host ""
        Write-Host "scrcpy stopped. Retrying without audio (no default audio device on this PC)..." -ForegroundColor Yellow
        if ($serial) { & $scrcpy -s $serial --stay-awake --no-audio } else { & $scrcpy --stay-awake --no-audio }
        if ($LASTEXITCODE -ne 0) {
            Write-Host ""
            Write-Host "Still failing. Retrying with software video decoding..." -ForegroundColor Yellow
            if ($serial) { & $scrcpy -s $serial --stay-awake --no-audio --video-codec=h264 } else { & $scrcpy --stay-awake --no-audio --video-codec=h264 }
        }
    }
}

Write-Host ""
Write-Host "=== Phone Control Launcher ===" -ForegroundColor Cyan
Write-Host ""
$devices = @(Get-DeviceList)
if ($devices.Count -gt 0) {
    Write-Host "Phone already connected via: $($devices -join ', ')"
    Launch $devices[0]
    exit 0
}

Write-Host "No phone connected. Choose an option:"
Write-Host "  [1] USB cable is plugged in (recommended first time)"
Write-Host "  [2] WiFi - first time setup (USB plugged in, phone on same WiFi as PC)"
Write-Host "  [3] WiFi - reconnect (after first-time setup, no cable)"
Write-Host "  [4] WiFi pair - Android 11+ (no cable, uses pairing code)"
$choice = Read-Host "Enter 1, 2, 3 or 4"

switch ($choice) {
    "1" {
        $devices = @(Get-DeviceList)
        if ($devices.Count -eq 0) {
            Write-Host "No USB device found. Enable 'USB debugging' in phone Developer options and allow the popup on the phone." -ForegroundColor Red
            pause
            exit 1
        }
        Launch $devices[0]
    }
    "2" {
        $devices = @(Get-DeviceList)
        if ($devices.Count -eq 0) {
            Write-Host "Plug the USB cable in first (one time only for WiFi setup)." -ForegroundColor Red
            pause
            exit 1
        }
        $serial = $devices[0]
        $ip = Get-PhoneIp
        if (-not $ip) { $ip = Read-Host "Could not auto-detect. Type phone IP (Settings > About phone > IP address)" }
        Write-Host "Enabling WiFi mode on the phone..."
        & $adb -s $serial tcpip 5555 | Out-Null
        Start-Sleep -Seconds 2
        Write-Host "Connecting to $ip ..."
        & $adb connect "${ip}:5555"
        Start-Sleep -Seconds 1
        Set-Content -Path $ipFile -Value $ip -Encoding ASCII
        Launch "${ip}:5555"
    }
    "3" {
        $ip = $null
        if (Test-Path $ipFile) { $ip = (Get-Content $ipFile -ErrorAction SilentlyContinue | Select-Object -First 1) }
        if (-not $ip) { $ip = Read-Host "Type phone IP address" }
        Write-Host "Connecting to $ip ..."
        & $adb connect "${ip}:5555"
        Start-Sleep -Seconds 1
        Launch "${ip}:5555"
    }
    "4" {
        Write-Host "On the phone: Settings > Developer options > Wireless debugging > 'Pair device with pairing code'."
        $pairAddr = Read-Host "Type the 'IP address and port' shown under Pair device with pairing code (e.g. 192.168.0.105:37845)"
        $code = Read-Host "Type the 6-digit WiFi pairing code"
        & $adb pair $pairAddr $code
        $addr = Read-Host "Type the 'IP address and port' shown at the top of Wireless debugging (e.g. 192.168.0.105:43517)"
        & $adb connect $addr
        Set-Content -Path $ipFile -Value (($addr -split ":")[0]) -Encoding ASCII
        Launch $addr
    }
    default {
        Write-Host "Invalid choice." -ForegroundColor Red
        pause
        exit 1
    }
}
