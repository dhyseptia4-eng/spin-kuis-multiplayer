@echo off
title Spin Kuis Multiplayer
echo ============================================
echo     Menjalankan Spin Kuis Multiplayer
echo ============================================
echo.

REM Periksa apakah Node.js sudah terinstal
where node >nul 2>nul
if %errorlevel% neq 0 (
    echo [ERROR] Node.js tidak ditemukan.
    echo Silakan install dari: https://nodejs.org/en/download
    echo Setelah terinstal, jalankan ulang file ini.
    pause
    exit /b
)

REM Jalankan instalasi dependensi (sekali saja cukup)
if not exist "node_modules" (
    echo Menginstal dependensi Node.js...
    npm install
)

REM Jalankan server
echo.
echo Menjalankan server...
node server.js

if %errorlevel% neq 0 (
    echo.
    echo [ERROR] Server gagal dijalankan!
    echo Pastikan semua file lengkap dan tidak ada error pada server.js
)

echo.
pause
