@echo off
node "%~dp0launch.mjs"
if errorlevel 1 (
  echo Agent Office requires Node.js 24.
  pause
)
