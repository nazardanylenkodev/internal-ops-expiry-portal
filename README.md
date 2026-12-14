Bash

cd ~/ops-expiry-portal

cat <<'EOF' > README.md
# Internal Ops Document & Expiry Alert System

A full-stack internal operations portal for tracking company registration documents, permits, insurance policies, and compliance certificates with automatic expiration status calculation (`Active`, `Expiring Soon`, `Expired`), manual and scheduled reminders for document owners, and a persistent notification audit log (`expiry_alerts`).

## Tech Stack

- **Frontend:** React, TypeScript, Vite
- **Backend:** Node.js, Express, TypeScript (`tsx`)
- **Database:** PostgreSQL (`pg`)
- **Background Worker & Seed Scripts:** JavaScript (Node.js, `node-cron`)
- **Containerization:** Docker, Docker Compose

## Project Structure

- `backend/` — Express + TypeScript REST API, document status calculation, CRUD operations, manual reminder trigger, and alert history endpoint.
- `frontend/` — React + TypeScript web interface with status counter cards, create/edit document form, search and status filtering, document deletion, and sent expiry alerts log.
- `scripts/` — JavaScript utilities for seeding sample documents (`seed.js`) and running scheduled or one-off expiration checks (`expiry-worker.js --once`).
- `docker-compose.yml` & `backend/Dockerfile` — containerized PostgreSQL (`postgres:16-alpine`) and Backend API setup.

## Getting Started

### 1. Start PostgreSQL and Backend Containers

From the project root (`~/ops-expiry-portal`):

```bash
docker compose up -d --build
docker compose ps
curl http://localhost:4000/api/health

2. Create Database Tables

Initialize the documents and expiry_alerts tables in PostgreSQL:
Bash

docker exec -i ops_expiry_postgres psql -U admin_prj -d ops_expiry_db <<'EOF'
CREATE TABLE IF NOT EXISTS documents (
  id SERIAL PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  doc_type VARCHAR(100) NOT NULL,
  registration_number VARCHAR(100),
  issued_at DATE NOT NULL,
  expires_at DATE NOT NULL,
  owner_name VARCHAR(150) NOT NULL,
  owner_email VARCHAR(255) NOT NULL,
  reminder_days_before INTEGER NOT NULL DEFAULT 14,
  status VARCHAR(30) NOT NULL DEFAULT 'active',
  last_notified_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS expiry_alerts (
  id SERIAL PRIMARY KEY,
  document_id INTEGER NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
  trigger_mode VARCHAR(20) NOT NULL CHECK (trigger_mode IN ('auto', 'manual')),
  days_remaining INTEGER NOT NULL,
  recipient_email VARCHAR(255) NOT NULL,
  channel VARCHAR(30) NOT NULL DEFAULT 'log',
  sent_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_documents_expires_at ON documents(expires_at);
CREATE INDEX IF NOT EXISTS idx_documents_status ON documents(status);
EOF

3. Seed Sample Data and Run the Worker
Bash

cd scripts
npm install
DATABASE_URL=postgresql://admin_prj:123456@localhost:5432/ops_expiry_db node seed.js
DATABASE_URL=postgresql://admin_prj:123456@localhost:5432/ops_expiry_db node expiry-worker.js --once

To run the background worker continuously on a schedule (node-cron):
Bash

DATABASE_URL=postgresql://admin_prj:123456@localhost:5432/ops_expiry_db node expiry-worker.js

4. Start the Frontend

In a separate terminal:
Bash

cd ~/ops-expiry-portal/frontend
npm install
npx tsc --noEmit
npm run dev

Open http://localhost:5173 in your browser.
Validation & Build Checks
Bash

cd ~/ops-expiry-portal/backend && npx tsc --noEmit
cd ~/ops-expiry-portal/frontend && npx tsc --noEmit && npm run build

Stopping Containers
Bash

cd ~/ops-expiry-portal
docker compose down

To also remove the database data volume:
Bash

docker compose down -v