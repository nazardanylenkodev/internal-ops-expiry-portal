#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

echo "==> Internal Ops Expiry Portal — setup"

if [[ ! -f .env ]]; then
  cp .env.example .env
  echo "    Created .env from .env.example"
  echo "    Tip: set POSTGRES_PASSWORD in .env and match it in DATABASE_URL before npm start."
else
  echo "    .env already exists (skipped copy)"
fi

echo "==> Installing dependencies (backend, frontend, scripts)…"
npm ci --prefix backend
npm ci --prefix frontend
npm ci --prefix scripts

echo ""
echo "Setup complete. Next:"
echo "  npm start          # Docker: API + UI + worker + Postgres + sample data"
echo "  npm run dev        # Local dev: Postgres in Docker, hot-reload API + UI"
echo ""