@echo off
echo Starting processor in a new window...
start "CascadeIQ Processor" cmd /k "call venv\Scripts\activate && python processor\processor.py"
echo Processor launched.
