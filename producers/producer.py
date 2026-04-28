import asyncio
import argparse
import json
import random
from datetime import datetime
from pubsub_simulator.pubsub import broker

SAMPLES = {
    "port_advisory": [
        "Berth delayed at JNPT Terminal 4 due to crane outage; estimated delay 6 hours.",
        "Port advisory: congestion at Los Angeles Port; expected delay ~12 hrs.",
        "Terminal closed for 3 hours due to security incident at Singapore Port." 
    ],
    "vessel_updates": [
        '{"mmsi":111111111, "name":"Vessel A", "speed":0.3, "eta":"2026-05-01T10:00:00Z"}',
        '{"mmsi":222222222, "name":"Vessel B", "speed":14.0, "eta":"2026-05-02T06:00:00Z"}'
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

async def run_producer(topic: str, interval_min=5, interval_max=10):
    broker.create_topic(topic)
    print(f"Producer for topic '{topic}' started")
    while True:
        sample = random.choice(SAMPLES.get(topic, ["noop"]))
        message = {
            "topic": topic,
            "payload": sample,
            "generated_at": datetime.utcnow().isoformat() + "Z"
        }
        await broker.publish(topic, message)
        print(f"Published to {topic}: {message}")
        await asyncio.sleep(random.uniform(interval_min, interval_max))

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--topic", choices=list(SAMPLES.keys()), required=True)
    args = parser.parse_args()
    loop = asyncio.get_event_loop()
    try:
        loop.run_until_complete(run_producer(args.topic))
    except KeyboardInterrupt:
        print("producer stopped")

if __name__ == '__main__':
    main()
