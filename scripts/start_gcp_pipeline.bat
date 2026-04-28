@echo off
echo Starting GCP pipeline subscriber (processor) in a new window...
set /P PROJECT=Enter GCP project ID: 
set /P SUBS=Enter subscription name: 
set /P DATASET=Enter BigQuery dataset: 
set /P TABLE=Enter BigQuery table: 
set /P CASCADE=Enter Cascade API URL (or leave blank): 
start "GCP Pipeline" cmd /k "call venv\Scripts\activate && python gcp\processor_gcp.py --project %PROJECT% --subscription %SUBS% --dataset %DATASET% --table %TABLE% --cascade_url %CASCADE%"
