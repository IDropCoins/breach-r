import asyncio
import json
import logging
from fastapi import WebSocket
import redis.asyncio as aioredis
from app.config import settings

logger = logging.getLogger("websocket")

class ConnectionManager:
    def __init__(self):
        self.active_connections: list[WebSocket] = []
        self.redis_client = None
        self.pubsub_task = None

    async def connect(self, websocket: WebSocket):
        await websocket.accept()
        self.active_connections.append(websocket)

    def disconnect(self, websocket: WebSocket):
        if websocket in self.active_connections:
            self.active_connections.remove(websocket)

    async def broadcast(self, message: dict, publish_to_redis: bool = True):
        # Broadcast to local connections
        for connection in self.active_connections:
            try:
                await connection.send_json(message)
            except Exception as e:
                logger.error(f"Error sending websocket message: {e}")
                
        # Publish to Redis channel so other workers can broadcast (if redis is active)
        if publish_to_redis and self.redis_client:
            try:
                await self.redis_client.publish("alerts_channel", json.dumps(message))
            except Exception as e:
                logger.error(f"Redis publish error: {e}")

    async def start_redis_listener(self):
        try:
            self.redis_client = aioredis.from_url(settings.REDIS_URL, decode_responses=True)
            pubsub = self.redis_client.pubsub()
            await pubsub.subscribe("alerts_channel")
            
            async def listen():
                try:
                    async for message in pubsub.listen():
                        if message["type"] == "message":
                            try:
                                data = json.loads(message["data"])
                                # Send to all local connections without republishing to Redis
                                for connection in self.active_connections:
                                    try:
                                        await connection.send_json(data)
                                    except Exception:
                                        pass
                            except Exception as e:
                                logger.error(f"Error parsing pubsub message: {e}")
                except asyncio.CancelledError:
                    pass
                except Exception as e:
                    logger.error(f"PubSub connection error: {e}")
            
            self.pubsub_task = asyncio.create_task(listen())
            logger.info("WebSocket Redis PubSub listener started.")
        except Exception as e:
            logger.error(f"Failed to start Redis listener: {e}")

    async def stop(self):
        if self.pubsub_task:
            self.pubsub_task.cancel()
        if self.redis_client:
            await self.redis_client.close()

manager = ConnectionManager()
