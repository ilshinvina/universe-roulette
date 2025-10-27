@echo off
chcp 65001 > nul
title 🎰 Universe Roulette - 개발 서버

cd /d D:\xyz\universe-roulette

echo.
echo ====================================
echo 🎰 Universe Roulette 개발 서버 시작
echo ====================================
echo.

REM 새 창에서 Backend 실행
start "Backend Server" cmd /k "cd /d D:\xyz\universe-roulette\backend && npm run dev"

timeout /t 3 /nobreak > nul

REM 새 창에서 Frontend 실행
start "Frontend Server" cmd /k "cd /d D:\xyz\universe-roulette\frontend && npm start"

echo.
echo ✅ 서버 시작 완료!
echo.
echo 🌐 Backend:  http://localhost:6001
echo 🎨 Frontend: http://localhost:3000
echo.
echo 💡 서버를 종료하려면 각 창을 닫으세요.
echo.

pause
