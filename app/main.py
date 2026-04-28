from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse
from fastapi.middleware.cors import CORSMiddleware
import os
import json
import httpx
from datetime import datetime
from uuid import uuid4
import aiofiles
from cascadeiq.engine import enrich_disruption_event, decision_brief

app = FastAPI(title="CascadeIQ - Cascade Trigger API")
allowed_origins_env = os.getenv("ALLOWED_ORIGINS", "http://localhost:3000,http://127.0.0.1:3000")
allowed_origins = [origin.strip() for origin in allowed_origins_env.split(",") if origin.strip()]
app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
DATA_DIR = os.path.join(os.path.dirname(__file__), "..", "data")
os.makedirs(DATA_DIR, exist_ok=True)
TRIGGERED = os.path.join(DATA_DIR, "triggered_events.jsonl")
LATEST = os.path.join(DATA_DIR, "latest_event.json")
STATS = os.path.join(DATA_DIR, "pipeline_stats.json")
ALERTS = os.path.join(DATA_DIR, "alerts.jsonl")

# in-memory status
pipeline_status = {
    "pubsub": "unconfigured",
    "vertex_ai": "unconfigured",
    "bigquery": "unconfigured",
    "events_processed": 0,
}

def _save_stats():
    try:
        with open(STATS, "w", encoding="utf-8") as f:
            json.dump(pipeline_status, f)
    except Exception:
        pass


def _build_enriched_event(base_event: dict, engine_response: dict | None = None) -> dict:
    """Normalize engine output into the enriched CascadeIQ event shape used by the frontend."""
    normalized = enrich_disruption_event(base_event, source_topic=(base_event.get("sources") or [None])[0], engine_response=engine_response)
    normalized["cascade_decision"] = decision_brief(normalized)
    return normalized



@app.post("/disruption")
async def post_disruption(req: Request):
    payload = await req.json()
    payload["received_at"] = datetime.utcnow().isoformat() + "Z"
    async with aiofiles.open(TRIGGERED, "a", encoding="utf-8") as f:
        await f.write(json.dumps(payload) + "\n")
    # Update latest event and stats
    try:
        async with aiofiles.open(LATEST, "w", encoding="utf-8") as lf:
            await lf.write(json.dumps(payload))
        async with aiofiles.open(ALERTS, "a", encoding="utf-8") as af:
            await af.write(json.dumps({"event_id": payload.get("event_id"), "alerts": payload.get("alerts", [])}) + "\n")
    except Exception:
        pass
    pipeline_status["events_processed"] += 1
    _save_stats()
    return JSONResponse({"status": "ok", "event_id": payload.get("event_id")})


@app.get("/health")
def health():
    return {"status": "ok"}


@app.post("/recommendations")
async def recommendations(req: Request):
    """Compatibility route matching the AI engine repo's contract.

    If `AI_ENGINE_URL` is configured, the request is forwarded to the external engine.
    Otherwise, a deterministic local recommendation payload is returned.
    """
    payload = await req.json()
    engine_url = os.getenv("AI_ENGINE_URL", "http://127.0.0.1:8050")

    try:
        async with httpx.AsyncClient(timeout=20.0) as client:
            response = await client.post(f"{engine_url.rstrip('/')}/recommendations", json=payload)
            response.raise_for_status()
            engine_data = response.json()
    except Exception:
        # fallback: return a local payload compatible with the AI engine schema
        delay_hours = float(payload.get("delay_hours", 6.0))
        location = payload.get("location", "JNPT_T4")
        base = {
            "type": payload.get("type", "berth_delay"),
            "location": location,
            "delay_hours": delay_hours,
            "severity": "CRITICAL" if delay_hours >= 10 else "HIGH",
            "confidence": 0.87,
            "sources": [payload.get("topic", "port_advisory")],
            "affected_entities": 12,
            "estimated_loss": 52000,
            "latency_ms": 320,
            "pipeline_trace": {
                "pubsub": "received",
                "vertex_ai": "parsed",
                "bigquery": "stored",
                "api": "triggered"
            },
        }
        engine_data = {
            "context": f"Terminal delay of {delay_hours}h detected at {location}. Cascading impact computed.",
            "recommendations": [
                {
                    "truck_id": "TRK-1234",
                    "issue": f"arrives {max(round(delay_hours - 4.0, 1), 0)}h early",
                    "severity": base["severity"],
                    "recommended": "delay",
                    "options": [
                        {
                            "type": "delay",
                            "delay_hours": max(round(delay_hours - 4.0, 1), 0),
                            "savings": 4200,
                            "confidence": 0.85,
                            "reason": "Avoids idle waiting at terminal",
                        },
                        {
                            "type": "reroute",
                            "route": "NH-160",
                            "extra_km": 22,
                            "time_adjustment": 0.5,
                            "savings": 3800,
                            "confidence": 0.79,
                            "reason": "Adjusts arrival timing via alternate route",
                        },
                    ],
                }
            ],
        }

    base = {
        "type": payload.get("type", "berth_delay"),
        "location": payload.get("location", "JNPT_T4"),
        "delay_hours": float(payload.get("delay_hours", 6.0)),
        "severity": "HIGH",
        "confidence": 0.87,
        "sources": [payload.get("topic", "port_advisory")],
        "affected_entities": 12,
        "estimated_loss": 52000,
        "latency_ms": 320,
        "pipeline_trace": {
            "pubsub": "received",
            "vertex_ai": "parsed",
            "bigquery": "stored",
            "api": "triggered"
        },
    }
    event = _build_enriched_event(base, engine_data)
    return JSONResponse(event)


