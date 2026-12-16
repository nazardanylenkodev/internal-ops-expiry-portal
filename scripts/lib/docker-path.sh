# shellcheck shell=bash
# Resolves the real `docker` binary for bash scripts (npm start).
# zsh aliases like `docker='_lc docker'` are NOT visible to bash — only files on PATH count.

DOCKER_BIN=""

_resolve_docker_executable() {
  local dir candidate bin
  local -a candidates=(
    /usr/local/bin
    /opt/homebrew/bin
    "${HOME}/.docker/bin"
    /Applications/Docker.app/Contents/Resources/bin
  )

  bin="$(command -v docker 2>/dev/null || true)"
  if [[ -n "$bin" && -x "$bin" && "$bin" != *"alias"* ]]; then
    echo "$bin"
    return 0
  fi

  for dir in "${candidates[@]}"; do
    candidate="${dir}/docker"
    if [[ -x "$candidate" ]]; then
      echo "$candidate"
      return 0
    fi
  done

  return 1
}

ensure_docker_on_path() {
  local resolved
  if ! resolved="$(_resolve_docker_executable)"; then
    return 1
  fi
  DOCKER_BIN="$resolved"
  export DOCKER_BIN
  export PATH="$(dirname "$resolved"):${PATH}"
  return 0
}

# Use in scripts: docker_compose up -d   (not bare `docker` if PATH is unreliable)
docker_compose() {
  if [[ -z "${DOCKER_BIN}" ]]; then
    ensure_docker_on_path || return 127
  fi
  "$DOCKER_BIN" compose "$@"
}

print_docker_path_help() {
  cat <<'EOF'

Docker CLI not found for bash scripts (npm start uses bash, not zsh).

In zsh you may see:
  which docker   →  docker: aliased to _lc docker

That is a shell alias (e.g. lean-ctx). Aliases do NOT apply to npm/bash scripts.
Find the real binary in zsh:

  whence -p docker

Typical macOS locations:
  /Applications/Docker.app/Contents/Resources/bin/docker
  ~/.docker/bin/docker

Fix — add to ~/.zshrc (and restart Terminal / Cursor):

  export PATH="$HOME/.docker/bin:/Applications/Docker.app/Contents/Resources/bin:/usr/local/bin:/opt/homebrew/bin:$PATH"

Docker Desktop:
  1. Running (whale icon in menu bar)
  2. Settings → Troubleshoot → reset CLI symlinks if offered
  3. Docs: https://docs.docker.com/desktop/setup/install/mac-install/

Then verify in a NEW terminal:

  bash scripts/check-docker.sh
  npm start

EOF
}

require_docker() {
  if ensure_docker_on_path; then
    return 0
  fi
  print_docker_path_help >&2
  exit 127
}