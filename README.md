Internal Ops Document & Expiry Alert System

Full-stack internal operations portal for tracking company registration documents, permits, insurance policies, and compliance certificates with SQL-computed expiration statuses (active, expiring_soon, expired), manual and scheduled owner reminders, and a persistent alert log (expiry_alerts).

Architecture & Stack

Frontend: React 19, TypeScript, Vite (frontend/) — document management UI, status counter cards, search and status filtering, and expiry alert history.

Backend API: Node.js, Express, TypeScript (backend/) — REST API for documents, manual reminder triggers, and /api/health.

Background Worker: Dedicated multi-stage build target (target: worker) in backend/Dockerfile running scripts/expiry-worker.js without exposing unnecessary HTTP ports.

Database: PostgreSQL 16 (postgres:16-alpine) with healthchecks, schema initialization via schema.sql, SQL CASE status computation (expired, expiring_soon, active), parameterized filters ($1, $2), and transactional locking (BEGIN/COMMIT/ROLLBACK, FOR UPDATE) during reminder delivery.

Project Structure

backend/ — Express + TypeScript REST API, middleware, validation, and document status logic.

frontend/ — React 19 + TypeScript + Vite web client.

scripts/ — Seeding (seed.js) and scheduled or one-off expiration checks (expiry-worker.js).

shared/ — Shared types and status utilities used across services.

schema.sql — PostgreSQL schema and indexes (documents, expiry_alerts).

docker-compose.yml & backend/Dockerfile — Multi-service orchestration and multi-stage builds (backend and worker targets).

Environment Variables

Copy .env.example to .env and set local values (inside Docker Compose containers, use postgres as the hostname in DATABASE_URL):

POSTGRES_DB — PostgreSQL database name (e.g., ops_expiry_db).

POSTGRES_USER — PostgreSQL username.

POSTGRES_PASSWORD — Local PostgreSQL password.

POSTGRES_PORT — Exposed PostgreSQL port (default: 5432).

PORT — Backend API port (default: 4000).

DATABASE_URL — PostgreSQL connection string (postgresql://<user>:<password>@postgres:5432/<db> for Compose services).

API_KEY, BASIC_AUTH_USER, BASIC_AUTH_PASSWORD — Optional backend authentication settings.

VITE_API_BASE_URL — Backend base URL for the frontend (default: http://localhost:4000).

VITE_API_KEY — Optional API key for the frontend.

Getting Started

1. Start Services with Docker Compose

From ~/ops-expiry-portal:

docker compose up -d --build
docker compose ps
curl -s http://localhost:4000/api/health


2. Seed Data & Run Expiry Worker

cd ~/ops-expiry-portal/scripts
npm install
node seed.js
node expiry-worker.js --once


To run the worker continuously on its schedule:

cd ~/ops-expiry-portal/scripts
node expiry-worker.js


3. Frontend Lint & Build

cd ~/ops-expiry-portal/frontend
npm install
npm run lint
npm run build


For local dev server:

cd ~/ops-expiry-portal/frontend
npm run dev


Stopping Containers

cd ~/ops-expiry-portal
docker compose down


To also remove the persisted PostgreSQL volume:

docker compose down -v
