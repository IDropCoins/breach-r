from app.routers.auth import router as auth_router
from app.routers.dashboard import router as dashboard_router
from app.routers.alerts import router as alerts_router
from app.routers.incidents import router as incidents_router
from app.routers.detection_rules import router as detection_rules_router
from app.routers.mitre import router as mitre_router
from app.routers.iocs import router as iocs_router
from app.routers.logs import router as logs_router
from app.routers.reports import router as reports_router
from app.routers.users import router as users_router
from app.routers.audit import router as audit_router

__all__ = [
    "auth_router",
    "dashboard_router",
    "alerts_router",
    "incidents_router",
    "detection_rules_router",
    "mitre_router",
    "iocs_router",
    "logs_router",
    "reports_router",
    "users_router",
    "audit_router",
]
