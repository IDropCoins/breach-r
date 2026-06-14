# SYSTEM_ARCHITECTURE.md — BREACH-R Platform Topology

BREACH-R is designed as a decoupled, containerized, microservices-oriented security platform that handles real-time data ingestion and visualization of security events. This document details the infrastructure, component relationships, data flow, and database models.

---

## 1. System Components Topology

The platform consists of five core services managed via Docker Compose:

```mermaid
graph TD
    User([Security Analyst]) <-->|HTTPS / WebSockets| Frontend[Next.js 15 App / React 19]
    Frontend <-->|REST API / WebSockets| Backend[FastAPI Application]
    Backend <-->|SQLAlchemy AsyncPG| DB[(PostgreSQL 16)]
    Backend <-->|Redis PubSub| Redis[(Redis 7)]
    EventGen[Security Event Generator] -->|Async Task| DB
    EventGen -->|Broadcast Event| Redis
    Redis -->|PubSub Subscription| Backend
```

### Infrastructure Core:
1. **Next.js 15 Client App**: Web interface built with Tailwind CSS v4, Zustand, and Recharts. Communicates with the backend using REST APIs and native HTML5 WebSockets.
2. **FastAPI Backend Services**: Core REST API endpoints and WebSocket connection manager running asynchronously on Uvicorn. Enforces authentication, authorization, and RBAC.
3. **Security Event Generator**: Background loop service integrated into the FastAPI application container. Simulates live attack events (e.g., SSH brute force, SQL injection, privilege escalation) and writes them to PostgreSQL while broadcasting them to Redis.
4. **PostgreSQL 16**: Relational storage using SQLAlchemy 2.0 Async, storing security logs, alerts, incidents, users, audit logs, and MITRE ATT&CK reference data.
5. **Redis 7**: High-speed cache and event broker. Manages alert broadcasting across multiple backend worker nodes using Redis Pub/Sub channels.

---

## 2. Data Flow & Communication Models

### A. Real-Time Alert Pipeline (WebSockets + Redis)
To maintain a zero-refresh dashboard, BREACH-R implements a pub/sub topology utilizing Redis:

1. **Simulation Event Trigger**: The `Security Event Generator` simulates an attack (e.g., failed SSH login) and instantiates an `Alert` record.
2. **Database Persistence**: The alert is saved to PostgreSQL.
3. **Redis Broadcast**: The generator publishes the alert payload to the Redis `alerts_channel`.
4. **Backend listener**: A dedicated Redis pub/sub listener task running within Uvicorn receives the event and pushes it to the WebSocket Connection Manager.
5. **Client Broadcast**: The WebSocket Connection Manager writes the JSON payload directly to all active client WebSocket sessions.
6. **UI Hydration**: The Next.js frontend catches the WebSocket message, displays an interactive toast notification, and invalidates React Query cache keys to refresh the dashboard graphs.

### B. Request-Response REST API Pattern
All standard configurations (incident creation, rule configuration, user creation) use standard HTTP verbs:
- **Authentication**: JWT token validation is enforced on every request except `/auth/login` and `/auth/refresh`.
- **CORS Handling**: CORS is configured to allow origins `http://localhost:3000` (frontend) and enforces credentials sharing.

---

## 3. Database Schema

BREACH-R utilizes a PostgreSQL schema designed for high-performance indexing and forensic tracing. All tables utilize UUID primary keys for secure distribution.

```mermaid
erDiagram
    USERS {
        uuid id PK
        string email
        string password_hash
        string full_name
        string role
        boolean is_active
        datetime last_login
        datetime created_at
    }
    ALERTS {
        uuid id PK
        string title
        string description
        string severity
        integer severity_level
        string source_ip
        string dest_ip
        integer dest_port
        string agent_name
        string agent_ip
        string log_source
        string rule_id
        json raw_log
        string status
        uuid assigned_to FK
        datetime received_at
        datetime resolved_at
    }
    INCIDENTS {
        uuid id PK
        string incident_number
        string title
        string description
        string severity
        string status
        uuid created_by FK
        uuid assigned_to_id FK
        string resolution_notes
        datetime detected_at
        datetime resolved_at
    }
    INCIDENT_ALERTS {
        uuid incident_id PK, FK
        uuid alert_id PK, FK
    }
    MITRE_TECHNIQUES {
        string technique_id PK
        string tactic
        string technique_name
        string description
        string url
        boolean is_subtechnique
    }
    INCIDENT_MITRE {
        uuid incident_id PK, FK
        string technique_id PK, FK
    }
    IOCS {
        uuid id PK
        string ioc_type
        string value
        string threat_level
        string source
        string description
        boolean is_active
        uuid created_by FK
        datetime created_at
        datetime expires_at
    }
    DETECTION_RULES {
        string id PK
        string name
        string description
        string logic
        string severity
        boolean is_enabled
        string action
        uuid created_by FK
        datetime created_at
    }
    AUDIT_TRAIL {
        uuid id PK
        uuid user_id FK
        string action
        string resource_type
        string resource_id
        json changes
        string ip_address
        datetime created_at
    }

    USERS ||--o{ ALERTS : "is assigned"
    USERS ||--o{ INCIDENTS : "creates / is assigned"
    USERS ||--o{ IOCS : "provisions"
    USERS ||--o{ DETECTION_RULES : "manages"
    USERS ||--o{ AUDIT_TRAIL : "performs action"
    INCIDENTS ||--o{ INCIDENT_ALERTS : "contains"
    ALERTS ||--o{ INCIDENT_ALERTS : "is linked to"
    INCIDENTS ||--o{ INCIDENT_MITRE : "exploited by"
    MITRE_TECHNIQUES ||--o{ INCIDENT_MITRE : "maps to"
```
