from fastapi import APIRouter, Depends, Query, HTTPException
from fastapi.responses import Response
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, and_
from sqlalchemy.orm import joinedload
from datetime import datetime, timedelta
import io
import csv
import json

from app.database import get_db
from app.dependencies import get_current_user
from app.models.user import User
from app.models.alert import Alert, SeverityType, AlertStatus
from app.models.incident import Incident, IncidentStatus

router = APIRouter(prefix="/reports", tags=["Reports"])

@router.get("/summary")
async def get_report_summary(
    start: datetime = Query(default=None),
    end: datetime = Query(default=None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if not start:
        start = datetime.utcnow() - timedelta(days=7)
    if not end:
        end = datetime.utcnow()

    # Total alerts
    alerts_res = await db.execute(
        select(func.count(Alert.id)).filter(
            and_(Alert.received_at >= start, Alert.received_at <= end)
        )
    )
    total_alerts = alerts_res.scalar() or 0

    # Total incidents
    inc_res = await db.execute(
        select(func.count(Incident.id)).filter(
            and_(Incident.detected_at >= start, Incident.detected_at <= end)
        )
    )
    total_incidents = inc_res.scalar() or 0

    # Resolved incidents
    resolved_res = await db.execute(
        select(func.count(Incident.id)).filter(
            and_(
                Incident.detected_at >= start,
                Incident.detected_at <= end,
                Incident.status == IncidentStatus.RESOLVED
            )
        )
    )
    resolved_incidents = resolved_res.scalar() or 0

    # Alerts by severity
    sev_res = await db.execute(
        select(Alert.severity, func.count(Alert.id))
        .filter(and_(Alert.received_at >= start, Alert.received_at <= end))
        .group_by(Alert.severity)
    )
    sev_counts = dict(sev_res.all())

    # Alerts by status
    status_res = await db.execute(
        select(Alert.status, func.count(Alert.id))
        .filter(and_(Alert.received_at >= start, Alert.received_at <= end))
        .group_by(Alert.status)
    )
    status_counts = dict(status_res.all())

    return {
        "timeframe": {"start": start.isoformat(), "end": end.isoformat()},
        "total_alerts": total_alerts,
        "total_incidents": total_incidents,
        "resolved_incidents": resolved_incidents,
        "severity_counts": {
            "critical": sev_counts.get(SeverityType.CRITICAL, 0),
            "high": sev_counts.get(SeverityType.HIGH, 0),
            "medium": sev_counts.get(SeverityType.MEDIUM, 0),
            "low": sev_counts.get(SeverityType.LOW, 0)
        },
        "status_counts": {k.value: v for k, v in status_counts.items()}
    }

@router.get("/export")
async def export_data(
    format: str = Query("json", regex="^(csv|json)$"),
    type: str = Query("alerts", regex="^(alerts|incidents)$"),
    start: datetime = Query(default=None),
    end: datetime = Query(default=None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if not start:
        start = datetime.utcnow() - timedelta(days=30)
    if not end:
        end = datetime.utcnow()

    if type == "alerts":
        query = select(Alert).filter(and_(Alert.received_at >= start, Alert.received_at <= end)).order_by(Alert.received_at.desc())
        res = await db.execute(query)
        items = res.scalars().all()
        
        if format == "json":
            data = [
                {
                    "id": str(x.id),
                    "received_at": x.received_at.isoformat(),
                    "title": x.title,
                    "severity": x.severity.value,
                    "status": x.status.value,
                    "source_ip": x.source_ip,
                    "dest_ip": x.dest_ip,
                    "agent_name": x.agent_name
                }
                for x in items
            ]
            return Response(content=json.dumps(data, indent=2), media_type="application/json", headers={"Content-Disposition": f"attachment; filename=alerts_export_{datetime.utcnow().strftime('%Y%m%d')}.json"})
        
        else: # csv
            output = io.StringIO()
            writer = csv.writer(output)
            writer.writerow(["ID", "Timestamp", "Title", "Severity", "Status", "Source IP", "Destination IP", "Agent Name"])
            for x in items:
                writer.writerow([x.id, x.received_at, x.title, x.severity.value, x.status.value, x.source_ip, x.dest_ip, x.agent_name])
            return Response(content=output.getvalue(), media_type="text/csv", headers={"Content-Disposition": f"attachment; filename=alerts_export_{datetime.utcnow().strftime('%Y%m%d')}.csv"})

    else: # incidents
        query = select(Incident).filter(and_(Incident.detected_at >= start, Incident.detected_at <= end)).order_by(Incident.detected_at.desc())
        res = await db.execute(query)
        items = res.scalars().all()
        
        if format == "json":
            data = [
                {
                    "id": str(x.id),
                    "incident_number": x.incident_number,
                    "title": x.title,
                    "severity": x.severity.value,
                    "status": x.status.value,
                    "detected_at": x.detected_at.isoformat(),
                    "resolved_at": x.resolved_at.isoformat() if x.resolved_at else None
                }
                for x in items
            ]
            return Response(content=json.dumps(data, indent=2), media_type="application/json", headers={"Content-Disposition": f"attachment; filename=incidents_export_{datetime.utcnow().strftime('%Y%m%d')}.json"})
        
        else: # csv
            output = io.StringIO()
            writer = csv.writer(output)
            writer.writerow(["ID", "Incident Number", "Title", "Severity", "Status", "Detected At", "Resolved At"])
            for x in items:
                writer.writerow([x.id, x.incident_number, x.title, x.severity.value, x.status.value, x.detected_at, x.resolved_at])
            return Response(content=output.getvalue(), media_type="text/csv", headers={"Content-Disposition": f"attachment; filename=incidents_export_{datetime.utcnow().strftime('%Y%m%d')}.csv"})
