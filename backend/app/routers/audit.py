from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, and_
from sqlalchemy.orm import joinedload
import uuid

from app.database import get_db
from app.dependencies import get_current_user, require_roles
from app.models.user import User, UserRole
from app.models.audit import AuditTrail
from app.schemas.audit import AuditTrailOut, AuditTrailPaginationOut

router = APIRouter(prefix="/audit", tags=["Audit Trail"])

@router.get("/", response_model=AuditTrailPaginationOut)
async def get_audit_trail(
    user_id: uuid.UUID | None = Query(None),
    action: str | None = Query(None),
    resource_type: str | None = Query(None),
    page: int = Query(1, ge=1),
    size: int = Query(50, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_roles([UserRole.ADMIN, UserRole.ANALYST]))
):
    offset = (page - 1) * size
    query = select(AuditTrail).options(joinedload(AuditTrail.user)).order_by(AuditTrail.created_at.desc())
    
    filters = []
    if user_id:
        filters.append(AuditTrail.user_id == user_id)
    if action:
        filters.append(AuditTrail.action == action)
    if resource_type:
        filters.append(AuditTrail.resource_type == resource_type)
        
    if filters:
        query = query.filter(and_(*filters))
        
    # Count total
    count_query = select(func.count(AuditTrail.id))
    if filters:
        count_query = count_query.filter(and_(*filters))
    count_res = await db.execute(count_query)
    total = count_res.scalar() or 0
    
    # Get page
    res = await db.execute(query.offset(offset).limit(size))
    items = res.scalars().all()
    
    return {
        "items": items,
        "total": total,
        "page": page,
        "size": size,
        "pages": (total + size - 1) // size
    }
