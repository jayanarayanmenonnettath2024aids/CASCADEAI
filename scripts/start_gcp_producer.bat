@echo off
echo Starting GCP Pub/Sub producer in a new window...
set /P PROJECT=Enter GCP project ID: 
start "GCP Producer" cmd /k "call venv\Scripts\activate && python gcp\pubsub_producer.py --project %PROJECT% --topic port_advisory"
