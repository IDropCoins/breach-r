# THREAT_MODEL.md — Platform Threat Model (STRIDE)

This document provides a comprehensive security threat model for the **BREACH-R** platform. It identifies target assets, potential threat actors, lists vulnerability vectors using the **STRIDE** methodology, and maps them to built-in mitigations.

---

## 1. Asset & Boundary Identification

### A. Target Assets:
1. **User Credentials & Access Tokens**: JWT secrets and bcrypt-hashed password records.
2. **Audit Trails & Forensic Evidence**: Action history of security analysts and admin actions (essential for compliance/forensics).
3. **Log & Alert Databases**: Raw system logs, active alert listings, and incident response tickets.
4. **WebSocket Stream**: Real-time broadcast alerts showing system states.

### B. Trust Boundaries:
- **Analyst Browser ↔ Frontend Client**: Host-local memory and `localStorage`.
- **Frontend Client ↔ FastAPI Gateway**: External trust boundary, crossed via HTTP/WSS requests.
- **FastAPI container ↔ PostgreSQL/Redis**: Protected internal network boundary (isolated via Docker default bridge network).

---

## 2. Threat Actor Profile

1. **Malicious Insider (Compromised Analyst)**: An authenticated analyst trying to delete alert trails, alter incident tickets, or elevate permissions.
2. **External attacker**: An unauthenticated user scanning exposed ports (`3000` / `8000`), trying to intercept WebSockets, brute force endpoints, or perform SQL Injection.
3. **Automated Scanner / Crawler**: Scripted bots searching for exposed Swagger documentation or open databases.

---

## 3. Threat Enumeration (STRIDE Analysis)

| Threat Category | Description / Vulnerability Vector | Threat Impact | BREACH-R Built-in Mitigation |
| :--- | :--- | :--- | :--- |
| **S**poofing | Attacker logs in by brute-forcing credentials or guessing session keys. | Unauthorized access as Analyst or Administrator. | - Strong password hashing using **bcrypt (factor 12)**.<br>- Session tokens expire in **30 minutes**.<br>- Cryptographic signature check (HS256) on every incoming JWT. |
| **T**ampering | Attacker intercepts and modifies log payloads or SQL queries on the wire. | Deletion or modification of active alerts, SQL Injection. | - **SQLAlchemy ORM** parameterizes all queries automatically, preventing SQL injection.<br>- All APIs should run over **TLS/HTTPS** in production. |
| **R**epudiation | Analyst performs unauthorized actions (e.g., closes critical alerts) and denies doing so. | Loss of forensic accountability. | - Built-in **Audit Trail database model** logs every state-changing endpoint request (including user ID, IP, changes dictionary, and timestamp). |
| **I**nformation Disclosure | Token leak via XSS/CSRF or unauthenticated exposure of Swagger OpenAPI endpoints. | Token theft, mapping out of private endpoints. | - CORS middleware restricts origins to trusted domains.<br>- Production recommendations suggest **HttpOnly, Secure Cookies** for storing refresh tokens. |
| **D**enial of Service | Spammer floods the WebSocket endpoint or REST API with garbage requests. | Frontend freezes, backend memory exhaustion. | - WebSocket connection manager drops malformed payloads.<br>- FastAPI database pool limits open connections (`max_overflow=10`). |
| **E**levation of Privilege | Analyst user directly requests Admin routes (e.g., `/api/v1/users`). | Analyst modifies user roles or deletes system records. | - Strict **Role-Based Access Control (RBAC)** middleware class checks the decoded JWT token's `role` claim before permitting route handler execution. |

---

## 4. Key Security Recommendations for Production Deployments

1. **Enforce HTTPS**: Deploy a reverse proxy (e.g., Nginx, Traefik, or AWS ALB) terminating SSL/TLS certificates. Reject all raw HTTP traffic.
2. **Rate Limiting**: Integrate an API gateway or use FastAPI middleware (e.g., `slowapi`) to limit request rates on `/auth/login` and `/auth/refresh` to prevent brute-force attacks.
3. **Database Isolation**: Keep PostgreSQL port `5432` closed to the public internet. Only allow connections from the `backend` container's internal bridge IP.
