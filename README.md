# Journalist

[![CI](https://github.com/Jabril-Mahamud/journalist/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/Jabril-Mahamud/journalist/actions/workflows/ci.yml)

A journaling app with structured templates, and your Todoist tasks next to what you write.
Next.js and FastAPI, running on [YON](https://github.com/Jabril-Mahamud/yon), the Kubernetes platform I built.

![The landing page: "Clarity, finally."](docs/images/home.png)

- **Write**: markdown, templates with typed fields, `#tags`, and drafts that survive closing the tab
- **Look back**: search, a calendar, "On this day" and writing stats
- **Take it with you**: export everything as Markdown or JSON

[All features](#features) · [Run it locally](#local-development) · [How it's deployed](#deployment)

---

## Tech Stack

| Layer | Technology |
| ------- | ----------- |
| Frontend | Next.js 16 + React 19 + Tailwind CSS v4 + shadcn/ui + TanStack Query |
| Backend | FastAPI + SQLAlchemy 2.0 + Pydantic, yoyo SQL migrations |
| Database | PostgreSQL (StatefulSet locally; YON-provisioned Postgres in prod) |
| Auth | Clerk (JWT verified against JWKS on every request) |
| Local infra | Kind + Helm (`make init`) |
| Production | YON on a k3s homelab: ArgoCD GitOps, cert-manager TLS, External Secrets, Tempo tracing |

---

## Prerequisites

- [Docker](https://docs.docker.com/get-docker/)
- [Kind](https://kind.sigs.k8s.io/docs/user/quick-start/#installation)
- [kubectl](https://kubernetes.io/docs/tasks/tools/)
- [Helm](https://helm.sh/docs/intro/install/)
- [Node.js 20+](https://nodejs.org/)
- [Python 3.11+](https://www.python.org/downloads/)

```bash
# Install kubectl
curl -LO "https://dl.k8s.io/release/$(curl -L -s https://dl.k8s.io/release/stable.txt)/bin/linux/amd64/kubectl"
chmod +x kubectl && sudo mv kubectl /usr/local/bin/kubectl

# Install Helm
curl https://raw.githubusercontent.com/helm/helm/main/scripts/get-helm-3 | bash

# Install Kind
curl -Lo ./kind https://kind.sigs.k8s.io/dl/v0.20.0/kind-linux-amd64
chmod +x ./kind && sudo mv ./kind /usr/local/bin/kind
```

---

## Local Development

### First time setup

```bash
make init
```

This creates the Kind cluster, builds Docker images, loads them into the cluster, and deploys everything with Helm. Your app will be running at:

- **Frontend:** <http://localhost:3001>
- **Backend:** <http://localhost:8001>
- **Health check:** <http://localhost:8001/health>

### Environment variables

Create `backend/.env` (see `backend/.env.example` for all required vars):

```env
DATABASE_URL=postgresql://postgres:[PASSWORD]@db.xxxx.supabase.co:5432/postgres
CLERK_JWKS_URL=https://your-clerk-domain/.well-known/jwks.json
CLERK_SECRET_KEY=sk_test_xxxx
ALLOWED_ORIGINS=http://localhost:3001
TODOIST_TOKEN=your-todoist-api-token  # Optional, for testing
```

Create `frontend/.env.local`:

```env
NEXT_PUBLIC_API_URL=http://localhost:8001
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_xxxx
CLERK_SECRET_KEY=sk_test_xxxx
```

### Secret Helm values

Create `journalist/values.secret.yaml` (gitignored — never commit this):

```bash
cat > journalist/values.secret.yaml << 'EOF'
postgres:
  user: postgres
  password: devpassword
  db: journalist
  host: postgres

clerk:
  jwks_url: https://your-clerk-domain/.well-known/jwks.json

cors:
  allowed_origins: http://localhost:3001
EOF
```

### Install git hooks

Run once after cloning. Installs a pre-push hook that runs lint, type checking, backend syntax, and Helm lint before every push:

```bash
./scripts/install-hooks.sh
```

To bypass in an emergency:

```bash
git push --no-verify
```

### Daily workflow

```bash
make dev      # Build images + deploy (run this after any code change)
make stop     # Stop everything at end of day
```

### Database migrations

This project uses [yoyo-migrations](https://ollycope.com/software/yoyo/latest/) for database schema migrations. The backend automatically runs migrations on startup via `entrypoint.sh`.

Migrations are plain SQL files in `backend/migrations/`:

```md
backend/migrations/
  0001_initial_schema.sql
  0002_add_indexes.sql
  0003_add_templates.sql
  0004_seed_builtin_templates.sql
  0005_update_builtin_templates.sql   # Updates built-ins to use structured syntax
```

**Creating a new migration:**

```bash
touch backend/migrations/0006_your_change.sql
```

Write plain SQL in the file. yoyo tracks which migrations have run and applies any pending ones automatically on the next deploy.

**Running migrations locally:**

```bash
cd backend
set -a && source .env && set +a
yoyo apply --no-config-file --database "$DATABASE_URL" ./migrations
```

### Smoke test

Manually verify the backend is working while `make dev` is running:

```bash
./scripts/smoke-test.sh
```

### Running tests

```bash
cd backend
pip install -r requirements/dev.txt
pytest
```

Tests use an in-memory SQLite database by default (no external dependencies).

### Other commands

```bash
make logs     # Backend logs
make logs-fe  # Frontend logs
make status   # Check pods and port forwarding
make destroy  # Nuclear option — deletes the entire cluster
```

---

## Template System

Templates use a custom field syntax that gets parsed into interactive form fields when creating an entry. On save, all fields assemble into a single markdown string stored in the entry's `content` column.

### Field syntax

```md
::type[Label]{options}
```

Any line that doesn't match this pattern is treated as static markdown and passed through as-is.

### Supported field types

| Type | Description | Markdown output |
| --- | --- | --- |
| `::textarea[Label]` | Large freetext box | Raw text, no label |
| `::text[Label]` | Single line input | `**Label:** value` |
| `::stars[Label]` | 1–5 star rating | `**Label:** ⭐⭐⭐⭐` |
| `::select[Label]{options="a,b,c"}` | Dropdown with free-type fallback | `**Label:** value` |
| `::number[Label]` | Number input | `**Label:** value` |
| `::checkbox[Label]` | Toggle | `**Label:** Yes / No` |

### Example template

```markdown
## {{date}}

::stars[Energy Level]

::select[Day Type]{options="rest,push,work,recovery"}

::textarea[Journal]

::text[Focus for tomorrow]
```

Assembled entry output:

```markdown
## Monday 2nd June

**Energy Level:** ⭐⭐⭐⭐

**Day Type:** Push

Had a solid session today, shipped the template feature...

**Focus for tomorrow:** Write tests
```

### Building templates

Templates are created and managed in **Settings → Templates**. The builder has two modes:

- **Visual** — drag-and-drop field editor, add fields from a picker
- **Raw** — edit the syntax directly as plain text

Switching between modes syncs the content both ways. Users can always override a `select` field by typing a custom value — nothing enforces the options strictly.

---

## Project Structure

```md
journalist/
├── backend/                  # FastAPI
│   ├── main.py              # App wiring: CORS, rate limits, routers, /health + /ready
│   ├── auth.py              # Clerk JWT verification (JWKS, cached keys)
│   ├── crypto.py            # Fernet encryption for the stored Todoist token
│   ├── models.py            # SQLAlchemy models
│   ├── database.py          # Engine + session
│   ├── schemas/             # Pydantic schemas, one file per entity
│   ├── crud/                # DB operations, one file per entity
│   ├── routers/             # entries, projects, templates, todoist
│   ├── migrations/          # yoyo plain-SQL migrations (run by entrypoint.sh)
│   └── tests/               # pytest, in-memory SQLite
├── frontend/                 # Next.js App Router
│   ├── app/(protected)/app/ # Authenticated pages
│   ├── components/          # Dialogs, template builder, shadcn/ui
│   ├── lib/                 # API client, template parser, TanStack Query hooks
│   └── __tests__/           # vitest
├── journalist/               # Helm chart (local Kind)
├── scripts/                  # git hooks, smoke test, port-forward
└── Makefile
```

---

## Deployment

It runs on **[YON](https://github.com/Jabril-Mahamud/yon)**, my Kubernetes deployment platform, on a k3s homelab:

- **GitOps**: the service is declared in a git repo that ArgoCD syncs, so an image bump is a commit.
- **Images** are built from this repo and pushed to the cluster's local registry, tagged with the git SHA.
- **One host, path-split ingress**: `/api` goes to FastAPI, `/` goes to Next.js. TLS comes from cert-manager.
- **Secrets** (`CLERK_SECRET_KEY`, …) are synced by External Secrets from the platform's secret store, never committed.
- **Postgres** is provisioned by the platform and injected as `DATABASE_URL` / `PG*`.
- **Tracing**: ingress-nginx sends spans to Tempo. The platform injects the standard `OTEL_*` env vars into every container.

This repo's GitHub Actions run lint, typecheck, tests, `pip-audit` and Helm lint on every PR and push. They never deploy:
shipping is a commit to that repo. The Helm chart here is for local Kind only
(it includes a nightly `pg_dump` CronJob; prod Postgres and its backups are the platform's job).

---

## Authentication

Auth is handled by [Clerk](https://clerk.com). JWTs from the frontend are verified on every request using Clerk's public JWKS endpoint — the backend never trusts unverified tokens.

To find your JWKS URL: Clerk Dashboard → Configure → Domains → copy the domain and append `/.well-known/jwks.json`.

---

## VS Code

The repo includes `.vscode/settings.json` with:

- Kubernetes schema validation and autocomplete for `journalist/templates/`
- 2-space YAML indentation with format on save
- Tuned indent-rainbow colours for deeply nested YAML
- `.git` folder visible in the explorer (but excluded from file search)

Recommended extensions: **YAML** (Red Hat), **indent-rainbow**, **Kubernetes** (Microsoft).

---

## Troubleshooting

**`values.secret.yaml` not found**

```bash
cat > journalist/values.secret.yaml << 'EOF'
postgres:
  user: postgres
  password: devpassword
  db: journalist
  host: postgres

clerk:
  jwks_url: https://your-clerk-domain/.well-known/jwks.json

cors:
  allowed_origins: http://localhost:3001
EOF
```

**kubectl or helm not found**

```bash
# kubectl
curl -LO "https://dl.k8s.io/release/$(curl -L -s https://dl.k8s.io/release/stable.txt)/bin/linux/amd64/kubectl"
chmod +x kubectl && sudo mv kubectl /usr/local/bin/kubectl

# helm
curl https://raw.githubusercontent.com/helm/helm/main/scripts/get-helm-3 | bash
```

**Cluster not found**

```bash
make init
```

**Ports already in use**

```bash
make stop && make dev
```

**Pods not starting**

```bash
kubectl get pods
kubectl describe pod <pod-name>
kubectl logs <pod-name>
```

**Everything is broken**

```bash
make destroy && make init
```

---

## Features

- Journal entries with markdown, projects (colour-coded), calendar and activity heatmap
- Templates with typed fields (`::type[Label]{options}`), a visual and raw builder, and auto-suggestion by day or time
- Todoist: connect an account, see and complete tasks, link tasks to entries (token encrypted at rest)
- Search across titles and content, with project and date filters
- Pinned entries, "On this day" memories, a "Surprise me" random entry, live word count and reading time
- Light, dark or system theme
- Draft autosave: close the dialog mid-sentence and it comes back next time (per user, expires after 7 days)
- Writing stats: totals, average length, current and longest streak, entries by weekday, top projects
- Inline `#tags` in any entry, separate from projects: shown on entries, filterable on All entries (`/app/all?tag=win`), searchable in the palette
- Export everything: a zip of Markdown files (one per entry, with YAML front matter) or a single JSON dump
- Keyboard-first: `N` new entry, `⌘K` / `Ctrl+K` command palette (jump to pages, search every entry), `Esc` closes

## Engineering notes

- JWTs verified against Clerk's JWKS on every request; rate limiting keyed on the real client IP
- Input bounds on every schema; per-user isolation tested for every entity
- Migrations run at container start and fail hard, so the app never boots against the wrong schema
- `/health` (liveness) and `/ready` (DB-checked readiness) probes
- Pre-push hook: ESLint, TypeScript, Python syntax, Helm lint, smoke test


## License

[Apache 2.0](LICENSE)
