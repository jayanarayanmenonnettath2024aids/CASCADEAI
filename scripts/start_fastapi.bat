@echo off
echo Starting CascadeIQ FastAPI server in a new window...
start "CascadeIQ FastAPI" cmd /k "call venv\Scripts\activate && uvicorn app.main:app --reload --port 8000"
echo FastAPI launched.
