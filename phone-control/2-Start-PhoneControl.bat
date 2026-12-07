@echo off
title Phone Control - Start
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0start-control.ps1"
pause
