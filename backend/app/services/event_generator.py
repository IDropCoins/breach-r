import asyncio
import random
from datetime import datetime, timedelta
import logging
import uuid
from sqlalchemy import select, update
from sqlalchemy.ext.asyncio import AsyncSession
from app.database import async_session_maker
from app.models.alert import Alert, SeverityType, AlertStatus
from app.models.log_entry import LogEntry, LogLevel
from app.models.detection_rule import DetectionRule
from app.services.websocket_manager import manager

logger = logging.getLogger("event_generator")

# Target scenarios for simulating security events
SCENARIOS = [
    {
        "rule_id": "RULE-SSH-BRUTE",
        "title": "SSH Brute Force Attempt",
        "description": "Multiple failed SSH login attempts detected from a single source IP targeting root account.",
        "severity": SeverityType.HIGH,
        "severity_level": 3,
        "source": "auth",
        "log_source": "syslog",
        "hostname": "linux-prod-srv-01",
        "message_template": "Failed password for invalid user root from {source_ip} port {dest_port} ssh2",
        "raw_template": {
            "service": "sshd",
            "pam_status": "authentication failure",
            "uid": 0,
            "user": "root"
        }
    },
    {
        "rule_id": "RULE-PORT-SCAN",
        "title": "Network Port Scanning",
        "description": "Rapid connections to multiple destination ports detected from a single source IP indicating reconnaissance activity.",
        "severity": SeverityType.MEDIUM,
        "severity_level": 2,
        "source": "firewall",
        "log_source": "pfsense",
        "hostname": "firewall-core",
        "message_template": "TCP connection attempt: {source_ip}:{source_port} -> {dest_ip}:{dest_port} [SYN]",
        "raw_template": {
            "proto": "TCP",
            "flags": "S",
            "interface": "wan"
        }
    },
    {
        "rule_id": "RULE-FAILED-LOGIN",
        "title": "Multiple Failed Administrative Logins",
        "description": "Repeated login failures detected for user admin on the primary active directory controller.",
        "severity": SeverityType.HIGH,
        "severity_level": 3,
        "source": "active_directory",
        "log_source": "windows_event_log",
        "hostname": "dc-prod-01",
        "message_template": "An account failed to log on. SubjectUser: admin, Workstation: {hostname}, ErrorCode: 0xC000006D",
        "raw_template": {
            "event_id": 4625,
            "logon_type": 3,
            "target_user": "admin"
        }
    },
    {
        "rule_id": "RULE-PRIV-ESC",
        "title": "Privilege Escalation Attempt",
        "description": "Unauthorized attempt to run command with sudo privileges by standard user.",
        "severity": SeverityType.CRITICAL,
        "severity_level": 4,
        "source": "auth",
        "log_source": "secure_log",
        "hostname": "web-prod-srv-02",
        "message_template": "analyst1 : user NOT in sudoers ; TTY=pts/1 ; PWD=/home/analyst1 ; USER=root ; COMMAND=/bin/vi /etc/shadow",
        "raw_template": {
            "user": "analyst1",
            "target_user": "root",
            "terminal": "pts/1"
        }
    },
    {
        "rule_id": "RULE-MALWARE",
        "title": "Malware Execution Detected",
        "description": "Antivirus system blocked execution of a known malicious binary on analyst endpoint.",
        "severity": SeverityType.CRITICAL,
        "severity_level": 4,
        "source": "antivirus",
        "log_source": "crowdstrike",
        "hostname": "laptop-analyst-04",
        "message_template": "Malicious file detected and quarantined: C:\\Users\\analyst1\\Downloads\\invoice_pdf.exe. Threat signature: Trojan.Generic.Win32",
        "raw_template": {
            "action": "quarantine",
            "file_path": "C:\\Users\\analyst1\\Downloads\\invoice_pdf.exe",
            "hash": "d15c7e1b4c90e668e7d23d88195a6b09",
            "sig": "Trojan.Generic.Win32"
        }
    },
    {
        "rule_id": "RULE-POWERSHELL",
        "title": "Suspicious PowerShell Activity",
        "description": "PowerShell executed with bypass flags and encoded commands, often indicative of script-based attacks.",
        "severity": SeverityType.HIGH,
        "severity_level": 3,
        "source": "endpoint",
        "log_source": "sysmon",
        "hostname": "win-workstation-10",
        "message_template": "PowerShell.exe -ExecutionPolicy Bypass -NoProfile -EncodedCommand SUVYIChOZXctT2JqZWN0IFN5c3RlbS5OZXQuV2ViQ2xpZW50KS5Eb3dubG9hZFN0cmluZygnaHR0cDovL21hbGljaW91cy1kb21haW4uY29tL3BheWxvYWQucHMnKQ==",
        "raw_template": {
            "parent_process": "cmd.exe",
            "process_id": 4820,
            "command_line": "PowerShell.exe -ExecutionPolicy Bypass -NoProfile -EncodedCommand SUVYIChOZXctT2JqZWN0IFN5c3RlbS5OZXQuV2ViQ2xpZW50KS5Eb3dubG9hZFN0cmluZygnaHR0cDovL21hbGljaW91cy1kb21haW4uY29tL3BheWxvYWQucHMnKQ=="
        }
    },
    {
        "rule_id": "RULE-WEB-ATTACK",
        "title": "Web Application Attack Detected",
        "description": "HTTP request to public endpoint containing potential SQL injection payload.",
        "severity": SeverityType.MEDIUM,
        "severity_level": 2,
        "source": "web_server",
        "log_source": "nginx_access",
        "hostname": "nginx-ingress-01",
        "message_template": 'GET /api/v1/items?id=1%20UNION%20SELECT%20username,%20password%20FROM%20users HTTP/1.1" 500 241 "-" "Mozilla/5.0"',
        "raw_template": {
            "method": "GET",
            "path": "/api/v1/items",
            "query": "id=1 UNION SELECT username, password FROM users",
            "status_code": 500
        }
    }
]

