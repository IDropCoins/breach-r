import asyncio
import logging
from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager

from app.config import settings
from app.database import engine, Base, async_session_maker
from app.seed import seed_database
from app.services import manager, event_generator_service
from app.routers import (
    auth_router,
    dashboard_router,
    alerts_router,
    incidents_router,
    detection_rules_router,
    mitre_router,
    iocs_router,
    logs_router,
    reports_router,
    users_router,
    audit_router
)

# Setup logging
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s"
)
logger = logging.getLogger("main")

@asynccontextmanager
async def lifespan(app: FastAPI):
    # --- STARTUP ---
    logger.info("Initializing database...")
    async with engine.begin() as conn:
        # Create tables if they don't exist
        await conn.run_sync(Base.metadata.create_all)
    
    logger.info("Seeding default database records if needed...")
    async with async_session_maker() as session:
        await seed_database(session)
        
    logger.info("Starting Redis pubsub listener...")
    await manager.start_redis_listener()
    
    logger.info("Starting Security Event Generator...")
    event_generator_service.start()
    
    yield
    
    # --- SHUTDOWN ---
    logger.info("Stopping Security Event Generator...")
    event_generator_service.stop()
    
    logger.info("Stopping Redis pubsub listener...")
    await manager.stop()
    
    logger.info("Shutdown complete.")

app = FastAPI(
    title="BREACH-R API",
    description="Next Generation SIEM & SOC Platform Backend",
    version="1.0.0",
    lifespan=lifespan
)

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.FRONTEND_URL, "http://localhost:3000", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include Routers under /api/v1 prefix
app.include_router(auth_router, prefix="/api/v1")
app.include_router(dashboard_router, prefix="/api/v1")
app.include_router(alerts_router, prefix="/api/v1")
app.include_router(incidents_router, prefix="/api/v1")
app.include_router(detection_rules_router, prefix="/api/v1")
app.include_router(mitre_router, prefix="/api/v1")
app.include_router(iocs_router, prefix="/api/v1")
app.include_router(logs_router, prefix="/api/v1")
app.include_router(reports_router, prefix="/api/v1")
app.include_router(users_router, prefix="/api/v1")
app.include_router(audit_router, prefix="/api/v1")

# WebSocket Endpoint for Real-time Alerts
@app.websocket("/ws/alerts")
async def websocket_alerts_endpoint(websocket: WebSocket):
    await manager.connect(websocket)
    try:
        while True:
            # Keep connection alive; discard incoming client messages
            _ = await websocket.receive_text()
    except WebSocketDisconnect:
        manager.disconnect(websocket)
    except Exception as e:
        logger.error(f"WebSocket error: {e}")
        manager.disconnect(websocket)

@app.get("/")
async def root():
    return {
        "status": "healthy",
        "service": "BREACH-R SIEM & SOC API",
        "version": "1.0.0"
    }
