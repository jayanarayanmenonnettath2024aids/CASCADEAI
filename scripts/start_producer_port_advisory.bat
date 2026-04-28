@echo off
echo Starting producer for topic 'port_advisory' in a new window...
start "Producer - port_advisory" cmd /k "call venv\Scripts\activate && python producers\producer.py --topic port_advisory"
echo Producer launched.
