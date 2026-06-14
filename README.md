# BREACH-R: Next Generation SIEM & SOC Platform

BREACH-R is a modern, high-performance, real-time Security Information and Event Management (SIEM) and Security Operations Center (SOC) platform designed for modern security teams.

Built with high-fidelity web design principles (including glassmorphism, responsive data visualization, and neon dark mode theme), it provides instant threat detection, incident management, and real-time visualization of simulated cyber attacks.

---

## 🚀 Key Features

- **Real-Time SOC Dashboard**: Interactive metrics, attack timelines, and severity distribution charts updating instantly via WebSockets.
- **Continuous Event Generation**: Background Security Event Generator simulating real-world attacks (SSH brute force, port scans, web application attacks).
- **Incident Management**: Kanban board tracking alerts escalated into incidents through their complete investigation lifecycle.
- **MITRE ATT&CK Matrix**: Fully seeded Enterprise framework with technique heatmaps mapping live alerts to threat actor methods.
- **IOC Repository**: Database to manage and query Indicators of Compromise (IPs, domains, hashes) against incoming alerts.
- **Role-Based Access Control (RBAC)**: Secure multi-tenant administration (Administrator, Analyst, Viewer roles).
- **Compliance & Audit**: Full audit logging tracks user actions for forensics and compliance reports.

---

## 📚 Documentation Reference

For in-depth explanations of the system design, threat analysis, and deployment steps, refer to:
- 📖 [System Architecture](SYSTEM_ARCHITECTURE.md): Platforms, databases, components, and data flow.
- 🔐 [Security Architecture](SECURITY_ARCHITECTURE.md): Authentication lifecycle, bcrypt hashing, and RBAC design.
- 🛡️ [STRIDE Threat Model](THREAT_MODEL.md): Security analysis of platform assets and vulnerabilities.
- 🔌 [API & WebSocket Reference](API_REFERENCE.md): Detail endpoints, parameters, and WebSocket event structures.
- 🚀 [Deployment Guide](DEPLOYMENT_GUIDE.md): Transitioning from local Docker dev setup to HTTPS production setups.
- 🎙️ [2-Minute Interview Script](DEMO_SCRIPT.md): Step-by-step walkthrough to demo the platform for recruiters.

---

## 🖼️ Screenshots

Here is a visual tour of the BREACH-R platform:

### 1. Login Screen
*A secure, visually stunning entry point designed with glassmorphic styling, neon glows, and rigid inputs.*
![Login Screen](docs/screenshots/login_screen.png)

---

### 2. Live SOC Dashboard
*Interactive security overview featuring real-time charts, event distribution, and live-streaming alert ticks.*
![SOC Dashboard](docs/screenshots/dashboard.png)

---

### 3. Alert Center
*Centralized security event feed with advanced filtering, sorting, and detail-rich drawers for deep packet inspection.*
![Alert Center](docs/screenshots/alert_center.png)

---

### 4. Incident Response Management
*Kanban board tracking incident status, SLA timers, and team assignments for rapid escalation.*
![Incident Management](docs/screenshots/incident_management.png)

---

### 5. MITRE ATT&CK Matrix Heatmap
*Visualized technique occurrences mapping active alerts to the MITRE ATT&CK matrix in real time.*
![MITRE ATT&CK Matrix](docs/screenshots/mitre_matrix.png)

---

### 6. IOC Repository
*Malicious indicator database with real-time status highlights (malicious vs. clean) and fast search filters.*
![IOC Repository](docs/screenshots/ioc_repository.png)

---

### 7. User Management
*Admin-only panel to provision users, adjust roles, and monitor authentication status.*
![User Management](docs/screenshots/user_management.png)

---

### 8. Audit Trail
*Forensic trail logging every critical analyst action, authentication change, and system query.*
![Audit Trail](docs/screenshots/audit_trail.png)

---

## 🛠️ Architecture & Tech Stack

- **Frontend**: Next.js 15, Tailwind CSS v4, React Query, Zustand, Recharts, Lucide Icons.
- **Backend**: FastAPI (Python 3.12), SQLAlchemy 2 (Async), Alembic.
- **Database**: PostgreSQL 16.
- **Caching & Broker**: Redis 7 (Pub/Sub and WebSocket state).
- **Containerization**: Docker & Docker Compose.

---

## 🏁 Quick Start

### Prerequisites
- Docker & Docker Compose installed.

### Setup and Start
1. Clone this repository.
2. Build and launch all containers in a clean environment:
   ```bash
   docker compose up --build
   ```
3. Access the services:
   - Frontend Client: `http://localhost:3000`
   - Backend OpenAPI Docs: `http://localhost:8000/docs`

---

## 🧪 Testing and Quality Assurance

### Backend Tests
Execute pytest inside the backend container to verify user authentication, token refresh, and database schemas:
```bash
docker compose exec backend pytest
```

### Frontend Code Quality
Check ESLint standards across Next.js components:
```bash
docker compose exec frontend npm run lint
```
