import uuid
from datetime import datetime
import enum
from sqlalchemy import String, DateTime, Enum, ForeignKey, Text, Table, Column
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.database import Base
from app.models.alert import SeverityType

class IncidentStatus(str, enum.Enum):
    DETECTED = "detected"
    INVESTIGATING = "investigating"
    CONTAINED = "contained"
    ERADICATED = "eradicated"
    RESOLVED = "resolved"
    CLOSED = "closed"

# Association Tables
class IncidentAlert(Base):
    __tablename__ = "incident_alerts"
    incident_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("incidents.id", ondelete="CASCADE"), primary_key=True)
    alert_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("alerts.id", ondelete="CASCADE"), primary_key=True)

class IncidentMitre(Base):
    __tablename__ = "incident_mitre"
    incident_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("incidents.id", ondelete="CASCADE"), primary_key=True)
    technique_id: Mapped[str] = mapped_column(ForeignKey("mitre_techniques.technique_id", ondelete="CASCADE"), primary_key=True)

class Incident(Base):
    __tablename__ = "incidents"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    incident_number: Mapped[str] = mapped_column(String(50), unique=True, index=True, nullable=False) # Auto-generated e.g. IR-2026-001
    title: Mapped[str] = mapped_column(String(255), nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    severity: Mapped[SeverityType] = mapped_column(Enum(SeverityType), default=SeverityType.LOW, nullable=False)
    status: Mapped[IncidentStatus] = mapped_column(Enum(IncidentStatus), default=IncidentStatus.DETECTED, index=True, nullable=False)
    created_by_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id", ondelete="RESTRICT"), nullable=False)
    assigned_to_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    detected_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, nullable=False)
    resolved_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)
    resolution_notes: Mapped[str | None] = mapped_column(Text, nullable=True)

    # Relationships
    creator = relationship("User", foreign_keys=[created_by_id], back_populates="created_incidents")
    assigned_user = relationship("User", foreign_keys=[assigned_to_id], back_populates="assigned_incidents")
    alerts = relationship("Alert", secondary="incident_alerts", back_populates="incidents")
    mitre_techniques = relationship("MitreTechnique", secondary="incident_mitre", back_populates="incidents")