ATTACKER_IPS = [
    "192.168.10.45", "10.0.5.12", "198.51.100.74", "203.0.113.88",
    "85.203.45.12", "45.132.89.5", "185.220.101.4", "91.241.19.82"
]

TARGET_IPS = [
    "172.16.50.10", "172.16.50.11", "172.16.50.12", "10.0.10.100"
]

class EventGenerator:
    def __init__(self):
        self._running = False
        self._task = None

    def start(self):
        if not self._running:
            self._running = True
            self._task = asyncio.create_task(self._run_loop())
            logger.info("Security Event Generator service started.")

    def stop(self):
        if self._running:
            self._running = False
            if self._task:
                self._task.cancel()
            logger.info("Security Event Generator service stopped.")

    async def _run_loop(self):
        while self._running:
            try:
                # Sleep between 3 and 10 seconds
                await asyncio.sleep(random.randint(3, 10))
                await self.generate_random_event()
            except asyncio.CancelledError:
                break
            except Exception as e:
                logger.error(f"Error in Event Generator loop: {e}", exc_info=True)

    async def generate_random_event(self) -> dict | None:
        scenario = random.choice(SCENARIOS)
        
        source_ip = random.choice(ATTACKER_IPS)
        dest_ip = random.choice(TARGET_IPS)
        dest_port = random.choice([22, 80, 443, 445, 3389, 8080])
        source_port = random.randint(32768, 61000)
        
        # Populate template
        msg = scenario["message_template"].format(
            source_ip=source_ip,
            dest_ip=dest_ip,
            dest_port=dest_port,
            source_port=source_port,
            hostname=scenario["hostname"]
        )
        
        metadata = scenario["raw_template"].copy()
        metadata.update({
            "source_ip": source_ip,
            "dest_ip": dest_ip,
            "dest_port": dest_port,
            "source_port": source_port
        })
        
        now = datetime.utcnow()
        
        async with async_session_maker() as session:
            # 1. Create LogEntry
            log_entry = LogEntry(
                id=uuid.uuid4(),
                timestamp=now,
                source=scenario["source"],
                hostname=scenario["hostname"],
                log_level=LogLevel.WARNING if scenario["severity"] != SeverityType.CRITICAL else LogLevel.CRITICAL,
                message=msg,
                metadata_=metadata,
                source_ip=source_ip
            )
            session.add(log_entry)
            
            # 2. Check if rule exists
            rule_id = scenario["rule_id"]
            rule_res = await session.execute(select(DetectionRule).filter_by(id=rule_id))
            rule = rule_res.scalar_one_or_none()
            
            alert = None
            if rule:
                # 3. Create Alert
                alert = Alert(
                    id=uuid.uuid4(),
                    received_at=now,
                    severity_level=scenario["severity_level"],
                    severity=scenario["severity"],
                    title=scenario["title"],
                    description=scenario["description"],
                    source_ip=source_ip,
                    dest_ip=dest_ip,
                    dest_port=dest_port,
                    agent_name=scenario["hostname"],
                    agent_ip=dest_ip,
                    log_source=scenario["log_source"],
                    rule_id=rule_id,
                    raw_log=metadata,
                    status=AlertStatus.NEW
                )
                session.add(alert)
                
                # 4. Increment rule trigger count
                await session.execute(
                    update(DetectionRule)
                    .where(DetectionRule.id == rule_id)
                    .values(trigger_count=DetectionRule.trigger_count + 1)
                )
            
            await session.commit()
            
            # 5. Broadcast to WebSocket
            if alert:
                # Serialize the alert basic info for websocket notification
                ws_payload = {
                    "event": "alert_new",
                    "data": {
                        "id": str(alert.id),
                        "title": alert.title,
                        "severity": alert.severity.value,
                        "severity_level": alert.severity_level,
                        "source_ip": alert.source_ip,
                        "agent_name": alert.agent_name,
                        "status": alert.status.value,
                        "received_at": alert.received_at.isoformat()
                    }
                }
                await manager.broadcast(ws_payload)
                logger.info(f"Generated and broadcasted alert: {alert.title}")
            else:
                # Broadcast logs to a dashboard log feed if interested
                ws_payload = {
                    "event": "log_new",
                    "data": {
                        "id": str(log_entry.id),
                        "timestamp": log_entry.timestamp.isoformat(),
                        "source": log_entry.source,
                        "hostname": log_entry.hostname,
                        "log_level": log_entry.log_level.value,
                        "message": log_entry.message,
                        "source_ip": log_entry.source_ip
                    }
                }
                await manager.broadcast(ws_payload)
                
            return metadata

event_generator_service = EventGenerator()
