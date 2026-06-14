export type Severity = 'critical' | 'high' | 'medium' | 'low';
export type AlertStatus = 'new' | 'acknowledged' | 'investigating' | 'resolved' | 'closed' | 'dismissed';
export type IncidentStatus = 'detected' | 'investigating' | 'contained' | 'eradicated' | 'resolved' | 'closed';
export type IOCType = 'ip' | 'domain' | 'hash_md5' | 'hash_sha1' | 'hash_sha256' | 'url' | 'email';
export type UserRole = 'admin' | 'analyst' | 'viewer';

export interface User {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  is_active: boolean;
  created_at: string;
  last_login?: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  access_token: string;
  refresh_token: string;
  token_type: string;
  user: User;
}

export interface TokenPair {
  access_token: string;
  refresh_token: string;
}

export interface Alert {
  id: string;
  title: string;
  description: string;
  severity: Severity;
  status: AlertStatus;
  source_ip?: string;
  destination_ip?: string;
  agent_name?: string;
  rule_id?: string;
  raw_log?: string;
  mitre_technique_id?: string;
  mitre_tactic?: string;
  created_at: string;
  updated_at: string;
  acknowledged_by?: string;
  resolved_by?: string;
}

export interface AlertFilters {
  severity?: Severity;
  status?: AlertStatus;
  search?: string;
  start_date?: string;
  end_date?: string;
  page?: number;
  page_size?: number;
}

export interface Incident {
  id: string;
  title: string;
  description: string;
  severity: Severity;
  status: IncidentStatus;
  assigned_to?: string;
  alert_ids: string[];
  mitre_technique_ids: string[];
  timeline: IncidentTimelineEntry[];
  created_at: string;
  updated_at: string;
  resolved_at?: string;
}

export interface IncidentTimelineEntry {
  id: string;
  action: string;
  description: string;
  performed_by: string;
  timestamp: string;
}

export interface IOC {
  id: string;
  type: IOCType;
  value: string;
  description?: string;
  threat_level: Severity;
  source: string;
  is_active: boolean;
  tags: string[];
  first_seen: string;
  last_seen: string;
  expiration_date?: string;
  created_at: string;
}

export interface DetectionRule {
  id: string;
  name: string;
  description: string;
  severity: Severity;
  query: string;
  is_enabled: boolean;
  trigger_count: number;
  mitre_technique_id?: string;
  mitre_tactic?: string;
  created_at: string;
  updated_at: string;
  created_by: string;
}

export interface LogEntry {
  id: string;
  timestamp: string;
  source: string;
  log_level: string;
  message: string;
  metadata?: Record<string, any>;
  agent_name?: string;
  raw: string;
}

export interface MitreTechnique {
  technique_id: string;
  name: string;
  tactic: string;
  description: string;
  url: string;
  incident_count: number;
  alert_count: number;
}

export interface MitreTactic {
  tactic_id: string;
  name: string;
  description: string;
  techniques: MitreTechnique[];
}

export interface AuditEntry {
  id: string;
  user_id: string;
  user_email: string;
  action: string;
  resource_type: string;
  resource_id: string;
  details: string;
  ip_address: string;
  timestamp: string;
}

export interface DashboardStats {
  total_events: number;
  critical_alerts: number;
  threats_blocked: number;
  active_incidents: number;
  events_trend: number;
  alerts_trend: number;
  threats_trend: number;
  incidents_trend: number;
}

export interface TimelineData {
  time: string;
  alerts: number;
  events: number;
  critical: number;
}

export interface SeverityDistribution {
  name: string;
  value: number;
  color: string;
}

export interface TopAttacker {
  ip: string;
  count: number;
  threat_score: number;
  country?: string;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface ReportRequest {
  report_type: 'summary' | 'incidents' | 'alerts';
  start_date: string;
  end_date: string;
  format: 'json' | 'csv';
}

export interface ReportData {
  generated_at: string;
  period: { start: string; end: string };
  summary: {
    total_alerts: number;
    total_incidents: number;
    severity_breakdown: Record<string, number>;
    top_sources: { source: string; count: number }[];
    mean_time_to_resolve: number;
  };
}

export interface CreateUserRequest {
  email: string;
  full_name: string;
  password: string;
  role: UserRole;
}

export interface CreateIncidentRequest {
  title: string;
  description: string;
  severity: Severity;
  alert_ids?: string[];
  mitre_technique_ids?: string[];
}

export interface CreateIOCRequest {
  type: IOCType;
  value: string;
  description?: string;
  threat_level: Severity;
  source: string;
  tags?: string[];
  expiration_date?: string;
}

export interface CreateRuleRequest {
  name: string;
  description: string;
  severity: Severity;
  query: string;
  mitre_technique_id?: string;
  mitre_tactic?: string;
}
