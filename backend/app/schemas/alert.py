from pydantic import BaseModel
from datetime import datetime
import uuid
from app.models.alert import SeverityType, AlertStatus
from app.schemas.user import UserOut

class AlertBase(BaseModel):
    title: str
    description: str | None = None
    severity: SeverityType = SeverityType.LOW
    severity_level: int = 1
    source_ip: str | None = None
    dest_ip: str | None = None
    dest_port: int | None = None
    agent_name: str | None = None
    agent_ip: str | None = None
    log_source: str | None = None
    rule_id: str | None = None
    raw_log: dict | list = {}
    status: AlertStatus = AlertStatus.NEW
    assigned_to: uuid.UUID | None = None

class AlertCreate(AlertBase):
    pass

class AlertUpdate(BaseModel):
    status: AlertStatus | None = None
    assigned_to: uuid.UUID | None = None
    resolved_at: datetime | None = None

class AlertOut(AlertBase):
    id: uuid.UUID
    received_at: datetime
    resolved_at: datetime | None = None
    assigned_user: UserOut | None = None

    class Config:
        from_attributes = True

class AlertPaginationOut(BaseModel):
    items: list[AlertOut]
    total: int
    page: int
    size: int
    pages: int

    class Config:
        from_attributes = True
