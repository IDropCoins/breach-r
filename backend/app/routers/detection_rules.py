from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from sqlalchemy.orm import joinedload
import uuid
from datetime import datetime

from app.database import get_db
from app.dependencies import get_current_user, require_roles
from app.models.user import User, UserRole
from app.models.detection_rule import DetectionRule
from app.models.audit import AuditTrail
from app.schemas.detection_rule import (
    DetectionRuleOut,
    DetectionRuleCreate,
    DetectionRuleUpdate
)

router = APIRouter(prefix="/detection-rules", tags=["Detection Rules"])

@router.get("/", response_model=list[DetectionRuleOut])
async def get_detection_rules(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    query = select(DetectionRule).options(joinedload(DetectionRule.creator)).order_by(DetectionRule.created_at.desc())
    res = await db.execute(query)
    return res.scalars().all()

@router.post("/", response_model=DetectionRuleOut, status_code=201)
async def create_detection_rule(
    rule_data: DetectionRuleCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_roles([UserRole.ADMIN, UserRole.ANALYST]))
):
    # Check if id/name unique
    check_query = select(DetectionRule).filter(
        (DetectionRule.id == rule_data.id) | (DetectionRule.name == rule_data.name)
    )
    check_res = await db.execute(check_query)
    if check_res.scalar_one_or_none():
        raise HTTPException(
            status_code=400,
            detail="Rule ID or Name already exists"
        )
        
    rule = DetectionRule(
        id=rule_data.id,
        name=rule_data.name,
        description=rule_data.description,
        logic=rule_data.logic,
        severity=rule_data.severity,
        is_enabled=rule_data.is_enabled,
        action=rule_data.action,
        created_by=current_user.id,
        created_at=datetime.utcnow()
    )
    db.add(rule)
    
    # Audit log
    audit = AuditTrail(
        user_id=current_user.id,
        action="create_detection_rule",
        resource_type="DetectionRule",
        resource_id=rule.id,
        changes={"name": rule.name}
    )
    db.add(audit)
    await db.commit()
    
    # Reload with creator relation
    query = select(DetectionRule).options(joinedload(DetectionRule.creator)).filter_by(id=rule.id)
    full_res = await db.execute(query)
    return full_res.scalar_one()

@router.patch("/{rule_id}", response_model=DetectionRuleOut)
async def update_detection_rule(
    rule_id: str,
    update_data: DetectionRuleUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_roles([UserRole.ADMIN, UserRole.ANALYST]))
):
    query = select(DetectionRule).options(joinedload(DetectionRule.creator)).filter_by(id=rule_id)
    res = await db.execute(query)
    rule = res.scalar_one_or_none()
    
    if not rule:
        raise HTTPException(status_code=404, detail="Detection rule not found")
        
    changes = {}
    if update_data.name is not None:
        changes["name"] = (rule.name, update_data.name)
        rule.name = update_data.name
    if update_data.description is not None:
        rule.description = update_data.description
    if update_data.logic is not None:
        changes["logic"] = ("[hidden]", "[hidden]")
        rule.logic = update_data.logic
    if update_data.severity is not None:
        changes["severity"] = (rule.severity.value, update_data.severity.value)
        rule.severity = update_data.severity
    if update_data.is_enabled is not None:
        changes["is_enabled"] = (rule.is_enabled, update_data.is_enabled)
        rule.is_enabled = update_data.is_enabled
    if update_data.action is not None:
        rule.action = update_data.action
        
    db.add(rule)
    
    # Audit log
    audit = AuditTrail(
        user_id=current_user.id,
        action="update_detection_rule",
        resource_type="DetectionRule",
        resource_id=rule.id,
        changes=changes
    )
    db.add(audit)
    await db.commit()
    
    await db.refresh(rule)
    return rule

@router.delete("/{rule_id}", status_code=204)
async def delete_detection_rule(
    rule_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_roles([UserRole.ADMIN]))
):
    res = await db.execute(select(DetectionRule).filter_by(id=rule_id))
    rule = res.scalar_one_or_none()
    
    if not rule:
        raise HTTPException(status_code=404, detail="Detection rule not found")
        
    await db.delete(rule)
    
    # Audit log
    audit = AuditTrail(
        user_id=current_user.id,
        action="delete_detection_rule",
        resource_type="DetectionRule",
        resource_id=rule_id,
        changes={"name": rule.name}
    )
    db.add(audit)
    await db.commit()
    
    return None
