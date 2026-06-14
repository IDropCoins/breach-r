from pydantic import BaseModel
from datetime import datetime
import uuid
from app.models.alert import SeverityType
from app.models.incident import IncidentStatus
from app.schemas.user import UserOut
from app.schemas.alert import AlertOut

class MitreTechniqueSimple(BaseModel):
    technique_id: str
    tactic: str
    technique_name: str
    is_subtechnique: bool

    class Config:
        from_attributes = True

class IncidentBase(BaseModel):
    title: str
    description: str | None = None
    severity: SeverityType = SeverityType.LOW
    status: IncidentStatus = IncidentStatus.DETECTED
    assigned_to_id: uuid.UUID | None = None
    resolution_notes: str | None = None

class IncidentCreate(BaseModel):
    title: str
    description: str | None = None
    severity: SeverityType = SeverityType.LOW
    assigned_to_id: uuid.UUID | None = None
    alert_ids: list[uuid.UUID] = []
    mitre_technique_ids: list[str] = []

class IncidentUpdate(BaseModel):
    title: str | None = None
    description: str | None = None
    severity: SeverityType | None = None
    status: IncidentStatus | None = None
    assigned_to_id: uuid.UUID | None = None
    resolution_notes: str | None = None
    resolved_at: datetime | None = None

class IncidentOut(IncidentBase):
    id: uuid.UUID
    incident_number: str
    created_by_id: uuid.UUID
    detected_at: datetime
    resolved_at: datetime | None = None
    creator: UserOut
    assigned_user: UserOut | None = None
    alerts: list[AlertOut] = []
    mitre_techniques: list[MitreTechniqueSimple] = []

    class Config:
        from_attributes = True

class IncidentPaginationOut(BaseModel):
    items: list[IncidentOut]
    total: int
    page: int
    size: int
    pages: int

    class Config:
        from_attributes = True
