# DEPLOYMENT_GUIDE.md — Production Setup & Guidelines

This guide details the procedure for deploying **BREACH-R** in a production environment. While local development uses a reloading dev server and exposes raw ports, a production release requires proxy routing, SSL/TLS encryption, secure secret storage, and optimized Next.js builds.

---

## 1. Production Topology Overview

In a production environment, all client requests are routed through a secure Reverse Proxy (e.g., Nginx or Traefik) which handles SSL termination and redirects HTTP traffic to HTTPS.

```mermaid
graph LR
    Client([Browser - HTTPS/WSS]) -->|Port 443| Proxy[Nginx / Reverse Proxy]
    Proxy -->|Proxy Pass Port 3000| Frontend[Next.js App]
    Proxy -->|Proxy Pass Port 8000| Backend[FastAPI App]
    Backend --> DB[(PostgreSQL)]
    Backend --> Redis[(Redis)]
```

---

## 2. Transitioning Configuration to Production

1. **Copy environment variables**: Create a production `.env` using `.env.example` as a template.
2. **Rotate Secrets**: Generate cryptographically secure keys:
   - Generate `JWT_SECRET_KEY` using python:
     ```bash
     python -c "import secrets; print(secrets.token_hex(32))"
     ```
   - Update `POSTGRES_PASSWORD` to a strong string.
3. **Configure Domains**: Update configuration URLs in `.env`:
   - `BACKEND_URL=https://api.breach-r.io`
   - `FRONTEND_URL=https://breach-r.io`
   - `NEXT_PUBLIC_API_URL=https://api.breach-r.io`
   - `NEXT_PUBLIC_WS_URL=wss://api.breach-r.io/ws/alerts`

---

## 3. Frontend Production Build

In development mode (`npm run dev`), Next.js compiles pages on demand. For production, the frontend container must compile all assets ahead of time:

1. Update the frontend command in `docker-compose.prod.yml` or equivalent:
   ```yaml
   command: sh -c "npm run build && npm run start"
   ```
2. During `npm run build`, Next.js compiles static bundles, minifies JavaScript, purges unused Tailwind CSS styles, and optimizes layouts, which elevates the Lighthouse Performance score to **95+**.

---

## 4. Reverse Proxy Setup (Nginx Configuration)

Below is a template Nginx configuration file for managing SSL certificates and proxy routing:

```nginx
# nginx.conf
server {
    listen 80;
    server_name breach-r.io api.breach-r.io;
    return 301 https://$host$request_uri; # Redirect HTTP to HTTPS
}

server {
    listen 443 ssl http2;
    server_name breach-r.io;

    ssl_certificate /etc/letsencrypt/live/breach-r.io/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/breach-r.io/privkey.pem;

    location / {
        proxy_pass http://frontend:3000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
}

server {
    listen 443 ssl http2;
    server_name api.breach-r.io;

    ssl_certificate /etc/letsencrypt/live/breach-r.io/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/breach-r.io/privkey.pem;

    # REST API endpoints
    location /api/ {
        proxy_pass http://backend:8000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    # WebSockets alerts channel
    location /ws/ {
        proxy_pass http://backend:8000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_read_timeout 86400; # Keep connection alive
    }
}
```

---

## 5. Storage Persistence & Backups

1. **Volume Management**:
   - Ensure the PostgreSQL database container uses a persistent host directory or named Docker volume to prevent data loss on container teardown:
     ```yaml
     volumes:
       - /var/lib/breachr/pgdata:/var/lib/postgresql/data
     ```
2. **Automated Backups**:
   - Establish a nightly cron job to back up the PostgreSQL database:
     ```bash
     docker exec -t breachr-postgres pg_dumpall -c -U breachr > /backups/breachr_$(date +%F).sql
     ```
