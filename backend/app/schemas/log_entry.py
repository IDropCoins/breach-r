from pydantic import BaseModel
from datetime import datetime
import uuid
from app.models.log_entry import LogLevel

class LogEntryBase(BaseModel):
    source: str
    hostname: str
    log_level: LogLevel = LogLevel.INFO
    message: str
    metadata_: dict | list = {}
    source_ip: str | None = None

class LogEntryCreate(LogEntryBase):
    timestamp: datetime | None = None

class LogEntryOut(LogEntryBase):
    id: uuid.UUID
    timestamp: datetime

    class Config:
        from_attributes = True

class LogEntryPaginationOut(BaseModel):
    items: list[LogEntryOut]
    total: int
    page: int
    size: int
    pages: int

    class Config:
        from_attributes = True
