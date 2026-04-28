from __future__ import annotations

from collections import deque
from copy import deepcopy
from datetime import datetime
from typing import Any, Dict, Iterable, List
from uuid import uuid4
import math
import os

LOCATION_ALIAS_MAP = {
    "jnpt": "JNPT Terminal 4",
    "jnpt terminal 4": "JNPT Terminal 4",
    "terminal 4": "JNPT Terminal 4",
    "la port": "Los Angeles Port",
    "los angeles port": "Los Angeles Port",
    "port of oakland": "Port of Oakland",
    "singapore port": "Singapore Port",
}

BASE_SUPPLY_CHAIN_GRAPH = {
    "JNPT Terminal 4": ["JNPT Gate Complex", "Mumbai Truck Corridor", "Rail Yard"],
    "JNPT Gate Complex": ["Regional Trucking Fleet"],
    "Mumbai Truck Corridor": ["Regional Distribution Center"],
    "Rail Yard": ["Inland Container Depot"],
    "Regional Trucking Fleet": ["Regional Distribution Center"],
    "Regional Distribution Center": ["Retail Fulfillment Network"],
    "Los Angeles Port": ["LA Gate Operations", "Pacific Truck Corridor"],
    "Port of Oakland": ["Bay Area Truck Corridor", "Inland Warehouses"],
    "Singapore Port": ["Singapore Gate Operations", "Regional Feeder Network"],
    "LA Gate Operations": ["Pacific Truck Corridor"],
    "Pacific Truck Corridor": ["West Coast Distribution"],
    "Bay Area Truck Corridor": ["West Coast Distribution"],
    "Inland Warehouses": ["Retail Fulfillment Network"],
    "Singapore Gate Operations": ["Regional Feeder Network"],
    "Regional Feeder Network": ["ASEAN Distribution Network"],
    "West Coast Distribution": ["Retail Fulfillment Network"],
    "ASEAN Distribution Network": ["Retail Fulfillment Network"],
    "Retail Fulfillment Network": [],
    "Inland Container Depot": ["Retail Fulfillment Network"],
}

LOCATION_SLA_HOURS = {
    "JNPT Terminal 4": 2.5,
    "Los Angeles Port": 4.0,
    "Port of Oakland": 3.5,
    "Singapore Port": 3.0,
}

DEFAULT_DOWNSTREAM_NODES = ["Regional Distribution Center", "Retail Fulfillment Network"]


def normalize_location(location: str | None) -> str:
    if not location:
        return "Unknown Location"
    key = str(location).strip().lower()
    return LOCATION_ALIAS_MAP.get(key, str(location).strip())


def _graph_for_location(location: str) -> Dict[str, List[str]]:
    normalized = normalize_location(location)
    graph = deepcopy(BASE_SUPPLY_CHAIN_GRAPH)
    if normalized not in graph:
        graph[normalized] = DEFAULT_DOWNSTREAM_NODES[:]
    return graph


def build_dependency_graph(event: Dict[str, Any], source_topic: str | None = None) -> Dict[str, Any]:
    location = normalize_location(event.get("location"))
    graph = _graph_for_location(location)
    severity = str(event.get("severity") or "MEDIUM")

    adjacency = graph
    downstream: List[str] = []
    edges: List[Dict[str, str]] = []
    queue: deque[tuple[str, int]] = deque([(location, 0)])
    visited = {location}
    max_depth = 0

    while queue:
        current, depth = queue.popleft()
        max_depth = max(max_depth, depth)
        for child in adjacency.get(current, []):
            edges.append({"from": current, "to": child})
            if child not in visited:
                visited.add(child)
                downstream.append(child)
                queue.append((child, depth + 1))

    if source_topic and source_topic not in visited:
        downstream.append(source_topic)
        visited.add(source_topic)

    nodes = [
        {"id": "incident", "label": event.get("type", "disruption"), "kind": "incident"},
        {"id": location, "label": location, "kind": "source"},
    ]
    nodes.extend({"id": node, "label": node, "kind": "downstream"} for node in downstream)

    return {
        "location": location,
        "severity": severity,
        "nodes": nodes,
        "edges": edges,
        "downstream_nodes": downstream,
        "critical_path_depth": max_depth,
        "source_topic": source_topic or (event.get("sources") or [None])[0],
    }


