import uuid
from datetime import datetime
import enum
from sqlalchemy import String, Boolean, DateTime, Enum, ForeignKey, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.database import Base
from app.models.alert import SeverityType

class IOCType(str, enum.Enum):
    IP = "ip"
    DOMAIN = "domain"
    HASH_MD5 = "hash_md5"
    HASH_SHA256 = "hash_sha256"
    URL = "url"
    EMAIL = "email"

class IOC(Base):
    __tablename__ = "iocs"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    ioc_type: Mapped[IOCType] = mapped_column(Enum(IOCType), index=True, nullable=False)
    value: Mapped[str] = mapped_column(String(500), index=True, nullable=False)
    threat_level: Mapped[SeverityType] = mapped_column(Enum(SeverityType), default=SeverityType.LOW, nullable=False)
    source: Mapped[str] = mapped_column(String(255), nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    created_by: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, nullable=False)
    expires_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)

    # Relationships
    creator = relationship("User", back_populates="created_iocs")
