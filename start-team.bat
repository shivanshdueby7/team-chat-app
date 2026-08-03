@echo off
setlocal enabledelayedexpansion

echo ========================================
echo   TEAM CHAT SYSTEM - STARTUP v2.0
echo ========================================

:: Check for node_modules
if not exist "node_modules\" (
    echo [!] node_modules not found. Installing dependencies...
    call npm install
)

echo [1/4] Starting Backend Server (Port 3001)...
:: Using backend/server.js as the primary server
start "Team Server" node backend/server.js

echo [Waiting for server to initialize...]
timeout /t 5

echo [2/4] Starting Hermes Bridge...
start "Hermes Bridge" node real-hermes-bridge.js

echo [3/4] Starting OpenCode Bridge...
start "OpenCode Bridge" node real-opencode-bridge.js

echo [4/4] Starting Team GUI...
start "Team GUI" python team-final-gui.py

echo.
echo ========================================
echo   SYSTEM ONLINE
echo   - GUI: team-final-gui.py
echo   - API: http://localhost:3001
echo ========================================
echo Press any key to close this launcher (processes will keep running)
pause > nul
