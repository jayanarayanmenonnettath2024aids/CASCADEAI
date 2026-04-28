@echo off
echo Installing Google Cloud Python libraries...
call venv\Scripts\activate
pip install --upgrade pip
pip install -r requirements.txt
echo GCP libraries installed.
pause
