@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo === HydroFit: cai dat moi truong ===
where node >nul 2>nul
if errorlevel 1 (
  echo [!] Chua co Node.js. Tai ban LTS tai https://nodejs.org roi chay lai file nay.
  pause & exit /b 1
)
for /f "delims=" %%v in ('node -v') do echo Node.js %%v
call npm install
if errorlevel 1 ( echo [!] npm install loi. & pause & exit /b 1 )
where git >nul 2>nul
if errorlevel 1 (
  echo [i] Chua co Git - can de dua len GitHub: https://git-scm.com/download/win
) else (
  if not exist ".git" (
    git init -b main >nul
    git add . >nul
    git commit -m "HydroFit v3: khoi tao du an" >nul 2>nul && echo Da tao kho git va commit dau tien.
  )
)
where claude >nul 2>nul
if errorlevel 1 (
  echo [i] Chua co Claude Code. Cai: npm install -g @anthropic-ai/claude-code
)
echo.
echo Xong! Chay test.cmd de kiem tra, dev.cmd de mo app.
pause
