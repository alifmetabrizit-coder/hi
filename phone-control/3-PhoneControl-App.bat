@echo off
title Phone Control App
setlocal
set "OUT=%LOCALAPPDATA%\scrcpy\PhoneControl.exe"
if exist "%OUT%" goto run

set "CSC=%WINDIR%\Microsoft.NET\Framework64\v4.0.30319\csc.exe"
if not exist "%CSC%" set "CSC=%WINDIR%\Microsoft.NET\Framework\v4.0.30319\csc.exe"
if not exist "%CSC%" (
    echo .NET Framework compiler not found on this PC.
    pause
    exit /b 1
)
if not exist "%LOCALAPPDATA%\scrcpy" mkdir "%LOCALAPPDATA%\scrcpy"

echo Compiling Phone Control app (one time only^)...
"%CSC%" /nologo /target:winexe /out:"%OUT%" /r:System.Windows.Forms.dll /r:System.Drawing.dll "%~dp0PhoneControlApp.cs"
if errorlevel 1 (
    echo Compilation failed.
    pause
    exit /b 1
)

:run
start "" "%OUT%"
endlocal
