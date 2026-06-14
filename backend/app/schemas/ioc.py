from pydantic import BaseModel
from datetime import datetime
import uuid
from app.models.ioc import IOCType
from app.models.alert import SeverityType
from app.schemas.user import UserOut

class IOCBase(BaseModel):
    ioc_type: IOCType
    value: str
    threat_level: SeverityType = SeverityType.LOW
    source: str
    description: str | None = None
    is_active: bool = True
    expires_at: datetime | None = None

class IOCCreate(IOCBase):
    pass

class IOCUpdate(BaseModel):
    ioc_type: IOCType | None = None
    value: str | None = None
    threat_level: SeverityType | None = None
    source: str | None = None
    description: str | None = None
    is_active: bool | None = None
    expires_at: datetime | None = None

class IOCOut(IOCBase):
    id: uuid.UUID
    created_by: uuid.UUID
    created_at: datetime
    creator: UserOut | None = None

    class Config:
        from_attributes = True

class IOCCheckRequest(BaseModel):
    value: str

class IOCCheckResponse(BaseModel):
    matched: bool
    ioc: IOCOut | None = None
