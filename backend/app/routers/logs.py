from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, and_
import uuid
from datetime import datetime

from app.database import get_db
from app.dependencies import get_current_user, require_roles
from app.models.user import User, UserRole
from app.models.log_entry import LogEntry, LogLevel
from app.schemas.log_entry import LogEntryOut, LogEntryCreate, LogEntryPaginationOut
from app.services.websocket_manager import manager

router = APIRouter(prefix="/logs", tags=["Log Explorer"])

@router.get("/", response_model=LogEntryPaginationOut)
async def get_logs(
    search: str | None = Query(None),
    source: str | None = Query(None),
    level: LogLevel | None = Query(None),
    page: int = Query(1, ge=1),
    size: int = Query(50, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    offset = (page - 1) * size
    query = select(LogEntry).order_by(LogEntry.timestamp.desc())
    
    filters = []
    if source:
        filters.append(LogEntry.source == source)
    if level:
        filters.append(LogEntry.log_level == level)
    if search:
        filters.append(
            LogEntry.message.ilike(f"%{search}%") |
            LogEntry.hostname.ilike(f"%{search}%") |
            LogEntry.source_ip.ilike(f"%{search}%")
        )
        
    if filters:
        query = query.filter(and_(*filters))
        
    # Count total
    count_query = select(func.count(LogEntry.id))
    if filters:
        count_query = count_query.filter(and_(*filters))
    count_res = await db.execute(count_query)
    total = count_res.scalar() or 0
    
    # Get page
    res = await db.execute(query.offset(offset).limit(size))
    items = res.scalars().all()
    
    return {
        "items": items,
        "total": total,
        "page": page,
        "size": size,
        "pages": (total + size - 1) // size
    }

@router.get("/sources", response_model=list[dict])
async def get_log_sources(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # Group logs by source and return count
    query = select(LogEntry.source, func.count(LogEntry.id)).group_by(LogEntry.source)
    res = await db.execute(query)
    sources = res.all()
    
    return [{"source": s, "count": count} for s, count in sources]

@router.post("/ingest", response_model=LogEntryOut, status_code=201)
async def ingest_log(
    log_data: LogEntryCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_roles([UserRole.ADMIN, UserRole.ANALYST]))
):
    log_entry = LogEntry(
        id=uuid.uuid4(),
        timestamp=log_data.timestamp or datetime.utcnow(),
        source=log_data.source,
        hostname=log_data.hostname,
        log_level=log_data.log_level,
        message=log_data.message,
        metadata_=log_data.metadata_,
        source_ip=log_data.source_ip
    )
    db.add(log_entry)
    await db.commit()
    
    # Broadcast to dashboard log feed
    await manager.broadcast({
        "event": "log_new",
        "data": {
            "id": str(log_entry.id),
            "timestamp": log_entry.timestamp.isoformat(),
            "source": log_entry.source,
            "hostname": log_entry.hostname,
            "log_level": log_entry.log_level.value,
            "message": log_entry.message,
            "source_ip": log_entry.source_ip
        }
    })
    
    await db.refresh(log_entry)
    return log_entry
