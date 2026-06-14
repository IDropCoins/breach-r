from pydantic import BaseModel
from datetime import datetime
import uuid
from app.schemas.user import UserOut

class AuditTrailBase(BaseModel):
    action: str
    resource_type: str
    resource_id: str | None = None
    changes: dict | list | None = None
    ip_address: str | None = None

class AuditTrailOut(AuditTrailBase):
    id: uuid.UUID
    user_id: uuid.UUID | None = None
    created_at: datetime
    user: UserOut | None = None

    class Config:
        from_attributes = True

class AuditTrailPaginationOut(BaseModel):
    items: list[AuditTrailOut]
    total: int
    page: int
    size: int
    pages: int

    class Config:
        from_attributes = True
