@echo off
cd /d "%~dp0"
echo Create your private local admin login. Use an email address for the username.
echo Enter the same email when asked for email address.
".venv\Scripts\python.exe" manage.py createsuperuser
echo Sign in at http://127.0.0.1:8000/admin/ then open http://127.0.0.1:8000/ and refresh.
pause
