#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

# shellcheck source=lib/docker-path.sh
source "$ROOT_DIR/scripts/lib/docker-path.sh"
require_docker

compose_quiet_ps() {
  docker_compose ps --status running -q 2>/dev/null || true
}

echo "==> Stopping Docker services…"

running_ids="$(compose_quiet_ps)"
if [[ -z "$running_ids" ]]; then
  echo "    No services are running for this project (nothing to stop)."
  exit 0
fi

set +e
down_output="$(docker_compose down 2>&1)"
down_status=$?
set -e

if [[ "$down_status" -eq 0 ]]; then
  echo "    Stopped. (Database volume kept — use npm run db:reset to wipe data.)"
  exit 0
fi

if [[ "$down_output" == *"could not find expected"* ]] || [[ "$down_output" == *"yaml:"* ]]; then
  echo "    docker compose could not read docker-compose.yml:" >&2
  echo "$down_output" >&2
  echo "    Fix YAML syntax in docker-compose.yml and try again." >&2
  exit 1
fi

echo "$down_output" >&2
exit "$down_status"