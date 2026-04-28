# CascadeIQ — Real-time Disruption Pipeline

This repository provides a lightweight, hackathon-ready pipeline that simulates Pub/Sub ingestion, runs a shared cascade engine, and exposes a FastAPI trigger endpoint with alerts and decision feeds.

Components:
- Pub/Sub simulator: `pubsub_simulator/broker`
- Producers: `producers/producer.py` (simulate topics)
- Processor: `processor/processor.py` (consumes, parses, produces enriched events)
- FastAPI trigger: `app/main.py` (POST /disruption, GET /alerts, GET /decision-feed)
- Mock Gemini parser: `processor/mock_gemini.py`

Quick start (run locally, simulated):

1. Create a virtualenv and install:

```bash
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
```

2. Start the FastAPI server:

```bash
uvicorn app.main:app --reload
```

3. In separate terminals, start the processor and one or more producers. Example:

Terminal A (processor):
```bash
python processor/processor.py
```

Terminal B (producer):
```bash
python producers/producer.py --topic port_advisory
```

Repeat producer for other topics: `vessel_updates`, `traffic_alerts`, `weather_alerts`.

Outputs are written to `data/`:
- `raw_events.jsonl` — raw ingested messages
- `processed_events.jsonl` — normalized disruption events
- `triggered_events.jsonl` — events received by the Cascade API
- `alerts.jsonl` — alert packets for web/mobile delivery

GCP mode (optional):

1. Configure GCP credentials:

```bash
gcloud init
gcloud auth application-default login
setx GCP_PROJECT "your-project-id"
```

2. Install GCP deps (from venv):

```powershell
call scripts\install_gcp.bat
```

3. Start GCP producer / pipeline using the helper scripts in `scripts/`.

Frontend demo:

1. Install Node and run the frontend (from `frontend` folder):

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:3000` and use the "Simulate Disruption" button to trigger the flow.

External repo integration mode:

- Frontend repo: `Cascade-web` from [KungumapriyaaMKP/Cascade-web](https://github.com/KungumapriyaaMKP/Cascade-web)
- AI engine repo: [Jayanth7375/casecase-ai-work](https://github.com/Jayanth7375/casecase-ai-work)

How to connect them:

1. Run the AI engine repo on port `8050` using its `start.bat` or `uvicorn api:app --port 8050`.
2. Set `AI_ENGINE_URL=http://127.0.0.1:8050` for this backend.
3. Set `NEXT_PUBLIC_API_BASE_URL=http://127.0.0.1:8000` for the frontend.
4. The backend will forward `POST /recommendations` to the AI engine and return the enriched event shape used by the UI.

Notes:
- This uses a local simulator rather than real Google Cloud Pub/Sub / Dataflow / Vertex AI. Adapters can call real GCP services if credentials are available.
- The shared cascade engine now computes dependency graphs, delay mismatch, estimated loss, recommendations, and alert packets consistently across the local and GCP processors.
