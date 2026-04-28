import time
import json
import random
import argparse
from google.cloud import pubsub_v1

SAMPLES = {
    "port_advisory": [
        "Berth delayed at JNPT Terminal 4 due to crane outage; estimated delay 6 hours.",
        "Port advisory: congestion at Los Angeles Port; expected delay ~12 hrs.",
        "Terminal closed for 3 hours due to security incident at Singapore Port." 
    ],
    "vessel_updates": [
        {"mmsi":111111111, "name":"Vessel A", "speed":0.3, "eta":"2026-05-01T10:00:00Z"},
        {"mmsi":222222222, "name":"Vessel B", "speed":14.0, "eta":"2026-05-02T06:00:00Z"}
    ],
    "traffic_alerts": [
        "High traffic outage near Port of Oakland causing gate delays ~2.5 hours.",
        "Major road closure by Terminal X; alternate route increased transit time by 45 minutes."
    ],
    "weather_alerts": [
        "Severe storm warning; sustained winds 50 kt; expected port closure 8 hours.",
        "Dense fog reducing visibility: expected slowdowns of ~4 hours."
    ]
}

def publish_loop(project_id: str, topic: str, interval_min=5, interval_max=10):
    publisher = pubsub_v1.PublisherClient()
    topic_path = publisher.topic_path(project_id, topic)
    print(f"Publishing to {topic_path}")
    try:
        while True:
            sample = random.choice(SAMPLES.get(topic, ["noop"]))
            data = json.dumps({"payload": sample, "generated_at": time.time()}).encode("utf-8")
            future = publisher.publish(topic_path, data)
            print(f"Published message id {future.result()}")
            time.sleep(random.uniform(interval_min, interval_max))
    except KeyboardInterrupt:
        print("producer stopped")

if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--project', required=True)
    parser.add_argument('--topic', required=True, choices=list(SAMPLES.keys()))
    args = parser.parse_args()
    publish_loop(args.project, args.topic)
