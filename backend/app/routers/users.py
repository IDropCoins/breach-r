from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
import uuid
from datetime import datetime

from app.database import get_db
from app.dependencies import get_current_user, require_roles
from app.models.user import User, UserRole
from app.models.audit import AuditTrail
from app.schemas.user import UserOut, UserCreate, UserUpdate
from app.services.auth_service import get_password_hash

router = APIRouter(prefix="/users", tags=["Users"])

@router.get("/", response_model=list[UserOut])
async def list_users(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_roles([UserRole.ADMIN]))
):
    query = select(User).order_by(User.created_at.desc())
    res = await db.execute(query)
    return res.scalars().all()

@router.post("/", response_model=UserOut, status_code=201)
async def create_user(
    user_data: UserCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_roles([UserRole.ADMIN]))
):
    # Check if exists
    exists_query = select(User).filter_by(email=user_data.email)
    exists_res = await db.execute(exists_query)
    if exists_res.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="User with this email already exists")
        
    user = User(
        id=uuid.uuid4(),
        email=user_data.email,
        password_hash=get_password_hash(user_data.password),
        full_name=user_data.full_name,
        role=user_data.role,
        is_active=user_data.is_active,
        created_at=datetime.utcnow()
    )
    db.add(user)
    
    # Audit log
    audit = AuditTrail(
        user_id=current_user.id,
        action="create_user",
        resource_type="User",
        resource_id=str(user.id),
        changes={"email": user.email, "role": user.role.value}
    )
    db.add(audit)
    await db.commit()
    
    await db.refresh(user)
    return user

@router.patch("/{user_id}", response_model=UserOut)
async def update_user(
    user_id: uuid.UUID,
    update_data: UserUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_roles([UserRole.ADMIN]))
):
    res = await db.execute(select(User).filter_by(id=user_id))
    user = res.scalar_one_or_none()
    
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
        
    changes = {}
    if update_data.email is not None:
        changes["email"] = (user.email, update_data.email)
        user.email = update_data.email
    if update_data.full_name is not None:
        user.full_name = update_data.full_name
    if update_data.role is not None:
        changes["role"] = (user.role.value, update_data.role.value)
        user.role = update_data.role
    if update_data.is_active is not None:
        changes["is_active"] = (user.is_active, update_data.is_active)
        user.is_active = update_data.is_active
    if update_data.password is not None:
        changes["password"] = ("[changed]", "[changed]")
        user.password_hash = get_password_hash(update_data.password)
        
    db.add(user)
    
    # Audit log
    audit = AuditTrail(
        user_id=current_user.id,
        action="update_user",
        resource_type="User",
        resource_id=str(user.id),
        changes=changes
    )
    db.add(audit)
    await db.commit()
    
    await db.refresh(user)
    return user

@router.delete("/{user_id}", status_code=204)
async def delete_user(
    user_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_roles([UserRole.ADMIN]))
):
    if user_id == current_user.id:
        raise HTTPException(status_code=400, detail="Cannot delete your own admin account")
        
    res = await db.execute(select(User).filter_by(id=user_id))
    user = res.scalar_one_or_none()
    
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
        
    await db.delete(user)
    
    # Audit log
    audit = AuditTrail(
        user_id=current_user.id,
        action="delete_user",
        resource_type="User",
        resource_id=str(user_id),
        changes={"email": user.email}
    )
    db.add(audit)
    await db.commit()
    
    return None
