# SECURITY_ARCHITECTURE.md — Security & Authentication Design

BREACH-R is built with security-first engineering principles. As a platform managing sensitive security logs, alerts, and incident responses, it implements robust access control, token rotation, password hashing, and active audit trail tracing.

---

## 1. Authentication Lifecycle

BREACH-R implements a JSON Web Token (JWT) authentication system utilizing two distinct token types with separate expiries:

```mermaid
sequenceDiagram
    participant Client as Security Analyst (Browser)
    participant AuthAPI as FastAPI Auth Router
    participant DB as PostgreSQL User Database

    Client->>AuthAPI: POST /api/v1/auth/login {email, password}
    AuthAPI->>DB: Query user by email
    DB-->>AuthAPI: Return User record + bcrypt hash
    AuthAPI->>AuthAPI: Verify password via bcrypt
    Note over AuthAPI: Generate Access Token (30m) & Refresh Token (7d)
    AuthAPI-->>Client: Return {access_token, refresh_token, token_type: "bearer"}
    Note over Client: Store tokens in localStorage

    Note over Client: Access Token Expired (30m)
    Client->>AuthAPI: POST /api/v1/auth/refresh?refresh_token=...
    AuthAPI->>AuthAPI: Decode & validate Refresh Token type
    AuthAPI-->>Client: Return new {access_token, refresh_token}
```

### Token Types & Attributes:
* **Access Token**:
  - **Expiry**: 30 minutes.
  - **Payload Signature**: Enriched with `sub` (email), `role` (Admin/Analyst/Viewer), and `type` (access).
  - **Function**: Sent in the HTTP header `Authorization: Bearer <token>` to authenticate REST endpoints and as a query parameter `?token=...` during the WebSocket handshake.
* **Refresh Token**:
  - **Expiry**: 7 days.
  - **Payload Signature**: Contains `sub` (email) and `type` (refresh).
  - **Function**: Only used on the `/api/v1/auth/refresh` endpoint to acquire a fresh access token without user re-authentication.

---

## 2. Password Cryptography

BREACH-R enforces password security at rest by hashing credentials before storing them in the PostgreSQL database.
- **Hashing Algorithm**: **bcrypt** (using a secure salt work factor of 12).
- **Library Enforcement**: Managed via `passlib[bcrypt]` in Python. 
- **Verification Method**: Standard one-way hash comparison; cleartext passwords are never logged, cached, or stored.

---

## 3. Role-Based Access Control (RBAC)

Authorization is enforced at the router layer using FastAPI's dependency injection system. We define three distinct user roles (`UserRole` enum):

| Role | Permissions | Permitted Actions |
| :--- | :--- | :--- |
| **Administrator (`admin`)** | Full read/write access | Full platform control, User management, rule deletion. |
| **Analyst (`analyst`)** | Security operations read/write | Read all views, update alert statuses, escalate alerts to incidents, manage IOCs and detection rules. Cannot manage users. |
| **Viewer (`viewer`)** | Read-only access | Viewing dashboard, alerts, incidents, MITRE ATT&CK, IOCs, and logs. Cannot modify rules, users, or alerts. |

### RBAC Implementation Pattern:
Access control is enforced using a reusable `RoleChecker` dependency class injected into route handlers:

```python
# app/dependencies.py
class RoleChecker:
    def __init__(self, allowed_roles: list[UserRole]):
        self.allowed_roles = allowed_roles

    def __call__(self, current_user: User = Depends(get_current_user)) -> User:
        if current_user.role not in self.allowed_roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You do not have permission to access this resource"
            )
        return current_user

# Enforcing on a Router handler:
@router.get("/users/", response_model=list[UserOut])
async def get_users(
    db: AsyncSession = Depends(get_db),
    admin: User = Depends(require_roles([UserRole.ADMIN])) # Restricts to Admins
):
    ...
```

---

## 4. Secure Session Management & CSRF / XSS Mitigation

1. **Storage Guidelines (Production recommendations)**:
   - For local development, tokens are stored in `localStorage` inside Next.js.
   - For production deployment, the frontend should configure the `/login` route to store the `refresh_token` inside an **HttpOnly, Secure, SameSite=Strict Cookie** to eliminate XSS theft, while keeping the `access_token` in memory.
2. **CORS Isolation**:
   - The FastAPI backend explicitly binds `allow_origins` to trusted domains (e.g., `http://localhost:3000`). It rejects wildcards (`*`) when `allow_credentials=True` is enabled, protecting the API from CSRF requests.
3. **Input Sanitization**:
   - Pydantic models validate all incoming requests, casting input strings to defined types (e.g., UUID format, Enum states) to prevent SQL Injection and arbitrary data injection.
