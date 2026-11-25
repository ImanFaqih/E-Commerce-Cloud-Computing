@echo off
title TokoKu E-Commerce Cloud Runner
echo ========================================================
echo   MENJALANKAN TOKOKU FOOD E-COMMERCE (FULL-STACK)
echo   Pastikan Laragon sudah dalam keadaan START ALL!
echo ========================================================
echo.

echo [1/2] Menjalankan Server Backend PHP (Port 5000)...
start "TokoKu PHP Backend API (Port 5000)" cmd /k "run-backend.bat"

timeout /t 2 >nul

echo [2/2] Menjalankan Frontend React Vite (Port 5173)...
cd frontend
npm run dev
pause
