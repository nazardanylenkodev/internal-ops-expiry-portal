# Internal Ops Document & Expiry Portal

Track permits, registrations, insurance, and compliance certificates. Statuses (`active`, `expiring_soon`, `expired`) are computed from expiry dates; reminders are logged to `expiry_alerts` (manual + scheduled worker).

**Stack:** React · Express · PostgreSQL · Docker Compose

---

## Quick start

**You need:** [Node.js 22+](https://nodejs.org/en/download) and [Docker Desktop](https://www.docker.com/products/docker-desktop/) (see [Prerequisites](#prerequisites) for install links).

```bash
# 1. One-time: install deps + .env
npm run setup
# Edit .env — set POSTGRES_PASSWORD and use the same password in DATABASE_URL

# 2. Start everything (build, health check, seed)
npm start
```

| What | URL |
|------|-----|
| **Web app** | http://localhost:8080 |
| **API health** | http://localhost:4000/api/health |

```bash
npm stop          # stop containers
npm run db:reset  # delete DB volume, then npm start again for a clean slate
```

**Hot reload (dev):** `npm run dev` → UI at http://localhost:5173

### What `npm start` runs

You do **not** start Postgres separately. One command brings up:

1. **postgres** — database (+ `schema.sql` on first run)
2. **backend** — API on port 4000 (waits until Postgres is healthy)
3. **worker** — expiry checks
4. **frontend** — UI on port 8080

Then the script waits until `GET /api/health` returns `{"ok":true,"db":"connected"}` and runs `npm run seed`.

Healthy response:

```json
{"ok":true,"db":"connected"}
```

If you see `"error":"Database connection failed"`, recreate the stack after pulling latest `docker-compose.yml`:

```bash
npm stop
docker compose up -d --build
curl -s http://localhost:4000/api/health
```

---

## First-time Docker setup (macOS)

Do this once after installing Docker Desktop:

1. Open **Docker Desktop** and wait until it shows **Running** (menu bar whale icon).
2. **Quit your terminal app completely** (Terminal, iTerm, or **Cursor**) and open a **new** window.  
   New installs often do not expose the `docker` CLI until you restart the shell.
3. Verify in the **new** terminal:

```bash
docker -v
docker compose version
```

On **zsh**, if `which docker` says `aliased to …` and no file path, that is normal for some setups. Check the real binary:

```bash
whence -p docker    # should print a path, e.g. ~/.docker/bin/docker
```

4. Optional check used by this repo’s scripts (bash, same as `npm start`):

```bash
npm run doctor
```

Then run `npm start` from the project root.

---

## Prerequisites

| Tool | Version | Install |
|------|---------|---------|
| **Node.js** | 22+ | [nodejs.org/en/download](https://nodejs.org/en/download) · [nvm](https://github.com/nvm-sh/nvm#installing-and-updating) · [Homebrew `node`](https://formulae.brew.sh/formula/node) |
| **npm** | 10+ (with Node) | Included with Node |
| **Docker Desktop** | Current | [docker.com/products/docker-desktop](https://www.docker.com/products/docker-desktop/) · [Mac guide](https://docs.docker.com/desktop/setup/install/mac-install/) |
| **Docker Compose** | v2+ | Bundled with Docker Desktop |
| **Git** | Any recent | [git-scm.com/downloads](https://git-scm.com/downloads) |

Linux without Desktop: [Docker Engine](https://docs.docker.com/engine/install/) + [Compose plugin](https://docs.docker.com/compose/install/).

**Optional:** `curl` (used by `npm start`); usually preinstalled on macOS.

**Recommended `PATH` for macOS** (add to `~/.zshrc` if `whence -p docker` is empty after a terminal restart):

```bash
export PATH="$HOME/.docker/bin:/Applications/Docker.app/Contents/Resources/bin:/usr/local/bin:/opt/homebrew/bin:$PATH"
```

Run `source ~/.zshrc` or open a new terminal after editing.

---

## Command reference

| Command | What it does |
|---------|----------------|
| `npm run doctor` | Verify Docker CLI works for bash / `npm start` |
| `npm run setup` | Create `.env`, `npm ci` in backend, frontend, scripts |
| `npm start` | Docker: full stack + wait for API + seed |
| `npm stop` | `docker compose down` (keeps DB volume) |
| `npm run dev` | Postgres in Docker + local API + Vite |
| `npm run seed` | Sample data (skips if DB already has rows) |
| `npm run seed:force` | Truncate and re-seed |
| `npm run worker:once` | One expiry check on the host |
| `npm run db:reset` | Remove containers and Postgres volume |
| `npm test` | Unit tests |
| `npm run build` | Production build |
| `npm run lint` | ESLint (frontend) |

---

## Configuration (`.env`)

Created by `npm run setup`.

| Variable | Purpose |
|----------|---------|
| `POSTGRES_PASSWORD` | Must match the password in `DATABASE_URL` |
| `DATABASE_URL` | For **host** tools (seed, `npm run dev`) — use `@localhost:5432` |
| `API_KEY` / `BASIC_AUTH_*` | Optional; set `VITE_API_KEY` too if enabled |
| `CORS_ORIGIN` | Allowed browser origins |
| `VITE_API_BASE_URL` | API URL for the Docker frontend build |

**Demo mode:** leave auth empty — API runs open locally.

**Note:** API and worker **containers** connect to Postgres as `postgres:5432` inside Docker (not `localhost`).

---

## Project layout

```text
backend/     Express API (TypeScript)
frontend/    React + Vite
scripts/     seed, worker, setup/start/dev helpers
shared/      Expiry status logic
schema.sql   DB schema (first Postgres start)
docs/openapi.yaml
```

---

## API (short)

Auth when enabled: `x-api-key`, `Authorization: Bearer …`, or HTTP Basic.

| Method | Path |
|--------|------|
| GET | `/api/health` |
| GET/POST | `/api/documents` |
| GET/PATCH/DELETE | `/api/documents/:id` |
| POST | `/api/documents/:id/remind` |
| GET | `/api/documents/alerts` |

Details: [docs/openapi.yaml](docs/openapi.yaml)

---

## Troubleshooting

| Problem | What to do |
|---------|------------|
| `docker: command not found` on `npm start` | Quit and **reopen the terminal** (or Cursor); run `npm run doctor`. Ensure Docker Desktop is **Running**. |
| `which docker` → `aliased to …` only | In zsh run `whence -p docker`. Add `~/.docker/bin` to `PATH` in `~/.zshrc` (see Prerequisites). |
| `Cannot connect to the Docker daemon` | Start Docker Desktop; wait until Running. |
| No `.env` | `npm run setup` |
| Health: `Database connection failed` | `npm stop` then `npm start`. Check `docker compose ps` (postgres healthy). Host `.env` `DATABASE_URL` is for seed/dev only (`localhost`); API container uses `postgres:5432`. Wrong/old password? `npm run db:reset` then `npm start`. |
| Empty UI | `npm run seed` |
| Frontend **401** | Match `VITE_API_KEY` to `API_KEY`, or clear auth for demo |
| **CORS** in dev | Add `http://localhost:5173` to `CORS_ORIGIN` |
| Seed / password errors | Same password in `POSTGRES_PASSWORD` and `DATABASE_URL` |
| Port in use | Change `PORT`, `FRONTEND_PORT`, or `POSTGRES_PORT` in `.env` |

Logs: `docker compose logs -f backend` · `docker compose logs -f worker`

---

## For reviewers

- Layered API, parameterized SQL, optional auth, rate limits, validation
- CI: `.github/workflows/ci.yml`
- [review.md](review.md) · [review-followup.md](review-followup.md)

ISC — portfolio use; replace sample data before real deployment.
