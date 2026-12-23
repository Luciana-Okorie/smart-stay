@echo off
cd /d "%~dp0"
if not exist ".venv\Scripts\python.exe" (
  where py >nul 2>&1
  if errorlevel 1 (python -m venv .venv) else (py -3 -m venv .venv)
)
set "PY=.venv\Scripts\python.exe"
if exist "packages\django-*.whl" (
  "%PY%" -m pip install --no-index --find-links=packages -r requirements.txt || goto fail
) else (
  "%PY%" -m pip install -r requirements.txt || goto fail
)
"%PY%" manage.py migrate || goto fail
"%PY%" manage.py seed || goto fail
echo Open http://127.0.0.1:8000 in your browser
"%PY%" manage.py runserver 127.0.0.1:8000
:fail
pause
