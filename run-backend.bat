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

set PHP_BIN=
for /d %%D in ("D:\laragon\bin\php\php-*") do (
    if exist "%%D\php.exe" set "PHP_BIN=%%D\php.exe"
)
if not defined PHP_BIN (
    for /d %%D in ("C:\laragon\bin\php\php-*") do (
        if exist "%%D\php.exe" set "PHP_BIN=%%D\php.exe"
    )
)
if not defined PHP_BIN (
    if exist "C:\php\php.exe" (
        set "PHP_BIN=C:\php\php.exe"
    ) else (
        set "PHP_BIN=php"
    )
)

echo Menggunakan PHP: %PHP_BIN%
"%PHP_BIN%" -S 127.0.0.1:5000 -t backend backend/index.php

pause
