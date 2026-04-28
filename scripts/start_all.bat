@echo off
echo Running full pipeline: install (if needed) + FastAPI + processor + producer
echo If venv does not exist, run install.bat first. Starting components...
start "Install (optional)" cmd /k "if not exist venv\Scripts\activate (call scripts\install.bat) else echo venv exists"
call scripts\start_fastapi.bat
call scripts\start_processor.bat
call scripts\start_producer_port_advisory.bat
echo All start commands issued.
