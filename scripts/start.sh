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

PORT="${PORT:-4000}"
FRONTEND_PORT="${FRONTEND_PORT:-8080}"

echo "==> Building and starting Docker services (postgres, backend, worker, frontend)…"
docker_compose up -d --build

echo "==> Waiting for API + database (http://localhost:${PORT}/api/health)…"
TRIES=60
until health="$(curl -sf "http://localhost:${PORT}/api/health" 2>/dev/null || true)" && [[ "$health" == *'"ok":true'* ]]; do
  TRIES=$((TRIES - 1))
  if [[ "$TRIES" -le 0 ]]; then
    echo "API or database not healthy in time."
    echo "  curl -s http://localhost:${PORT}/api/health"
    echo "  docker compose ps"
    echo "  docker compose logs postgres"
    echo "  docker compose logs backend"
    exit 1
  fi
  sleep 2
done
echo "    API and database are up."

if [[ ! -d scripts/node_modules ]]; then
  echo "==> Installing script dependencies (seed)…"
  npm ci --prefix scripts
fi

echo "==> Seeding sample documents (skips if data already exists)…"
npm run seed

echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "  Portal is running"
echo "  • Web UI:  http://localhost:${FRONTEND_PORT}"
echo "  • API:     http://localhost:${PORT}"
echo "  • Health:  http://localhost:${PORT}/api/health"
echo ""
echo "  Stop:      npm stop"
echo "  Reset DB:  npm run db:reset"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""