import asyncio
from typing import Callable, Dict, Any


class PubSubSimulator:
    def __init__(self):
        self.topics: Dict[str, asyncio.Queue] = {}

    def create_topic(self, name: str):
        if name not in self.topics:
            self.topics[name] = asyncio.Queue()

    async def publish(self, topic: str, message: Any):
        if topic not in self.topics:
            self.create_topic(topic)
        await self.topics[topic].put(message)

    def subscribe(self, topic: str, handler: Callable[[Any], None]):
        if topic not in self.topics:
            self.create_topic(topic)

        async def _consumer():
            q = self.topics[topic]
            while True:
                msg = await q.get()
                try:
                    res = handler(msg)
                    if asyncio.iscoroutine(res):
                        await res
                except Exception as e:
                    print(f"Error handling message for {topic}: {e}")

        return asyncio.create_task(_consumer())


# singleton broker to be imported by producers and consumers for local simulation
broker = PubSubSimulator()
