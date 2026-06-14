from pydantic import BaseModel
from datetime import datetime
import uuid
from app.models.alert import SeverityType
from app.schemas.user import UserOut

class DetectionRuleBase(BaseModel):
    id: str
    name: str
    description: str | None = None
    logic: str
    severity: SeverityType = SeverityType.LOW
    is_enabled: bool = True
    action: str = "alert"

class DetectionRuleCreate(DetectionRuleBase):
    pass

class DetectionRuleUpdate(BaseModel):
    name: str | None = None
    description: str | None = None
    logic: str | None = None
    severity: SeverityType | None = None
    is_enabled: bool | None = None
    action: str | None = None

class DetectionRuleOut(DetectionRuleBase):
    trigger_count: int
    created_by: uuid.UUID
    created_at: datetime
    creator: UserOut | None = None

    class Config:
        from_attributes = True
