from sqlalchemy import String, Boolean, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.database import Base

class MitreTechnique(Base):
    __tablename__ = "mitre_techniques"

    technique_id: Mapped[str] = mapped_column(String(50), primary_key=True) # e.g. T1110.001
    tactic: Mapped[str] = mapped_column(String(100), index=True, nullable=False) # e.g. credential-access
    technique_name: Mapped[str] = mapped_column(String(255), nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    url: Mapped[str | None] = mapped_column(String(255), nullable=True)
    is_subtechnique: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)

    # Relationships
    incidents = relationship("Incident", secondary="incident_mitre", back_populates="mitre_techniques")
