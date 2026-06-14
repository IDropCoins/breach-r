# API_REFERENCE.md — REST API & WebSocket Documentation

All requests to the BREACH-R backend API must be prefixed with `/api/v1`. Protected routes require the client to supply a valid JWT access token in the request header:
`Authorization: Bearer <access_token>`

---

## 1. Authentication Endpoints

### A. POST `/auth/login`
- **Authentication**: None.
- **Description**: Authenticate analyst credentials and retrieve session tokens.
- **Request Body**:
  ```json
  {
    "email": "analyst@breach-r.io",
    "password": "Analyst2026!"
  }
  ```
- **Response (200 OK)**:
  ```json
  {
    "access_token": "eyJhbGciOi...",
    "refresh_token": "eyJhbGciOi...",
    "token_type": "bearer"
  }
  ```

### B. POST `/auth/refresh`
- **Authentication**: None.
- **Description**: Trade a refresh token for a fresh access token.
- **Query Parameters**: `refresh_token` (string, required).
- **Response (200 OK)**:
  ```json
  {
    "access_token": "eyJhbGciOi...",
    "refresh_token": "eyJhbGciOi...",
    "token_type": "bearer"
  }
  ```

### C. GET `/auth/me`
- **Authentication**: JWT Required.
- **Description**: Get currently logged-in user profile.
- **Response (200 OK)**:
  ```json
  {
    "id": "b3f07a72-7472-4d2c-8822-6b999d3e8e19",
    "email": "admin@breach-r.io",
    "full_name": "BreachR Administrator",
    "role": "admin",
    "is_active": true,
    "last_login": "2026-06-15T01:32:00Z",
    "created_at": "2026-06-05T00:00:00Z"
  }
  ```

---

## 2. Alerts Endpoints

### A. GET `/alerts/`
- **Authentication**: JWT Required (Admin, Analyst, Viewer).
- **Description**: Retrieve a paginated, filtered feed of security alerts.
- **Query Parameters**:
  - `severity` (string, optional: `low`, `medium`, `high`, `critical`)
  - `status` (string, optional: `new`, `investigating`, `escalated`, `resolved`)
  - `search` (string, optional: search in IP, host, title, description)
  - `page` (int, default: 1)
  - `size` (int, default: 20)
- **Response (200 OK)**:
  ```json
  {
    "items": [
      {
        "id": "e9a073f4-bf26-47b8-8092-23c914bf689e",
        "title": "SSH Brute Force Attempt",
        "description": "Failed password logins exceeding threshold.",
        "severity": "high",
        "severity_level": 3,
        "source_ip": "185.220.101.4",
        "dest_ip": "172.16.50.10",
        "dest_port": 22,
        "agent_name": "linux-prod-srv-01",
        "status": "new",
        "received_at": "2026-06-15T01:40:00Z",
        "assigned_user": null
      }
    ],
    "total": 1,
    "page": 1,
    "size": 20,
    "pages": 1
  }
  ```

### B. PATCH `/alerts/{alert_id}`
- **Authentication**: JWT Required (Admin, Analyst).
- **Description**: Update alert status or assign it to an analyst.
- **Request Body**:
  ```json
  {
    "status": "investigating",
    "assigned_to": "b3f07a72-7472-4d2c-8822-6b999d3e8e19"
  }
  ```
- **Response (200 OK)**: Returns the updated `AlertOut` object.

### C. POST `/alerts/{alert_id}/escalate`
- **Authentication**: JWT Required (Admin, Analyst).
- **Description**: Escalate alert to create a new Incident.
- **Response (200 OK)**: Returns the newly created `IncidentOut` object.

---

## 3. Incidents Endpoints

### A. GET `/incidents/`
- **Authentication**: JWT Required (Admin, Analyst, Viewer).
- **Description**: Get paginated list of security incidents.
- **Response (200 OK)**: Returns `IncidentPaginationOut` dictionary.

### B. POST `/incidents/`
- **Authentication**: JWT Required (Admin, Analyst).
- **Description**: Create a manual incident, linking alerts and MITRE techniques.
- **Request Body**:
  ```json
  {
    "title": "Suspected SSH Compromise",
    "description": "SSH brute force alerts followed by unauthorized sudo execution.",
    "severity": "high",
    "assigned_to_id": "b3f07a72-7472-4d2c-8822-6b999d3e8e19",
    "alert_ids": ["e9a073f4-bf26-47b8-8092-23c914bf689e"],
    "mitre_technique_ids": ["T1110"]
  }
  ```

---

## 4. Indicators of Compromise (IOC) Endpoints

### A. POST `/iocs/check`
- **Authentication**: JWT Required.
- **Description**: Query an IP, domain, or hash against the database list.
- **Request Body**:
  ```json
  {
    "value": "185.220.101.4"
  }
  ```
- **Response (200 OK)**:
  ```json
  {
    "match": true,
    "ioc": {
      "value": "185.220.101.4",
      "ioc_type": "ip",
      "threat_level": "high",
      "source": "Tor Exit Node Intelligence List",
      "description": "Known Tor exit node used in brute force operations."
    }
  }
  ```

---

## 5. WebSockets Endpoint

### WSS `/ws/alerts`
- **Authentication**: Handshake token verification.
- **Description**: Establishes a WebSocket connection to stream real-time alert broadcasts.
- **Connection Handshake URL**:
  `ws://localhost:8000/ws/alerts?token=eyJhbGciOi...`
- **JSON Event Stream Payload**:
  ```json
  {
    "event": "alert_new",
    "data": {
      "id": "e9a073f4-bf26-47b8-8092-23c914bf689e",
      "title": "Privilege Escalation Attempt",
      "severity": "critical",
      "source_ip": "10.0.4.15",
      "received_at": "2026-06-15T01:50:00Z"
    }
  }
  ```
