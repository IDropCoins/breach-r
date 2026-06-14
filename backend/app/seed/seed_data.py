import uuid
import logging
from datetime import datetime, timedelta
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.user import User, UserRole
from app.models.detection_rule import DetectionRule
from app.models.mitre import MitreTechnique
from app.models.alert import Alert, SeverityType, AlertStatus
from app.models.incident import Incident, IncidentStatus, IncidentAlert, IncidentMitre
from app.models.ioc import IOC, IOCType
from app.models.log_entry import LogEntry, LogLevel
from app.services.auth_service import get_password_hash
from app.seed.mitre_attack import TECHNIQUES

logger = logging.getLogger("seed")

async def seed_database(db: AsyncSession):
    # 1. Check if users already exist
    user_check = await db.execute(select(User).limit(1))
    if user_check.scalar_one_or_none():
        logger.info("Database already seeded. Skipping...")
        return

    logger.info("Seeding database...")

    # 2. Seed Users
    admin_user = User(
        id=uuid.uuid4(),
        email="admin@breach-r.io",
        password_hash=get_password_hash("BreachR2026!"),
        full_name="BreachR Administrator",
        role=UserRole.ADMIN,
        is_active=True,
        created_at=datetime.utcnow() - timedelta(days=10)
    )
    analyst_user = User(
        id=uuid.uuid4(),
        email="analyst@breach-r.io",
        password_hash=get_password_hash("Analyst2026!"),
        full_name="Lead Analyst",
        role=UserRole.ANALYST,
        is_active=True,
        created_at=datetime.utcnow() - timedelta(days=10)
    )
    viewer_user = User(
        id=uuid.uuid4(),
        email="viewer@breach-r.io",
        password_hash=get_password_hash("Viewer2026!"),
        full_name="Executive Viewer",
        role=UserRole.VIEWER,
        is_active=True,
        created_at=datetime.utcnow() - timedelta(days=10)
    )
    db.add_all([admin_user, analyst_user, viewer_user])
    await db.flush() # populate IDs

    # 3. Seed MITRE Techniques
    for tech in TECHNIQUES:
        db.add(MitreTechnique(
            technique_id=tech["technique_id"],
            tactic=tech["tactic"],
            technique_name=tech["technique_name"],
            description=tech["description"],
            url=tech["url"],
            is_subtechnique=tech["is_subtechnique"]
        ))
    await db.flush()

    # 4. Seed Sample Detection Rules
    rules = [
        DetectionRule(
            id="RULE-SSH-BRUTE",
            name="SSH Brute Force Attempt",
            description="Detects multiple SSH failed authentications from a single source host within 1 minute.",
            logic="select count(*) from logs where source='auth' and message like '%Failed password%' group by source_ip having count(*) > 5",
            severity=SeverityType.HIGH,
            is_enabled=True,
            action="alert",
            created_by=admin_user.id
        ),
        DetectionRule(
            id="RULE-PORT-SCAN",
            name="Network Port Scanning",
            description="Detects connection attempts to 10+ distinct ports from a single source IP in 1 minute.",
            logic="select count(distinct dest_port) from logs where source='firewall' group by source_ip having count(*) > 10",
            severity=SeverityType.MEDIUM,
            is_enabled=True,
            action="alert",
            created_by=admin_user.id
        ),
        DetectionRule(
            id="RULE-FAILED-LOGIN",
            name="Multiple Failed Administrative Logins",
            description="Detects repeated administrative login failures across core authentication servers.",
            logic="select count(*) from logs where target_user='admin' and status='failure' group by source_ip having count(*) > 3",
            severity=SeverityType.HIGH,
            is_enabled=True,
            action="alert",
            created_by=admin_user.id
        ),
        DetectionRule(
            id="RULE-PRIV-ESC",
            name="Privilege Escalation Attempt",
            description="Detects attempts to execute commands with administrative privileges or unauthorized sudo usage.",
            logic="select * from logs where source='auth' and message like '%NOT in sudoers%'",
            severity=SeverityType.CRITICAL,
            is_enabled=True,
            action="alert",
            created_by=admin_user.id
        ),
        DetectionRule(
            id="RULE-MALWARE",
            name="Malware Execution Detected",
            description="Detects known malware signatures quarantined or blocked by endpoint protection systems.",
            logic="select * from logs where source='antivirus' and action='quarantine'",
            severity=SeverityType.CRITICAL,
            is_enabled=True,
            action="alert",
            created_by=admin_user.id
        ),
        DetectionRule(
            id="RULE-POWERSHELL",
            name="Suspicious PowerShell Activity",
            description="Detects PowerShell command lines utilizing execution policy bypass and base64 encoded payloads.",
            logic="select * from logs where process_name='powershell.exe' and (args like '%-EncodedCommand%' or args like '%-ep bypass%')",
            severity=SeverityType.HIGH,
            is_enabled=True,
            action="alert",
            created_by=admin_user.id
        ),
        DetectionRule(
            id="RULE-WEB-ATTACK",
            name="Web Application Attack Detected",
            description="Detects SQL injection, XSS, or path traversal patterns within HTTP request queries or body parameters.",
            logic="select * from logs where source='web_server' and (url like '%UNION SELECT%' or url like '%<script>%' or url like '%../%')",
            severity=SeverityType.MEDIUM,
            is_enabled=True,
            action="alert",
            created_by=admin_user.id
        )
    ]
    db.add_all(rules)
    await db.flush()

    # 5. Seed initial IOCs
    iocs = [
        IOC(
            id=uuid.uuid4(),
            ioc_type=IOCType.IP,
            value="185.220.101.4",
            threat_level=SeverityType.HIGH,
            source="Tor Exit Node Intelligence List",
            description="Known Tor exit node used in brute force operations.",
            is_active=True,
            created_by=analyst_user.id,
            created_at=datetime.utcnow() - timedelta(days=2)
        ),
        IOC(
            id=uuid.uuid4(),
            ioc_type=IOCType.DOMAIN,
            value="malicious-domain.com",
            threat_level=SeverityType.CRITICAL,
            source="AbuseCH Domain Blocklist",
            description="Active C2 domain hosting ransomware scripts.",
            is_active=True,
            created_by=analyst_user.id,
            created_at=datetime.utcnow() - timedelta(days=1),
            expires_at=datetime.utcnow() + timedelta(days=30)
        ),
        IOC(
            id=uuid.uuid4(),
            ioc_type=IOCType.HASH_SHA256,
            value="d15c7e1b4c90e668e7d23d88195a6b09",
            threat_level=SeverityType.CRITICAL,
            source="VirusTotal Core Signatures",
            description="SHA256 hash of malicious executable downloader.",
            is_active=True,
            created_by=analyst_user.id,
            created_at=datetime.utcnow() - timedelta(hours=6)
        )
    ]
    db.add_all(iocs)
    await db.flush()

    # 6. Seed Initial Alerts
    alert1 = Alert(
        id=uuid.uuid4(),
        received_at=datetime.utcnow() - timedelta(hours=10),
        severity_level=3,
        severity=SeverityType.HIGH,
        title="SSH Brute Force Attempt",
        description="Multiple failed SSH login attempts detected from a single source host within 1 minute.",
        source_ip="185.220.101.4",
        dest_ip="172.16.50.10",
        dest_port=22,
        agent_name="linux-prod-srv-01",
        agent_ip="172.16.50.10",
        log_source="syslog",
        rule_id="RULE-SSH-BRUTE",
        raw_log={"service": "sshd", "failures": 14, "target_user": "root"},
        status=AlertStatus.ACKNOWLEDGED,
        assigned_to=analyst_user.id
    )

    alert2 = Alert(
        id=uuid.uuid4(),
        received_at=datetime.utcnow() - timedelta(hours=5),
        severity_level=4,
        severity=SeverityType.CRITICAL,
        title="Malware Execution Detected",
        description="Antivirus system blocked execution of a known malicious binary on analyst endpoint.",
        source_ip="192.168.1.104",
        dest_ip="192.168.1.104",
        agent_name="laptop-analyst-04",
        agent_ip="192.168.1.104",
        log_source="crowdstrike",
        rule_id="RULE-MALWARE",
        raw_log={"file_path": "C:\\Users\\analyst1\\Downloads\\invoice_pdf.exe", "hash": "d15c7e1b4c90e668e7d23d88195a6b09"},
        status=AlertStatus.INVESTIGATING,
        assigned_to=analyst_user.id
    )

    alert3 = Alert(
        id=uuid.uuid4(),
        received_at=datetime.utcnow() - timedelta(hours=1),
        severity_level=2,
        severity=SeverityType.MEDIUM,
        title="Web Application Attack Detected",
        description="HTTP request to public endpoint containing potential SQL injection payload.",
        source_ip="91.241.19.82",
        dest_ip="172.16.50.12",
        dest_port=80,
        agent_name="nginx-ingress-01",
        agent_ip="172.16.50.12",
        log_source="nginx_access",
        rule_id="RULE-WEB-ATTACK",
        raw_log={"method": "GET", "url": "/api/v1/items?id=1%20UNION%20SELECT%20username"},
        status=AlertStatus.NEW
    )
    db.add_all([alert1, alert2, alert3])
    await db.flush()

    # 7. Seed Initial Incident
    incident = Incident(
        id=uuid.uuid4(),
        incident_number="IR-2026-001",
        title="Suspicious Remote SSH Attack & Antivirus Escalation",
        description="Brute force activity detected from Tor Exit Node targeting Linux server, followed by antivirus detection on analyst station linked to credential downloads.",
        severity=SeverityType.HIGH,
        status=IncidentStatus.INVESTIGATING,
        created_by_id=analyst_user.id,
        assigned_to_id=analyst_user.id,
        detected_at=datetime.utcnow() - timedelta(hours=9)
    )
    db.add(incident)
    await db.flush()

    # Link alerts and techniques to the incident
    # Link alerts
    db.add(IncidentAlert(incident_id=incident.id, alert_id=alert1.id))
    db.add(IncidentAlert(incident_id=incident.id, alert_id=alert2.id))

    # Link MITRE Techniques (T1110.001 Brute Force)
    tech1_res = await db.execute(select(MitreTechnique).filter_by(technique_id="T1110.001"))
    tech1 = tech1_res.scalar_one_or_none()
    
    # Check if technique exists before linking
    if tech1:
        db.add(IncidentMitre(incident_id=incident.id, technique_id="T1110.001"))

    # Also seed a couple of raw logs
    logs = [
        LogEntry(
            id=uuid.uuid4(),
            timestamp=datetime.utcnow() - timedelta(minutes=45),
            source="firewall",
            hostname="firewall-core",
            log_level=LogLevel.INFO,
            message="TCP connection allowed: 192.168.10.45:49182 -> 10.0.10.100:443 [SYN]",
            metadata_={"proto": "TCP", "source_ip": "192.168.10.45", "dest_ip": "10.0.10.100", "dest_port": 443},
            source_ip="192.168.10.45"
        ),
        LogEntry(
            id=uuid.uuid4(),
            timestamp=datetime.utcnow() - timedelta(minutes=15),
            source="web_server",
            hostname="nginx-ingress-01",
            log_level=LogLevel.INFO,
            message='GET /api/v1/auth/me HTTP/1.1" 200 45 "http://localhost:3000" "Mozilla/5.0"',
            metadata_={"method": "GET", "url": "/api/v1/auth/me", "status": 200},
            source_ip="127.0.0.1"
        )
    ]
    db.add_all(logs)

    await db.commit()
    logger.info("Seeding complete.")
