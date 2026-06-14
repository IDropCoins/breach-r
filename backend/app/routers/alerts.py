from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, and_, update
from sqlalchemy.orm import joinedload
import uuid
from datetime import datetime

from app.database import get_db
from app.dependencies import get_current_user
from app.models.user import User
from app.models.alert import Alert, SeverityType, AlertStatus
from app.models.incident import Incident, IncidentStatus
from app.models.audit import AuditTrail
from app.schemas.alert import AlertOut, AlertUpdate, AlertPaginationOut
from app.schemas.incident import IncidentOut
from app.services.websocket_manager import manager

router = APIRouter(prefix="/alerts", tags=["Alerts"])

@router.get("/", response_model=AlertPaginationOut)
async def get_alerts(
    severity: SeverityType | None = Query(None),
    status: AlertStatus | None = Query(None),
    search: str | None = Query(None),
    page: int = Query(1, ge=1),
    size: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    offset = (page - 1) * size
    query = select(Alert).options(joinedload(Alert.assigned_user)).order_by(Alert.received_at.desc())
    
    filters = []
    if severity:
        filters.append(Alert.severity == severity)
    if status:
        filters.append(Alert.status == status)
    if search:
        filters.append(
            Alert.title.ilike(f"%{search}%") | 
            Alert.description.ilike(f"%{search}%") | 
            Alert.source_ip.ilike(f"%{search}%") |
            Alert.agent_name.ilike(f"%{search}%")
        )
        
    if filters:
        query = query.filter(and_(*filters))
        
    # Count total
    count_query = select(func.count(Alert.id))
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

@router.get("/{alert_id}", response_model=AlertOut)
async def get_alert_detail(
    alert_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    query = select(Alert).options(joinedload(Alert.assigned_user)).filter(Alert.id == alert_id)
    res = await db.execute(query)
    alert = res.scalar_one_or_none()
    
    if not alert:
        raise HTTPException(status_code=404, detail="Alert not found")
        
    return alert

@router.patch("/{alert_id}", response_model=AlertOut)
async def update_alert(
    alert_id: uuid.UUID,
    update_data: AlertUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    query = select(Alert).options(joinedload(Alert.assigned_user)).filter(Alert.id == alert_id)
    res = await db.execute(query)
    alert = res.scalar_one_or_none()
    
    if not alert:
        raise HTTPException(status_code=404, detail="Alert not found")
        
    changes = {}
    if update_data.status is not None:
        changes["status"] = (alert.status.value, update_data.status.value)
        alert.status = update_data.status
        if update_data.status == AlertStatus.RESOLVED:
            alert.resolved_at = datetime.utcnow()
            
    if update_data.assigned_to is not None:
        changes["assigned_to"] = (str(alert.assigned_to) if alert.assigned_to else None, str(update_data.assigned_to))
        alert.assigned_to = update_data.assigned_to
        
    db.add(alert)
    
    # Audit trail
    audit = AuditTrail(
        user_id=current_user.id,
        action="update_alert",
        resource_type="Alert",
        resource_id=str(alert.id),
        changes=changes
    )
    db.add(audit)
    await db.commit()
    
    # Broadcast status change
    await manager.broadcast({
        "event": "alert_update",
        "data": {
            "id": str(alert.id),
            "status": alert.status.value,
            "assigned_to": str(alert.assigned_to) if alert.assigned_to else None
        }
    })
    
    # Refresh alert to load assigned user relationship
    await db.refresh(alert)
    return alert

@router.post("/{alert_id}/escalate", response_model=IncidentOut)
async def escalate_alert_to_incident(
    alert_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # Retrieve Alert
    alert_res = await db.execute(select(Alert).filter_by(id=alert_id))
    alert = alert_res.scalar_one_or_none()
    
    if not alert:
        raise HTTPException(status_code=404, detail="Alert not found")
        
    # Generate unique Incident Number
    year = datetime.utcnow().strftime("%Y")
    count_res = await db.execute(select(func.count(Incident.id)))
    count = count_res.scalar() or 0
    inc_num = f"IR-{year}-{count + 1:03d}"
    
    # Create Incident
    incident = Incident(
        id=uuid.uuid4(),
        incident_number=inc_num,
        title=f"Escalated: {alert.title}",
        description=f"Incident generated automatically from alert '{alert.title}' (ID: {alert.id}).\n\nAlert Description: {alert.description}",
        severity=alert.severity,
        status=IncidentStatus.DETECTED,
        created_by_id=current_user.id,
        assigned_to_id=current_user.id,
        detected_at=datetime.utcnow()
    )
    db.add(incident)
    await db.flush() # Populate incident ID
    
    # Link Alert to Incident using secondary table
    db.add(Alert.incidents.association_proxy.target_class(incident_id=incident.id, alert_id=alert.id))
    
    # Update alert status
    alert.status = AlertStatus.INVESTIGATING
    alert.assigned_to = current_user.id
    db.add(alert)
    
    # Audit Log
    audit = AuditTrail(
        user_id=current_user.id,
        action="escalate_alert",
        resource_type="Incident",
        resource_id=str(incident.id),
        changes={"alert_id": str(alert.id), "incident_number": inc_num}
    )
    db.add(audit)
    await db.commit()
    
    # Broadcast incident creation and alert update
    await manager.broadcast({
        "event": "incident_new",
        "data": {
            "id": str(incident.id),
            "incident_number": incident.incident_number,
            "title": incident.title,
            "severity": incident.severity.value,
            "status": incident.status.value,
            "detected_at": incident.detected_at.isoformat()
        }
    })
    
    await manager.broadcast({
        "event": "alert_update",
        "data": {
            "id": str(alert.id),
            "status": alert.status.value,
            "assigned_to": str(alert.assigned_to)
        }
    })
    
    # Fetch full incident back to return
    query = select(Incident).options(
        joinedload(Incident.creator),
        joinedload(Incident.assigned_user),
        joinedload(Incident.alerts),
        joinedload(Incident.mitre_techniques)
    ).filter(Incident.id == incident.id)
    full_inc_res = await db.execute(query)
    
    return full_inc_res.scalar_one()

@router.post("/bulk-action")
async def bulk_action_alerts(
    alert_ids: list[uuid.UUID],
    action: AlertStatus,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if not alert_ids:
        return {"detail": "No alert IDs provided"}
        
    resolved_at = datetime.utcnow() if action == AlertStatus.RESOLVED else None
    
    # Update status for all matching alerts
    query = (
        update(Alert)
        .where(Alert.id.in_(alert_ids))
        .values(
            status=action,
            resolved_at=resolved_at,
            assigned_to=current_user.id
        )
    )
    await db.execute(query)
    
    # Audit Log
    audit = AuditTrail(
        user_id=current_user.id,
        action="bulk_alert_action",
        resource_type="Alert",
        changes={"alert_ids": [str(x) for x in alert_ids], "action": action.value}
    )
    db.add(audit)
    await db.commit()
    
    # Broadcast updates via WebSockets
    for alert_id in alert_ids:
        await manager.broadcast({
            "event": "alert_update",
            "data": {
                "id": str(alert_id),
                "status": action.value,
                "assigned_to": str(current_user.id)
            }
        })
        
    return {"detail": f"Successfully updated {len(alert_ids)} alerts to {action.value}"}
