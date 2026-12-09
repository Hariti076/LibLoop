@echo off
setlocal
cd /d "%~dp0"

echo ============================================
echo   LibLoop - Smart QR Library Circulation
echo ============================================

if not exist "backend\.venv\Scripts\python.exe" (
  echo Creating Python 3.12 virtual environment...
  py -3.12 -m venv backend\.venv
  if errorlevel 1 (
    echo Failed to create venv. Install Python 3.12 and retry.
    exit /b 1
  )
  backend\.venv\Scripts\python -m pip install --upgrade pip
  backend\.venv\Scripts\python -m pip install -r backend\requirements.txt
)

if not exist "frontend\node_modules" (
  echo Installing frontend dependencies...
  pushd frontend
  call npm install
  popd
)

if not exist "backend\.env" (
  copy /Y .env.example backend\.env >nul
)

echo Starting backend on http://127.0.0.1:8000 ...
start "LibLoop Backend" cmd /k "cd /d "%~dp0backend" && .venv\Scripts\python -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000"

timeout /t 3 /nobreak >nul

echo Starting frontend on http://127.0.0.1:5173 ...
start "LibLoop Frontend" cmd /k "cd /d "%~dp0frontend" && npm run dev -- --host 127.0.0.1 --port 5173"

echo.
echo LibLoop is launching:
echo   Frontend: http://127.0.0.1:5173
echo   Backend:  http://127.0.0.1:8000/api/health
echo   Docs:     http://127.0.0.1:8000/docs
echo.
echo Demo librarian: admin@libloop.demo / LibLoop@123
echo Demo student:   student@libloop.demo / Student@123
echo.
endlocal
