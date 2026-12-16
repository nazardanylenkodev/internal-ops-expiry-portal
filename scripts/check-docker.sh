#!/usr/bin/env bash
# Diagnostic: run `bash scripts/check-docker.sh` or `npm run doctor`
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
# shellcheck source=lib/docker-path.sh
source "$ROOT_DIR/scripts/lib/docker-path.sh"

echo "Shell: bash (same as npm start)"
echo "HOME=$HOME"
echo ""

if command -v docker >/dev/null 2>&1; then
  echo "Before fix: docker on PATH -> $(command -v docker)"
else
  echo "Before fix: docker NOT on PATH"
fi

if ensure_docker_on_path; then
  echo "After fix:  docker -> $(command -v docker)"
  "$DOCKER_BIN" -v
  docker_compose version
else
  echo "After fix:  still not found"
  print_docker_path_help
  exit 1
fi
