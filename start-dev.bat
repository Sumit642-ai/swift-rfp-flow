@echo off
echo ================================================
echo RIFTO - RFP Automation Platform
echo Starting Backend and Frontend Services
echo ================================================
echo.

REM Check if Python is installed
python --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ERROR: Python is not installed or not in PATH
    echo Please install Python 3.9+ from https://www.python.org/
    pause
    exit /b 1
)

REM Check if Node.js is installed
node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ERROR: Node.js is not installed or not in PATH
    echo Please install Node.js from https://nodejs.org/
    pause
    exit /b 1
)

echo [1/4] Checking backend dependencies...
cd backend
if not exist "venv\" (
    echo Creating Python virtual environment...
    python -m venv venv
)

echo Activating virtual environment...
call venv\Scripts\activate.bat

echo Installing Python dependencies...
pip install -r requirements.txt --quiet

echo.
echo [2/4] Starting FastAPI backend server...
start "RIFTO Backend" cmd /k "cd /d %cd% && venv\Scripts\activate.bat && uvicorn main:app --reload --host 0.0.0.0 --port 8000"

cd ..

echo.
echo [3/4] Installing frontend dependencies...
call npm install

echo.
echo [4/4] Starting React frontend...
start "RIFTO Frontend" cmd /k "npm run dev"

echo.
echo ================================================
echo Services Started Successfully!
echo ================================================
echo.
echo Backend API:  http://localhost:8000
echo API Docs:     http://localhost:8000/docs
echo Frontend:     http://localhost:5173
echo.
echo Press any key to stop all services...
pause >nul

echo.
echo Stopping services...
taskkill /FI "WindowTitle eq RIFTO Backend*" /T /F >nul 2>&1
taskkill /FI "WindowTitle eq RIFTO Frontend*" /T /F >nul 2>&1

echo Services stopped.
pause
