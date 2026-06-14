# DEMO_SCRIPT.md — 2-Minute Portfolio Demonstration

This script guides you through a high-impact, 2-minute demonstration of **BREACH-R** for technical interviews or recruiter showcases.

---

## 🛠️ Preparation & Prerequisites
1. Start the Docker containers: `docker compose up -d`
2. Open your browser to the login screen: `http://localhost:3000/login`
3. Open the browser developer console (F12) to show network/WebSocket events if demonstrating to a technical interviewer.

---

## ⏱️ Step-by-Step Demo Flow

### Phase 1: Access Control & App Shell (0:00 - 0:30)
- **Action**: Point out the sleek, dark-mode glassmorphism styling on the Login page. Mention that the platform implements strict **Role-Based Access Control (RBAC)**.
- **Narrative**: *"Welcome to BREACH-R. I'll log in as the Administrator (`admin@breach-r.io` / password configured in environment). The backend hashes all credentials using bcrypt and generates secure JWT tokens. Once authenticated, we land on the real-time SOC dashboard."*
- **Action**: Click **Sign In**.

---

### Phase 2: Zero-Refresh Live Dashboard (0:30 - 1:00)
- **Action**: Hover over the Recharts timeline curves and severity donut charts. Point to the live event ticker streaming updates at the bottom.
- **Narrative**: *"The dashboard aggregates security logs from the network. Notice the live security ticker updating in real time. We built a background Security Event Generator service that publishes events to a Redis Pub/Sub channel. A WebSocket listener task in FastAPI captures those events and streams them to the browser immediately—requiring zero page refreshes."*

---

### Phase 3: Alert Triage & Incident Escalation (1:00 - 1:30)
- **Action**: Click **Alert Center** in the sidebar. Click a row to slide open the details drawer. Click **Escalate to Incident**.
- **Narrative**: *"If we navigate to the Alert Center, we see a paginated grid of ingested alerts. Analysts can select an alert—like this privilege escalation attempt—to view raw log metadata. From here, we can escalate the alert into a formal incident ticket with a single click, instantly moving it into our incident lifecycle tracker."*
- **Action**: Navigate to **Incident Management** using the sidebar to show the Kanban board.

---

### Phase 4: Threat Mapping & Compliance (1:30 - 2:00)
- **Action**: Navigate to **MITRE ATT&CK** matrix heatmap in the sidebar, then to **Audit Trail**.
- **Narrative**: *"To assist in root cause analysis, BREACH-R maps incidents to the MITRE ATT&CK enterprise matrix, rendering a live threat actor technique heatmap. Finally, for strict corporate compliance, the platform maintains a forensic Audit Trail logging every Analyst action, ensuring absolute accountability. That completes our quick walkthrough of the BREACH-R SOC console."*
