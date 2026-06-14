from pydantic import BaseModel, EmailStr
from datetime import datetime
import uuid
from app.models.user import UserRole

class UserBase(BaseModel):
    email: EmailStr
    full_name: str
    role: UserRole = UserRole.VIEWER
    is_active: bool = True

class UserCreate(UserBase):
    password: str

class UserUpdate(BaseModel):
    email: EmailStr | None = None
    full_name: str | None = None
    role: UserRole | None = None
    is_active: bool | None = None
    password: str | None = None

class UserOut(UserBase):
    id: uuid.UUID
    created_at: datetime
    last_login: datetime | None = None

    class Config:
        from_attributes = True
