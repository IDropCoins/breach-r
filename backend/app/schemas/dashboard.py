from pydantic import BaseModel

class DashboardStats(BaseModel):
    total_events: int
    critical_alerts: int
    threats_blocked: int
    active_incidents: int
    events_trend: float # percent change
    critical_trend: float
    threats_trend: float
    incidents_trend: float

class TimelineDataPoint(BaseModel):
    time: str
    alerts: int
    critical: int

class SeverityDistribution(BaseModel):
    critical: int
    high: int
    medium: int
    low: int

class TopAttackerIP(BaseModel):
    ip: str
    count: int
    threat_score: int # 0 to 100
