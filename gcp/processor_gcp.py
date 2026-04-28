import argparse
import base64
import json
import os
from uuid import uuid4
from datetime import datetime
from google.cloud import pubsub_v1
from gcp.vertex_client import parse_with_gemini
from gcp.bq_client import BigQueryClient
from cascadeiq.engine import enrich_disruption_event, decision_brief
import requests


def callback(message: pubsub_v1.subscriber.message.Message, project, dataset, table, cascade_url=None):
    print(f"Received message: {message.message_id}")
    try:
        payload = message.data.decode("utf-8")
        data = json.loads(payload)
    except Exception:
        data = {"text": message.data.decode("utf-8")}

    text = data.get("payload") or data.get("text") or str(data)
    import time
    start_ts = time.time()

    # Call Vertex AI to parse text
    parsed = {}
    vertex_status = "ok"
    try:
        parsed = parse_with_gemini(text, project)
    except Exception as e:
        print(f"Vertex AI call failed: {e}")
        parsed = {"type": "unknown", "location": None, "delay_hours": None, "confidence": 0.0}
        vertex_status = "failed"

    latency_ms = int((time.time() - start_ts) * 1000)
    base_event = {
        "event_id": str(uuid4()),
        "type": parsed.get("type", "unknown"),
        "location": parsed.get("location", "unknown"),
        "delay_hours": parsed.get("delay_hours"),
        "timestamp": datetime.utcnow().isoformat() + "Z",
        "severity": parsed.get("severity") or ("HIGH" if (parsed.get("delay_hours") or 0) > 6 else "MEDIUM"),
        "confidence": float(parsed.get("confidence", 0.0)) or 0.55,
        "sources": [message.attributes.get("source", "pubsub")] if message.attributes else ["pubsub"],
        "latency_ms": latency_ms,
    }

    if parsed.get("weather"):
        base_event["weather"] = parsed.get("weather")
    if parsed.get("traffic_level"):
        base_event["traffic_level"] = parsed.get("traffic_level")

    event = enrich_disruption_event(base_event, source_topic=(message.attributes or {}).get("source"), engine_response=None)
    event["pipeline_trace"]["pubsub"] = f"received:{message.message_id}"
    event["pipeline_trace"]["vertex_ai"] = vertex_status
    event["cascade_decision"] = decision_brief(event)

    # Insert into BigQuery
    bq = BigQueryClient(project)
    try:
        bq.insert_event(dataset, table, event)
        event["pipeline_trace"]["bigquery"] = "stored"
        try:
            bq.insert_pattern(dataset, "historical_patterns", event.get("pattern_record", {}))
        except Exception as pattern_error:
            print(f"BigQuery pattern insert failed: {pattern_error}")
    except Exception as e:
        print(f"BigQuery insert failed: {e}")
        event["pipeline_trace"]["bigquery"] = f"failed:{e}"

    # Post to cascade API if provided
    if cascade_url:
        try:
            requests.post(cascade_url, json=event, timeout=5)
            event["pipeline_trace"]["api"] = "triggered"
        except Exception as e:
            print(f"Cascade API call failed: {e}")
            event["pipeline_trace"]["api"] = f"failed:{e}"

    message.ack()


def subscribe_loop(project: str, subscription: str, dataset: str, table: str, cascade_url: str = None):
    subscriber = pubsub_v1.SubscriberClient()
    sub_path = subscriber.subscription_path(project, subscription)
    print(f"Listening on {sub_path}")
    streaming_pull_future = subscriber.subscribe(sub_path, callback=lambda msg: callback(msg, project, dataset, table, cascade_url))
    try:
        streaming_pull_future.result()
    except KeyboardInterrupt:
        streaming_pull_future.cancel()


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--project', required=True)
    parser.add_argument('--subscription', required=True)
    parser.add_argument('--dataset', required=True)
    parser.add_argument('--table', required=True)
    parser.add_argument('--cascade_url', required=False)
    args = parser.parse_args()
    subscribe_loop(args.project, args.subscription, args.dataset, args.table, args.cascade_url)
