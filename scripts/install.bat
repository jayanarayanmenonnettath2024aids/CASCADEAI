@echo off
echo Creating virtual environment and installing requirements...
python -m venv venv
call venv\Scripts\activate
pip install --upgrade pip
pip install -r requirements.txt
echo Installation complete.
pause
