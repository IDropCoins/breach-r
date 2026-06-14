import uuid
from datetime import datetime
import enum
from sqlalchemy import String, Integer, DateTime, Enum, ForeignKey, Text, JSON
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.database import Base

class SeverityType(str, enum.Enum):
    CRITICAL = "critical"
    HIGH = "high"
    MEDIUM = "medium"
    LOW = "low"

class AlertStatus(str, enum.Enum):
    NEW = "new"
    ACKNOWLEDGED = "acknowledged"
    INVESTIGATING = "investigating"
    RESOLVED = "resolved"
    FALSE_POSITIVE = "false_positive"

class Alert(Base):
    __tablename__ = "alerts"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    received_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, index=True, nullable=False)
    severity_level: Mapped[int] = mapped_column(Integer, default=1, nullable=False) # 1 (low) to 4 (critical)
    severity: Mapped[SeverityType] = mapped_column(Enum(SeverityType), default=SeverityType.LOW, nullable=False)
    title: Mapped[str] = mapped_column(String(255), nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    source_ip: Mapped[str | None] = mapped_column(String(45), index=True, nullable=True)
    dest_ip: Mapped[str | None] = mapped_column(String(45), nullable=True)
    dest_port: Mapped[int | None] = mapped_column(Integer, nullable=True)
    agent_name: Mapped[str | None] = mapped_column(String(255), nullable=True)
    agent_ip: Mapped[str | None] = mapped_column(String(45), nullable=True)
    log_source: Mapped[str | None] = mapped_column(String(100), nullable=True)
    rule_id: Mapped[str | None] = mapped_column(String(100), ForeignKey("detection_rules.id", ondelete="SET NULL"), nullable=True)
    raw_log: Mapped[dict | list] = mapped_column(JSON, default=dict, nullable=False)
    status: Mapped[AlertStatus] = mapped_column(Enum(AlertStatus), default=AlertStatus.NEW, index=True, nullable=False)
    assigned_to: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    resolved_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)

    # Relationships
    assigned_user = relationship("User", back_populates="assigned_alerts")
    detection_rule = relationship("DetectionRule", back_populates="alerts")
    incidents = relationship("Incident", secondary="incident_alerts", back_populates="alerts")
