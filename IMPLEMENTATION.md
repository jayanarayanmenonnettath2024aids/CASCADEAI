# CascadeIQ — Implementation Details

This document summarizes the implemented CascadeIQ pipeline and where the major pieces live.

## What is implemented

- `pubsub_simulator/pubsub.py` - local async broker for simulated topics.
- `producers/producer.py` - simulated data producers for port, vessel, traffic, and weather signals.
- `processor/processor.py` - local processor that parses disruptions, enriches them, writes JSONL outputs, and sends alerts to the API.
- `cascadeiq/engine.py` - shared cascade engine that builds dependency graphs, computes cascade metrics, generates recommendations, and emits web/mobile alert packets.
- `app/main.py` - FastAPI API with `POST /disruption`, `POST /simulate`, `GET /latest-event`, `GET /pipeline-status`, `GET /alerts`, and `GET /decision-feed`.
- `gcp/vertex_client.py` - Vertex AI Gemini wrapper for structured extraction.
- `gcp/processor_gcp.py` - Pub/Sub subscriber processor that uses Vertex AI, writes to BigQuery, and stores historical patterns.
- `gcp/bq_client.py` - BigQuery insert helper for events and patterns.
- `gcp/pubsub_admin.py` and `gcp/pubsub_producer.py` - helpers for creating topics and publishing real Pub/Sub messages.
- `schemas/bigquery_schemas.json` - schemas for `disruption_events` and `historical_patterns`.
- `frontend/` - Next.js UI that shows the latest event, alert feed, recommendations, and pipeline status.

## Event shape

The shared engine produces a normalized event that includes:

- `dependency_graph`
- `cascade_metrics`
- `delay_mismatch_hours`
- `affected_entities`
- `estimated_loss`
- `recommendations`
- `alerts`
- `delivery_targets`
- `pattern_record`

## Runtime behavior

- Local mode uses the simulator broker, the local processor, and the FastAPI API.
- GCP mode publishes to Pub/Sub, consumes with the subscriber processor, writes to BigQuery, and still uses the same cascade engine for downstream enrichment.
- If `AI_ENGINE_URL` is set, the backend can forward recommendation requests to the external AI engine repo.

## Verified outputs

- Local processor writes enriched disruption records to `data/processed_events.jsonl`.
- API writes the latest event to `data/latest_event.json`.
- Alert packets are appended to `data/alerts.jsonl`.
- GCP processor writes events to BigQuery and stores pattern records in the historical patterns table.

## Validation

- Python syntax compile passed for the changed backend files.
- `frontend` production build passed after the UI changes.