def compute_cascade_metrics(event: Dict[str, Any], dependency_graph: Dict[str, Any]) -> Dict[str, Any]:
    location = dependency_graph.get("location") or normalize_location(event.get("location"))
    delay_hours = float(event.get("delay_hours") or 0.0)
    severity = str(event.get("severity") or "MEDIUM").upper()
    downstream_nodes = dependency_graph.get("downstream_nodes") or []
    baseline = LOCATION_SLA_HOURS.get(location, 3.0)
    delay_mismatch_hours = round(max(delay_hours - baseline, 0.0), 2)

    severity_multiplier = {
        "LOW": 0.8,
        "MEDIUM": 1.0,
        "HIGH": 1.25,
        "CRITICAL": 1.6,
    }.get(severity, 1.0)

    affected_entities = int(event.get("affected_entities") or max(8, len(downstream_nodes) * 4 + math.ceil(delay_hours * 2)))
    estimated_loss = int(event.get("estimated_loss") or max(2500, (delay_hours + delay_mismatch_hours + 1) * affected_entities * 640 * severity_multiplier))
    propagation_score = round(min(0.99, 0.35 + (len(downstream_nodes) * 0.08) + (delay_mismatch_hours * 0.05) + (0.12 if severity in {"HIGH", "CRITICAL"} else 0.0)), 2)
    confidence = float(event.get("confidence") or 0.0)
    if confidence <= 0:
        confidence = 0.55
    confidence = round(min(0.99, confidence + min(delay_hours * 0.02, 0.12)), 2)

    return {
        "delay_mismatch_hours": delay_mismatch_hours,
        "affected_entities": affected_entities,
        "estimated_loss": estimated_loss,
        "propagation_score": propagation_score,
        "confidence": confidence,
        "decision_window_minutes": max(15, 90 - int(delay_hours * 6)),
        "baseline_sla_hours": baseline,
        "downstream_count": len(downstream_nodes),
    }


def build_recommendations(event: Dict[str, Any], metrics: Dict[str, Any], dependency_graph: Dict[str, Any]) -> List[Dict[str, Any]]:
    delay_mismatch = metrics["delay_mismatch_hours"]
    estimated_loss = metrics["estimated_loss"]
    location = dependency_graph["location"]
    severity = str(event.get("severity") or "MEDIUM").upper()
    delay_hours = float(event.get("delay_hours") or 0.0)

    delay_option = {
        "type": "delay",
        "delay_hours": round(max(delay_hours, delay_mismatch), 1),
        "savings": int(estimated_loss * 0.16),
        "confidence": round(min(0.96, metrics["confidence"] + 0.03), 2),
        "reason": "Protects downstream slots by holding dispatch until the disruption clears.",
    }
    reroute_option = {
        "type": "reroute",
        "route": _alternate_route(location),
        "extra_km": 18 if location == "JNPT Terminal 4" else 24,
        "time_adjustment": 0.5 if delay_mismatch < 4 else 1.0,
        "savings": int(estimated_loss * 0.12),
        "confidence": round(max(0.72, metrics["confidence"] - 0.06), 2),
        "reason": "Redistributes flow through a lower-friction corridor to reduce cascading idle time.",
    }

    recommendations = [
        {
            "truck_id": f"{location[:3].upper()}-{uuid4().hex[:6].upper()}",
            "issue": f"Arrival mismatch of {delay_mismatch:.1f}h against the site SLA",
            "severity": severity,
            "recommended": "delay dispatch" if delay_mismatch >= 1.0 or severity in {"HIGH", "CRITICAL"} else "monitor",
            "options": [delay_option, reroute_option],
        }
    ]

    if severity == "CRITICAL" or metrics["propagation_score"] >= 0.7:
        recommendations.append(
            {
                "truck_id": f"{location[:3].upper()}-{uuid4().hex[:6].upper()}",
                "issue": f"Downstream congestion at {location} is likely to spread into {metrics['downstream_count']} nodes",
                "severity": severity,
                "recommended": "reroute via alternate corridor",
                "options": [reroute_option, delay_option],
            }
        )

    return recommendations


def _alternate_route(location: str) -> str:
    if location == "JNPT Terminal 4":
        return "NH-160"
    if location == "Los Angeles Port":
        return "I-710 Alternate"
    if location == "Port of Oakland":
        return "Bay Area Alternate Freight Route"
    if location == "Singapore Port":
        return "Jurong Bypass"
    return "Alternate Freight Corridor"


