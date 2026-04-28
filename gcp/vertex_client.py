import json
import os
from typing import Dict, Any

try:
    import vertexai
    from vertexai.generative_models import GenerativeModel, GenerationConfig
except Exception:
    vertexai = None
    GenerativeModel = None
    GenerationConfig = None


def parse_with_gemini(text: str, project: str, location: str = 'us-central1') -> Dict[str, Any]:
    """Call Vertex AI Gemini model to extract type, location, delay_hours, confidence.
    Returns a dict with keys: type, location, delay_hours, confidence
    """
    if vertexai is None or GenerativeModel is None:
        raise RuntimeError("vertexai SDK not available; install google-cloud-aiplatform and vertexai")

    vertexai.init(project=project, location=location)
    model_name = os.getenv("VERTEX_MODEL", "gemini-1.5-flash-001")
    model = GenerativeModel(model_name)

    prompt = (
        "Extract disruption type, location, delay_hours, severity, confidence, "
        "weather, traffic_level, affected_entities, and estimated_loss as JSON. "
        f"Text: {text}"
    )
    response = model.generate_content(
        prompt,
        generation_config=GenerationConfig(
            temperature=0.2,
            max_output_tokens=256,
        ),
    )
    raw = getattr(response, "text", "") or str(response)

    try:
        parsed = json.loads(raw)
    except Exception:
        # Fallback simple heuristics if response is plain text
        parsed = {"type": "unknown", "location": None, "delay_hours": None, "confidence": 0.0, "raw": raw}

    parsed.setdefault("severity", "MEDIUM")
    parsed.setdefault("affected_entities", None)
    parsed.setdefault("estimated_loss", None)

    return parsed