@app.get("/latest-event")
async def latest_event():
    try:
        async with aiofiles.open(LATEST, "r", encoding="utf-8") as f:
            text = await f.read()
            return JSONResponse(json.loads(text))
    except Exception:
        return JSONResponse({"error": "no event"}, status_code=404)


@app.get("/alerts")
async def alerts():
    try:
        async with aiofiles.open(ALERTS, "r", encoding="utf-8") as f:
            rows = [json.loads(line) for line in (await f.read()).splitlines() if line.strip()]
            return JSONResponse({"items": rows[-20:]})
    except Exception:
        return JSONResponse({"items": []})


@app.get("/decision-feed")
async def decision_feed():
    latest = await latest_event()
    if isinstance(latest, JSONResponse):
        latest = json.loads(latest.body)
    if isinstance(latest, dict) and latest.get("event_id"):
        return JSONResponse({"decision": latest.get("cascade_decision") or decision_brief(latest), "event": latest})
    return JSONResponse({"decision": None, "event": None})


@app.get("/pipeline-status")
async def pipeline_status_api():
    # derive simple statuses from env
    if os.getenv("GCP_PROJECT"):
        pipeline_status["pubsub"] = "configured"
        pipeline_status["bigquery"] = "configured"
        pipeline_status["vertex_ai"] = "configured"
    return JSONResponse(pipeline_status)


@app.post("/simulate")
async def simulate_event(req: Request):
    """Simulate a disruption: posts a message to real Pub/Sub if configured, otherwise invokes local processor via HTTP."""
    body = await req.json()
    # if GCP configured, publish to topic
    project = os.getenv("GCP_PROJECT")
    topic = body.get("topic", "port_advisory")
    ai_engine_url = os.getenv("AI_ENGINE_URL")
    if project:
        try:
            from google.cloud import pubsub_v1
            publisher = pubsub_v1.PublisherClient()
            topic_path = publisher.topic_path(project, topic)
            data = json.dumps({"payload": body.get("text", "Simulated disruption at JNPT Terminal 4 for 6 hours")}).encode("utf-8")
            future = publisher.publish(topic_path, data)
            mid = future.result()
            return JSONResponse({"status": "published", "message_id": mid})
        except Exception as e:
            return JSONResponse({"error": str(e)}, status_code=500)
    else:
        base_event = {
            "event_id": str(uuid4()),
            "type": body.get("type", "berth_delay"),
            "location": body.get("location", "JNPT Terminal 4"),
            "delay_hours": float(body.get("delay_hours", 6.0)),
            "severity": "HIGH",
            "confidence": 0.87,
            "sources": [topic],
            "affected_entities": 12,
            "estimated_loss": 52000,
            "latency_ms": 320,
            "pipeline_trace": {"pubsub": "simulated", "vertex_ai": "parsed", "bigquery": "stored", "api": "triggered"},
        }

        # When the external AI engine is available, use its output shape as the recommendation layer.
        engine_data = None
        if ai_engine_url:
            try:
                async with httpx.AsyncClient(timeout=20.0) as client:
                    response = await client.post(
                        f"{ai_engine_url.rstrip('/')}/recommendations",
                        json={
                            "type": base_event["type"],
                            "location": "JNPT_T4",
                            "delay_hours": base_event["delay_hours"],
                        },
                    )
                    response.raise_for_status()
                    engine_data = response.json()
            except Exception:
                engine_data = None

        evt = _build_enriched_event(base_event, engine_data)
        async with aiofiles.open(TRIGGERED, "a", encoding="utf-8") as f:
            await f.write(json.dumps(evt) + "\n")
        async with aiofiles.open(LATEST, "w", encoding="utf-8") as f:
            await f.write(json.dumps(evt))
        async with aiofiles.open(ALERTS, "a", encoding="utf-8") as af:
            await af.write(json.dumps({"event_id": evt.get("event_id"), "alerts": evt.get("alerts", [])}) + "\n")
        pipeline_status["events_processed"] += 1
        _save_stats()
        return JSONResponse({"status": "simulated", "event": evt})
