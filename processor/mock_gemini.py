import re

def parse_advisory(text: str) -> dict:
    t = text.lower()
    typ = "unknown"
    if "berth" in t or "berth delayed" in t:
        typ = "berth_delay"
    elif "congestion" in t or "congest" in t:
        typ = "congestion"
    elif "storm" in t or "fog" in t or "weather" in t:
        typ = "weather"
    elif "security" in t:
        typ = "security"

    m = re.search(r"(\d+(?:\.\d+)?)\s*(?:hours|hrs|hr)", t)
    delay_hours = float(m.group(1)) if m else None

    loc_match = re.search(r"at\s+([A-Za-z0-9\s]+?(?:Terminal|terminal|Port|port)\s*\d*)", text)
    location = loc_match.group(1).strip() if loc_match else None

    severity = "MEDIUM"
    if delay_hours is None:
        severity = "LOW"
    elif delay_hours > 6:
        severity = "HIGH"
    elif delay_hours > 2:
        severity = "MEDIUM"
    else:
        severity = "LOW"

    return {
        "type": typ,
        "delay_hours": delay_hours,
        "location": location or "unknown",
        "severity": severity,
        "extracted_by": "mock_gemini"
    }
