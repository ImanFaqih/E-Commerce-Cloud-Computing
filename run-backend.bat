@echo off
title TokoKu E-Commerce PHP Backend Server (Port 5000)
echo ========================================================
echo   MENJALANKAN PHP REST API SERVER TOKOKU CLOUD
echo   Database: MySQL tokoku_db (Laragon)
echo   Endpoint: http://localhost:5000
echo ========================================================
echo.
echo Pastikan MySQL di Laragon sudah dalam keadaan START!
echo Tekan Ctrl+C untuk menghentikan server kapan saja.
echo.

if exist "D:\laragon\bin\php\php-8.1.10-Win32-vs16-x64\php.exe" (
    "D:\laragon\bin\php\php-8.1.10-Win32-vs16-x64\php.exe" -S 127.0.0.1:5000 -t backend
) else (
    php -S 127.0.0.1:5000 -t backend
)

pause
