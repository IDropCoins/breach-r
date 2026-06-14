import uuid
from datetime import datetime
import enum
from sqlalchemy import String, Boolean, DateTime, Enum
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.database import Base

class UserRole(str, enum.Enum):
    ADMIN = "admin"
    ANALYST = "analyst"
    VIEWER = "viewer"

class User(Base):
    __tablename__ = "users"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True, nullable=False)
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    full_name: Mapped[str] = mapped_column(String(255), nullable=False)
    role: Mapped[UserRole] = mapped_column(Enum(UserRole), default=UserRole.VIEWER, nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, nullable=False)
    last_login: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)

    # Relationships
    assigned_alerts = relationship("Alert", back_populates="assigned_user")
    created_incidents = relationship("Incident", foreign_keys="Incident.created_by_id", back_populates="creator")
    assigned_incidents = relationship("Incident", foreign_keys="Incident.assigned_to_id", back_populates="assigned_user")
    created_rules = relationship("DetectionRule", back_populates="creator")
    created_iocs = relationship("IOC", back_populates="creator")
    audit_trails = relationship("AuditTrail", back_populates="user")
