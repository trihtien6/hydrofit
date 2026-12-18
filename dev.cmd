@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo Mo HydroFit tai http://localhost:5173  (Ctrl+C de dung)
start "" http://localhost:5173
call npm run dev
