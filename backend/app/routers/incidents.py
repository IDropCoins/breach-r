from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, and_
from sqlalchemy.orm import joinedload
import uuid
from datetime import datetime

from app.database import get_db
from app.dependencies import get_current_user
from app.models.user import User
from app.models.incident import Incident, IncidentStatus, IncidentMitre, IncidentAlert
from app.models.alert import Alert, SeverityType
from app.models.mitre import MitreTechnique
from app.models.audit import AuditTrail
from app.schemas.incident import IncidentOut, IncidentCreate, IncidentUpdate, IncidentPaginationOut
from app.services.websocket_manager import manager

router = APIRouter(prefix="/incidents", tags=["Incidents"])

@router.get("/", response_model=IncidentPaginationOut)
async def get_incidents(
    status: IncidentStatus | None = Query(None),
    severity: SeverityType | None = Query(None),
    page: int = Query(1, ge=1),
    size: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    offset = (page - 1) * size
    query = (
        select(Incident)
        .options(
            joinedload(Incident.creator),
            joinedload(Incident.assigned_user),
            joinedload(Incident.alerts),
            joinedload(Incident.mitre_techniques)
        )
        .order_by(Incident.detected_at.desc())
    )
    
    filters = []
    if status:
        filters.append(Incident.status == status)
    if severity:
        filters.append(Incident.severity == severity)
        
    if filters:
        query = query.filter(and_(*filters))
        
    # Count total
    count_query = select(func.count(Incident.id))
    if filters:
        count_query = count_query.filter(and_(*filters))
    count_res = await db.execute(count_query)
    total = count_res.scalar() or 0
    
    # Get page
    res = await db.execute(query.offset(offset).limit(size))
    items = res.scalars().unique().all()
    
    return {
        "items": items,
        "total": total,
        "page": page,
        "size": size,
        "pages": (total + size - 1) // size
    }

@router.post("/", response_model=IncidentOut)
async def create_incident(
    incident_data: IncidentCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # Generate unique Incident Number
    year = datetime.utcnow().strftime("%Y")
    count_res = await db.execute(select(func.count(Incident.id)))
    count = count_res.scalar() or 0
    inc_num = f"IR-{year}-{count + 1:03d}"
    
    incident = Incident(
        id=uuid.uuid4(),
        incident_number=inc_num,
        title=incident_data.title,
        description=incident_data.description,
        severity=incident_data.severity,
        status=IncidentStatus.DETECTED,
        created_by_id=current_user.id,
        assigned_to_id=incident_data.assigned_to_id or current_user.id,
        detected_at=datetime.utcnow()
    )
    db.add(incident)
    await db.flush() # Populate incident ID
    
    # Link alerts
    for alert_id in incident_data.alert_ids:
        db.add(Alert.incidents.association_proxy.target_class(incident_id=incident.id, alert_id=alert_id))
        
    # Link MITRE techniques
    for tech_id in incident_data.mitre_technique_ids:
        # Check technique exists
        tech_check = await db.execute(select(MitreTechnique).filter_by(technique_id=tech_id))
        if tech_check.scalar_one_or_none():
            db.add(MitreTechnique.incidents.association_proxy.target_class(incident_id=incident.id, technique_id=tech_id))
            
    # Audit log
    audit = AuditTrail(
        user_id=current_user.id,
        action="create_incident",
        resource_type="Incident",
        resource_id=str(incident.id),
        changes={"incident_number": inc_num}
    )
    db.add(audit)
    await db.commit()
    
    # Broadcast websocket notification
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
    
    # Reload full incident
    query = (
        select(Incident)
        .options(
            joinedload(Incident.creator),
            joinedload(Incident.assigned_user),
            joinedload(Incident.alerts),
            joinedload(Incident.mitre_techniques)
        )
        .filter(Incident.id == incident.id)
    )
    full_res = await db.execute(query)
    return full_res.scalar_one()

@router.get("/{incident_id}", response_model=IncidentOut)
async def get_incident_detail(
    incident_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    query = (
        select(Incident)
        .options(
            joinedload(Incident.creator),
            joinedload(Incident.assigned_user),
            joinedload(Incident.alerts),
            joinedload(Incident.mitre_techniques)
        )
        .filter(Incident.id == incident_id)
    )
    res = await db.execute(query)
    incident = res.scalar_one_or_none()
    
    if not incident:
        raise HTTPException(status_code=404, detail="Incident not found")
        
    return incident

@router.patch("/{incident_id}", response_model=IncidentOut)
async def update_incident(
    incident_id: uuid.UUID,
    update_data: IncidentUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    query = (
        select(Incident)
        .options(
            joinedload(Incident.creator),
            joinedload(Incident.assigned_user),
            joinedload(Incident.alerts),
            joinedload(Incident.mitre_techniques)
        )
        .filter(Incident.id == incident_id)
    )
    res = await db.execute(query)
    incident = res.scalar_one_or_none()
    
    if not incident:
        raise HTTPException(status_code=404, detail="Incident not found")
        
    changes = {}
    if update_data.title is not None:
        changes["title"] = (incident.title, update_data.title)
        incident.title = update_data.title
    if update_data.description is not None:
        incident.description = update_data.description
    if update_data.severity is not None:
        changes["severity"] = (incident.severity.value, update_data.severity.value)
        incident.severity = update_data.severity
    if update_data.status is not None:
        changes["status"] = (incident.status.value, update_data.status.value)
        incident.status = update_data.status
        if update_data.status in [IncidentStatus.RESOLVED, IncidentStatus.CLOSED]:
            incident.resolved_at = datetime.utcnow()
    if update_data.assigned_to_id is not None:
        changes["assigned_to_id"] = (str(incident.assigned_to_id) if incident.assigned_to_id else None, str(update_data.assigned_to_id))
        incident.assigned_to_id = update_data.assigned_to_id
    if update_data.resolution_notes is not None:
        incident.resolution_notes = update_data.resolution_notes
        
    db.add(incident)
    
    # Audit log
    audit = AuditTrail(
        user_id=current_user.id,
        action="update_incident",
        resource_type="Incident",
        resource_id=str(incident.id),
        changes=changes
    )
    db.add(audit)
    await db.commit()
    
    # Broadcast update via Websocket
    await manager.broadcast({
        "event": "incident_update",
        "data": {
            "id": str(incident.id),
            "status": incident.status.value,
            "severity": incident.severity.value,
            "assigned_to_id": str(incident.assigned_to_id) if incident.assigned_to_id else None
        }
    })
    
    # Refresh and return
    await db.refresh(incident)
    return incident

@router.post("/{incident_id}/mitre", response_model=IncidentOut)
async def link_mitre_technique(
    incident_id: uuid.UUID,
    technique_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    incident_res = await db.execute(select(Incident).filter_by(id=incident_id))
    incident = incident_res.scalar_one_or_none()
    if not incident:
        raise HTTPException(status_code=404, detail="Incident not found")
        
    tech_res = await db.execute(select(MitreTechnique).filter_by(technique_id=technique_id))
    tech = tech_res.scalar_one_or_none()
    if not tech:
        raise HTTPException(status_code=404, detail="MITRE Technique not found")
        
    # Check if link already exists
    link_res = await db.execute(
        select(IncidentMitre).filter_by(incident_id=incident_id, technique_id=technique_id)
    )
    if not link_res.scalar_one_or_none():
        db.add(MitreTechnique.incidents.association_proxy.target_class(incident_id=incident.id, technique_id=technique_id))
        
        # Audit log
        audit = AuditTrail(
            user_id=current_user.id,
            action="link_mitre",
            resource_type="Incident",
            resource_id=str(incident.id),
            changes={"technique_id": technique_id}
        )
        db.add(audit)
        await db.commit()
        
    # Reload full incident
    query = (
        select(Incident)
        .options(
            joinedload(Incident.creator),
            joinedload(Incident.assigned_user),
            joinedload(Incident.alerts),
            joinedload(Incident.mitre_techniques)
        )
        .filter(Incident.id == incident_id)
    )
    full_res = await db.execute(query)
    return full_res.scalar_one()

@router.delete("/{incident_id}/mitre/{technique_id}", response_model=IncidentOut)
async def unlink_mitre_technique(
    incident_id: uuid.UUID,
    technique_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    incident_res = await db.execute(select(Incident).filter_by(id=incident_id))
    incident = incident_res.scalar_one_or_none()
    if not incident:
        raise HTTPException(status_code=404, detail="Incident not found")
        
    # Retrieve connection
    link_res = await db.execute(
        select(IncidentMitre).filter_by(incident_id=incident_id, technique_id=technique_id)
    )
    link = link_res.scalar_one_or_none()
    
    if link:
        await db.delete(link)
        
        # Audit log
        audit = AuditTrail(
            user_id=current_user.id,
            action="unlink_mitre",
            resource_type="Incident",
            resource_id=str(incident.id),
            changes={"technique_id": technique_id}
        )
        db.add(audit)
        await db.commit()
        
    # Reload full incident
    query = (
        select(Incident)
        .options(
            joinedload(Incident.creator),
            joinedload(Incident.assigned_user),
            joinedload(Incident.alerts),
            joinedload(Incident.mitre_techniques)
        )
        .filter(Incident.id == incident_id)
    )
    full_res = await db.execute(query)
    return full_res.scalar_one()
