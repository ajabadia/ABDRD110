@echo off
setlocal EnableDelayedExpansion
REM ============================================================
REM start.bat -- Servidor de desarrollo local para ABDRD110 WebUI
REM (ABDRD110 -- Roland D-110 / D-10 / D-20 Linear Arithmetic Synth)
REM
REM Uso: start.bat           (abre navegador en http://localhost:5361)
REM      start.bat nobrowser (solo levanta Vite en http://localhost:5361)
REM ============================================================

cd /d "%~dp0"

set "PORT=5361"
set "URL=http://localhost:%PORT%"
set "NO_BROWSER=0"
for %%A in (%*) do (
    if /I "%%~A"=="nobrowser" set "NO_BROWSER=1"
)

where node >nul 2>nul
if %ERRORLEVEL% neq 0 (
    if exist "%LOCALAPPDATA%\nvm\v24.21.0\node.exe" (
        set "PATH=%LOCALAPPDATA%\nvm\v24.21.0;%PATH%"
    ) else if exist "C:\Program Files\nodejs\node.exe" (
        set "PATH=C:\Program Files\nodejs;%PATH%"
    )
)

echo ============================================================
echo   ABDRD110 -- Roland D-110 / D-10 / D-20 Linear Arithmetic Synth
echo   Puerto: %PORT%
echo ============================================================

echo [1/3] Verificando y liberando puerto %PORT%...
powershell -NoProfile -Command "Get-NetTCPConnection -LocalPort %PORT% -ErrorAction SilentlyContinue | Select-Object -ExpandProperty OwningProcess -Unique | Where-Object { $_ -gt 4 } | ForEach-Object { taskkill /F /T /PID $_ }" >nul 2>&1

if not exist "WebUI\src\wasm\abdrd110_dsp.wasm" (
    echo [AVISO] No se encontro WebUI\src\wasm\abdrd110_dsp.wasm.
    echo         Ejecuta 'build.bat' o 'wasm\build_wasm.bat' para audio WASM real.
)

if "%NO_BROWSER%"=="1" (
    echo [2/3] Modo nobrowser: omitiendo apertura de navegador.
) else (
    echo [2/3] Abriendo navegador en %URL%...
    start "" "%URL%"
)

echo [3/3] Iniciando Vite Dev Server...
set "VITE_BIN="
if exist "node_modules\.bin\vite.cmd" set "VITE_BIN=node_modules\.bin\vite.cmd"
if not defined VITE_BIN if exist "..\node_modules\.bin\vite.cmd" set "VITE_BIN=..\node_modules\.bin\vite.cmd"
if not defined VITE_BIN (
    echo [ERROR] Dependencias workspace no enlazadas todavia en ABDRD110.
    echo         Ejecuta desde la raiz: cd D:\desarrollos\ABDSynths ^&^& pnpm install
    pause
    exit /b 1
)
call "!VITE_BIN!" --port %PORT%
exit /b %ERRORLEVEL%
