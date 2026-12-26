@echo off
chcp 65001 >nul
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo.
  echo  还没有装 Node.js。去 https://nodejs.org 下载 LTS 版，装好后再双击一次这个文件。
  echo.
  pause
  exit /b 1
)
if not exist node_modules (
  echo  第一次打开，正在准备，只需要等这一次……
  call npm install
  if errorlevel 1 (
    echo  准备没有成功，检查一下网络，再双击一次。
    pause
    exit /b 1
  )
)
echo  游戏会在浏览器里打开。玩的时候不要关这个窗口。
call npm run dev -- --open
pause
