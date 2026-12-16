#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

# shellcheck source=lib/docker-path.sh
source "$ROOT_DIR/scripts/lib/docker-path.sh"
require_docker

echo "==> Removing containers and Postgres volume…"

set +e
down_output="$(docker_compose down -v 2>&1)"
down_status=$?
set -e

if [[ "$down_status" -eq 0 ]]; then
  echo "    Done. Run npm start to bring the stack back up."
  exit 0
fi

if [[ "$down_output" == *"could not find expected"* ]] || [[ "$down_output" == *"yaml:"* ]]; then
  echo "    docker compose could not read docker-compose.yml:" >&2
  echo "$down_output" >&2
  exit 1
fi

echo "$down_output" >&2
exit "$down_status"