def build_alerts(event: Dict[str, Any], metrics: Dict[str, Any], recommendations: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    top_action = recommendations[0]["recommended"] if recommendations else "monitor"
    summary = _alert_summary(event, metrics, top_action)
    return [
        {
            "channel": "web",
            "priority": _alert_priority(event, metrics),
            "headline": summary["headline"],
            "body": summary["body"],
            "action": top_action,
            "timestamp": summary["timestamp"],
        },
        {
            "channel": "mobile",
            "priority": _alert_priority(event, metrics),
            "headline": summary["headline"],
            "body": summary["mobile_body"],
            "action": top_action,
            "timestamp": summary["timestamp"],
        },
    ]


def _alert_priority(event: Dict[str, Any], metrics: Dict[str, Any]) -> str:
    severity = str(event.get("severity") or "MEDIUM").upper()
    if severity == "CRITICAL" or metrics["propagation_score"] >= 0.8:
        return "critical"
    if severity == "HIGH" or metrics["delay_mismatch_hours"] >= 3:
        return "high"
    return "normal"


def _alert_summary(event: Dict[str, Any], metrics: Dict[str, Any], top_action: str) -> Dict[str, str]:
    location = normalize_location(event.get("location"))
    headline = f"{event.get('type', 'Disruption')} at {location}"
    body = (
        f"Delay mismatch {metrics['delay_mismatch_hours']:.1f}h, "
        f"{metrics['affected_entities']} downstream entities, "
        f"estimated loss {metrics['estimated_loss']:,}. Action: {top_action}."
    )
    return {
        "headline": headline,
        "body": body,
        "mobile_body": f"{location}: {metrics['delay_mismatch_hours']:.1f}h mismatch. Action: {top_action}.",
        "timestamp": datetime.utcnow().isoformat() + "Z",
    }


def build_pattern_record(event: Dict[str, Any], metrics: Dict[str, Any], dependency_graph: Dict[str, Any]) -> Dict[str, Any]:
    location = dependency_graph.get("location") or normalize_location(event.get("location"))
    event_type = str(event.get("type") or "disruption")
    severity = str(event.get("severity") or "MEDIUM").upper()
    signature = f"{event_type}:{location}:{severity}"
    return {
        "pattern_id": str(uuid4()),
        "pattern_signature": signature,
        "location": location,
        "event_type": event_type,
        "avg_delay_hours": float(event.get("delay_hours") or 0.0),
        "delay_mismatch_hours": metrics["delay_mismatch_hours"],
        "sample_count": 1,
        "severity": severity,
        "estimated_loss": metrics["estimated_loss"],
        "last_seen": event.get("timestamp") or datetime.utcnow().isoformat() + "Z",
    }


def enrich_disruption_event(
    base_event: Dict[str, Any],
    *,
    source_topic: str | None = None,
    engine_response: Dict[str, Any] | None = None,
) -> Dict[str, Any]:
    event = deepcopy(base_event)
    event["event_id"] = event.get("event_id") or str(uuid4())
    event["type"] = event.get("type") or "disruption"
    event["location"] = normalize_location(event.get("location"))
    event["delay_hours"] = float(event.get("delay_hours") or 0.0)
    event["severity"] = str(event.get("severity") or "MEDIUM").upper()
    event["confidence"] = round(float(event.get("confidence") or 0.0), 2)
    event["sources"] = event.get("sources") or ([source_topic] if source_topic else ["pubsub"])
    event["timestamp"] = event.get("timestamp") or datetime.utcnow().isoformat() + "Z"
    event["pipeline_trace"] = event.get("pipeline_trace") or {
        "pubsub": "received",
        "vertex_ai": "parsed",
        "bigquery": "stored",
        "api": "triggered",
    }

    dependency_graph = build_dependency_graph(event, source_topic=source_topic)
    metrics = compute_cascade_metrics(event, dependency_graph)
    recommendations = None
    if engine_response and isinstance(engine_response, dict):
        recommendations = engine_response.get("recommendations")
    if not recommendations:
        recommendations = build_recommendations(event, metrics, dependency_graph)

    alerts = build_alerts(event, metrics, recommendations)
    pattern_record = build_pattern_record(event, metrics, dependency_graph)

    enriched = {
        **event,
        "confidence": metrics["confidence"],
        "affected_entities": metrics["affected_entities"],
        "estimated_loss": metrics["estimated_loss"],
        "delay_mismatch_hours": metrics["delay_mismatch_hours"],
        "dependency_graph": dependency_graph,
        "cascade_metrics": metrics,
        "recommendations": recommendations,
        "alerts": alerts,
        "delivery_targets": ["web", "mobile"],
        "pattern_signature": pattern_record["pattern_signature"],
        "pattern_record": pattern_record,
    }

    context = None
    if engine_response and isinstance(engine_response, dict):
        context = engine_response.get("context")
    if context:
        enriched["context"] = context

    return enriched


def decision_brief(event: Dict[str, Any]) -> Dict[str, Any]:
    return {
        "event_id": event.get("event_id"),
        "headline": f"{event.get('type', 'Disruption')} at {event.get('location')}",
        "severity": event.get("severity"),
        "delay_mismatch_hours": event.get("delay_mismatch_hours"),
        "estimated_loss": event.get("estimated_loss"),
        "delivery_targets": event.get("delivery_targets", ["web", "mobile"]),
        "recommendation": (event.get("recommendations") or [{}])[0].get("recommended"),
    }
