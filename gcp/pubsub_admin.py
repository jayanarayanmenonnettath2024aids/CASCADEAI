from google.cloud import pubsub_v1
import os

def create_topics(project_id: str, topics: list):
    publisher = pubsub_v1.PublisherClient()
    for t in topics:
        topic_path = publisher.topic_path(project_id, t)
        try:
            publisher.create_topic(request={"name": topic_path})
            print(f"Created topic: {topic_path}")
        except Exception as e:
            print(f"Topic {t} may already exist or error: {e}")

if __name__ == '__main__':
    import argparse
    parser = argparse.ArgumentParser()
    parser.add_argument('--project', required=True)
    args = parser.parse_args()
    topics = ["port_advisory", "vessel_updates", "traffic_alerts", "weather_alerts"]
    create_topics(args.project, topics)
