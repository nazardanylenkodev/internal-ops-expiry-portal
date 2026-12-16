#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

# shellcheck source=lib/docker-path.sh
source "$ROOT_DIR/scripts/lib/docker-path.sh"
require_docker

if [[ ! -f .env ]]; then
  echo "No .env file. Run: npm run setup"
  exit 1
fi

# shellcheck disable=SC1091
set -a
source .env
set +a

POSTGRES_PORT="${POSTGRES_PORT:-5432}"

echo "==> Starting PostgreSQL (Docker only)…"
docker_compose up -d postgres

echo "==> Waiting for Postgres on localhost:${POSTGRES_PORT}…"
TRIES=60
until docker_compose exec -T postgres pg_isready -U "${POSTGRES_USER}" -d "${POSTGRES_DB}" >/dev/null 2>&1; do
  TRIES=$((TRIES - 1))
  if [[ "$TRIES" -le 0 ]]; then
    echo "Postgres did not become ready. Check: docker compose logs postgres"
    exit 1
  fi
  sleep 1
done
echo "    Postgres is ready."

if [[ ! -d backend/node_modules ]] || [[ ! -d frontend/node_modules ]]; then
  echo "==> Installing app dependencies…"
  npm ci --prefix backend
  npm ci --prefix frontend
fi

if [[ ! -d scripts/node_modules ]]; then
  npm ci --prefix scripts
fi

echo "==> Seeding sample data if database is empty…"
npm run seed || true

cleanup() {
  echo ""
  echo "==> Stopping dev processes…"
  jobs -p | xargs -r kill 2>/dev/null || true
}
trap cleanup EXIT INT TERM

echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "  Dev mode"
echo "  • Web UI (Vite):  http://localhost:5173"
echo "  • API:            http://localhost:${PORT:-4000}"
echo "  • Stop: Ctrl+C (Postgres container keeps running — npm stop to tear down)"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""

npm run dev:backend &
BACKEND_PID=$!
npm run dev:frontend &
FRONTEND_PID=$!
wait
