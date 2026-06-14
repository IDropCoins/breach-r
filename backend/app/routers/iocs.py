from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, and_
from sqlalchemy.orm import joinedload
import uuid
from datetime import datetime

from app.database import get_db
from app.dependencies import get_current_user, require_roles
from app.models.user import User, UserRole
from app.models.ioc import IOC, IOCType
from app.models.audit import AuditTrail
from app.schemas.ioc import IOCOut, IOCCreate, IOCUpdate, IOCCheckResponse, IOCCheckRequest

router = APIRouter(prefix="/iocs", tags=["IOC Repository"])

@router.get("/", response_model=list[IOCOut])
async def get_iocs(
    ioc_type: IOCType | None = Query(None),
    is_active: bool | None = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    query = select(IOC).options(joinedload(IOC.creator)).order_by(IOC.created_at.desc())
    
    filters = []
    if ioc_type:
        filters.append(IOC.ioc_type == ioc_type)
    if is_active is not None:
        filters.append(IOC.is_active == is_active)
        
    if filters:
        query = query.filter(and_(*filters))
        
    res = await db.execute(query)
    return res.scalars().all()

@router.post("/", response_model=IOCOut, status_code=201)
async def create_ioc(
    ioc_data: IOCCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_roles([UserRole.ADMIN, UserRole.ANALYST]))
):
    ioc = IOC(
        id=uuid.uuid4(),
        ioc_type=ioc_data.ioc_type,
        value=ioc_data.value,
        threat_level=ioc_data.threat_level,
        source=ioc_data.source,
        description=ioc_data.description,
        is_active=ioc_data.is_active,
        expires_at=ioc_data.expires_at,
        created_by=current_user.id,
        created_at=datetime.utcnow()
    )
    db.add(ioc)
    
    # Audit log
    audit = AuditTrail(
        user_id=current_user.id,
        action="create_ioc",
        resource_type="IOC",
        resource_id=str(ioc.id),
        changes={"value": ioc.value, "type": ioc.ioc_type.value}
    )
    db.add(audit)
    await db.commit()
    
    # Reload to get creator user
    query = select(IOC).options(joinedload(IOC.creator)).filter_by(id=ioc.id)
    full_res = await db.execute(query)
    return full_res.scalar_one()

@router.patch("/{ioc_id}", response_model=IOCOut)
async def update_ioc(
    ioc_id: uuid.UUID,
    update_data: IOCUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_roles([UserRole.ADMIN, UserRole.ANALYST]))
):
    query = select(IOC).options(joinedload(IOC.creator)).filter_by(id=ioc_id)
    res = await db.execute(query)
    ioc = res.scalar_one_or_none()
    
    if not ioc:
        raise HTTPException(status_code=404, detail="IOC not found")
        
    changes = {}
    if update_data.ioc_type is not None:
        ioc.ioc_type = update_data.ioc_type
    if update_data.value is not None:
        changes["value"] = (ioc.value, update_data.value)
        ioc.value = update_data.value
    if update_data.threat_level is not None:
        changes["threat_level"] = (ioc.threat_level.value, update_data.threat_level.value)
        ioc.threat_level = update_data.threat_level
    if update_data.source is not None:
        ioc.source = update_data.source
    if update_data.description is not None:
        ioc.description = update_data.description
    if update_data.is_active is not None:
        changes["is_active"] = (ioc.is_active, update_data.is_active)
        ioc.is_active = update_data.is_active
    if update_data.expires_at is not None:
        ioc.expires_at = update_data.expires_at
        
    db.add(ioc)
    
    # Audit log
    audit = AuditTrail(
        user_id=current_user.id,
        action="update_ioc",
        resource_type="IOC",
        resource_id=str(ioc.id),
        changes=changes
    )
    db.add(audit)
    await db.commit()
    
    await db.refresh(ioc)
    return ioc

@router.delete("/{ioc_id}", status_code=204)
async def delete_ioc(
    ioc_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_roles([UserRole.ADMIN]))
):
    res = await db.execute(select(IOC).filter_by(id=ioc_id))
    ioc = res.scalar_one_or_none()
    
    if not ioc:
        raise HTTPException(status_code=404, detail="IOC not found")
        
    await db.delete(ioc)
    
    # Audit log
    audit = AuditTrail(
        user_id=current_user.id,
        action="delete_ioc",
        resource_type="IOC",
        resource_id=str(ioc_id),
        changes={"value": ioc.value}
    )
    db.add(audit)
    await db.commit()
    
    return None

@router.post("/check", response_model=IOCCheckResponse)
async def check_ioc_value(
    request: IOCCheckRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # Search for an active IOC matching the value (case-insensitive)
    query = (
        select(IOC)
        .options(joinedload(IOC.creator))
        .filter(
            and_(
                IOC.is_active == True,
                func.lower(IOC.value) == func.lower(request.value)
            )
        )
    )
    res = await db.execute(query)
    ioc = res.scalar_one_or_none()
    
    if ioc:
        return IOCCheckResponse(matched=True, ioc=ioc)
    else:
        return IOCCheckResponse(matched=False, ioc=None)
