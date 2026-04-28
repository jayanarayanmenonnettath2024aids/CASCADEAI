import asyncio
import json
import os
from datetime import datetime
from uuid import uuid4
from pubsub_simulator.pubsub import broker
from processor.mock_gemini import parse_advisory
import aiofiles
import httpx
import time
import random
from cascadeiq.engine import enrich_disruption_event, decision_brief

DATA_DIR = os.path.join(os.path.dirname(__file__), "..", "data")
os.makedirs(DATA_DIR, exist_ok=True)


async def write_jsonl(path: str, obj: dict):
    async with aiofiles.open(path, "a", encoding="utf-8") as f:
        await f.write(json.dumps(obj) + "\n")


async def handle_port_advisory(message: dict):
    start_ts = time.time()
    raw_path = os.path.join(DATA_DIR, "raw_events.jsonl")
    await write_jsonl(raw_path, message)

    payload = message.get("payload")
    parsed = parse_advisory(payload)

    delay = parsed.get("delay_hours") or 0
    t = payload.lower()
    parsed.setdefault("weather", "storm" if any(token in t for token in ["storm", "weather", "fog"]) else None)
    parsed.setdefault("traffic_level", "high" if any(token in t for token in ["traffic", "gate", "road"]) else None)

    base_event = {
        "event_id": str(uuid4()),
        "type": parsed.get("type"),
        "location": parsed.get("location"),
        "delay_hours": parsed.get("delay_hours"),
        "timestamp": datetime.utcnow().isoformat() + "Z",
        "severity": parsed.get("severity", "MEDIUM"),
        "confidence": float(parsed.get("confidence") or 0.55),
        "sources": [message.get("topic")],
    }

    latency_ms = int((time.time() - start_ts) * 1000)
    base_event["latency_ms"] = latency_ms
    enriched = enrich_disruption_event(base_event, source_topic=message.get("topic"))
    enriched["cascade_decision"] = decision_brief(enriched)

    processed_path = os.path.join(DATA_DIR, "processed_events.jsonl")
    await write_jsonl(processed_path, enriched)

    # trigger Cascade API if configured
    cascade_url = os.getenv("CASCADE_API_URL", "http://localhost:8000/disruption")
    try:
        async with httpx.AsyncClient(timeout=5.0) as client:
            r = await client.post(cascade_url, json=enriched)
            if r.status_code == 200:
                enriched["pipeline_trace"]["api"] = "triggered"
                print(f"Triggered cascade for event {enriched['event_id']}")
    except Exception as e:
        print(f"Could not call cascade API: {e}")

    enriched["pipeline_trace"]["bigquery"] = "stored(simulated)"
    await write_jsonl(processed_path, {"updated_trace_for": enriched["event_id"], "pipeline_trace": enriched["pipeline_trace"]})
    alerts_path = os.path.join(DATA_DIR, "alerts.jsonl")
    await write_jsonl(alerts_path, {"event_id": enriched["event_id"], "alerts": enriched.get("alerts", [])})


async def handle_generic(message: dict):
    # store raw and do simple heuristics
    raw_path = os.path.join(DATA_DIR, "raw_events.jsonl")
    await write_jsonl(raw_path, message)

    payload = message.get("payload")
    # if JSON-like payload, try to create an event
    try:
        parsed_payload = json.loads(payload)
    except Exception:
        parsed_payload = {"text": payload}

    event = {
        "event_id": str(uuid4()),
        "type": "vessel_update" if message.get("topic") == "vessel_updates" else "alert",
        "location": parsed_payload.get("location") or parsed_payload.get("terminal") or "unknown",
        "delay_hours": None,
        "timestamp": datetime.utcnow().isoformat() + "Z",
        "severity": "LOW",
        "confidence": 0.4,
        "sources": [message.get("topic")],
        "meta": {"source_topic": message.get("topic"), "raw": parsed_payload}
    }

    event = enrich_disruption_event(event, source_topic=message.get("topic"))
    processed_path = os.path.join(DATA_DIR, "processed_events.jsonl")
    await write_jsonl(processed_path, event)


async def main():
    print("Processor starting, subscribing to topics...")
    broker.create_topic("port_advisory")
    broker.create_topic("vessel_updates")
    broker.create_topic("traffic_alerts")
    broker.create_topic("weather_alerts")

    broker.subscribe("port_advisory", handle_port_advisory)
    broker.subscribe("vessel_updates", handle_generic)
    broker.subscribe("traffic_alerts", handle_generic)
    broker.subscribe("weather_alerts", handle_generic)

    # keep running
    while True:
        await asyncio.sleep(1)


if __name__ == '__main__':
    try:
        asyncio.run(main())
    except KeyboardInterrupt:
        print("processor stopped")
