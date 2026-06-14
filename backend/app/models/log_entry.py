import uuid
from datetime import datetime
import enum
from sqlalchemy import String, DateTime, Enum, Text, JSON
from sqlalchemy.orm import Mapped, mapped_column
from app.database import Base

class LogLevel(str, enum.Enum):
    DEBUG = "debug"
    INFO = "info"
    WARNING = "warning"
    ERROR = "error"
    CRITICAL = "critical"

class LogEntry(Base):
    __tablename__ = "log_entries"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    timestamp: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, index=True, nullable=False)
    source: Mapped[str] = mapped_column(String(100), index=True, nullable=False) # e.g. auth, web, firewall
    hostname: Mapped[str] = mapped_column(String(255), nullable=False)
    log_level: Mapped[LogLevel] = mapped_column(Enum(LogLevel), default=LogLevel.INFO, index=True, nullable=False)
    message: Mapped[str] = mapped_column(Text, nullable=False)
    metadata_: Mapped[dict | list] = mapped_column(JSON, default=dict, nullable=False)
    source_ip: Mapped[str | None] = mapped_column(String(45), index=True, nullable=True)
