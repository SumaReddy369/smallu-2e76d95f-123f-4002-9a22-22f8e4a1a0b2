# Secure Task Management System

Production-oriented NX monorepo: **NestJS** API (TypeORM, JWT, RBAC), **Angular** dashboard (Tailwind CSS, CDK drag-and-drop), and shared libraries **`@smallu/data`** (DTOs, enums) and **`@smallu/auth`** (permission math, Nest metadata keys, `@RequireRoles`).

## Quick start

### Prerequisites

- Node.js 20+
- npm

### Install

```bash
npm install
```

### Environment

Copy `.env.example` to `.env` in the workspace root. Set a strong `JWT_SECRET` for any non-local deployment.

| Variable | Purpose |
|----------|---------|
| `JWT_SECRET` | HMAC key for signing access tokens |
| `JWT_EXPIRES_SEC` | Access token lifetime (seconds) |
| `DB_TYPE` | `sqlite` (default) or `postgres` |
| `DATABASE_PATH` | SQLite file path when using SQLite |
| `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` | PostgreSQL connection |
| `TYPEORM_SYNC` | Set `false` in production (use migrations instead) |
| `CORS_ORIGIN` | Comma-separated allowed browser origins |
| `PORT` | API port (default `3000`) |

### Run the API

```bash
npm run start:api
```

Listens on `http://localhost:3000`. On first run with an empty database, SQLite is created and **demo users** are seeded (see below).

### Run the dashboard

```bash
npm run start:dashboard
```

Open `http://localhost:4200`. The app stores the JWT in `localStorage` and sends `Authorization: Bearer <token>` on API requests (HTTP interceptor).

**OneDrive / synced folders:** If `nx serve` fails with `EPERM` on `.angular/cache` (Vite trying to replace `deps_ssr`), the dashboard `serve` target sets **`prebundle: false`** so the dev server does not use that cache path. First builds may be larger/slower; moving the repo to a non-synced path (e.g. `C:\dev\smallu`) is still ideal.

### Tests

```bash
npm run test:all
```

Covers RBAC helpers (`libs/auth`), `RbacService`, `PermissionsGuard`, `AuthService`, `TasksController`, Angular `TaskService` HTTP wiring, and component tests.

---

## Architecture (NX)

| Path | Role |
|------|------|
| `apps/api` | NestJS: `AuthModule` (JWT, register/login/session), `TasksModule` (CRUD + stats + reminders), `AuditModule`, `OrganizationsModule`, `RbacModule` (guards, effective role resolution) |
| `apps/dashboard` | Angular SPA: login, register, task board (Kanban), filters, sort by priority/due date, analytics panel, reminders panel, audit modal, dark mode |
| `libs/data` | Shared enums: `OrgRole`, `Permission`, `AuditAction`, `AuditResource`, task category/status/priority; DTO shapes (`TaskDto`, `SessionDto`, `TaskStatsDto`, `ReminderDto`) |
| `libs/auth` | Pure RBAC: role ordering, `hasPermission`, `permissionsForRole`, `PERMISSIONS_KEY`, `ROLES_KEY`, `RequireRoles` decorator |

**Why split libs:** Permission strings and role→permission maps live in one place; Nest guards import `hasPermission` so rules stay testable without HTTP. API-specific resolution (organization hierarchy, memberships) stays in `RbacService`.

```mermaid
flowchart LR
  subgraph client [Dashboard]
    UI[Angular + Tailwind + CDK]
    HTTP[HttpClient + auth interceptor]
  end
  subgraph api [API]
    J[JwtAuthGuard]
    P[PermissionsGuard]
    R[RbacService]
  end
  DB[(SQLite / PostgreSQL)]
  HTTP --> J --> P --> R --> DB
```

---

## Data model

- **User** — `email` (unique), `password_hash` (bcrypt). There is **no** single `organizationId` on the user row; membership is modeled explicitly (many-to-many) so a user can be tied to orgs with different roles.
- **Organization** — `name`, optional **`parent_id`** (null = root). The app enforces a **two-level** hierarchy in business logic (root + child).
- **UserOrganization** — composite `(user_id, organization_id)` with **`role`**: `OWNER`, `ADMIN`, or `VIEWER`.
- **Task** — `title`, `description`, `status` (`TODO` | `IN_PROGRESS` | `DONE`), `category` (`WORK` | `PERSONAL`), **`priority`** (`LOW` | `MEDIUM` | `HIGH` | `URGENT`), **`due_date`** (nullable ISO date), `organization_id`, `created_by_id`, `sort_order`, timestamps.
- **AuditLog** — `user_id`, `action` (`CREATE` | `UPDATE` | `DELETE` | `READ`), `resource` (e.g. `TASK`), optional `resource_id`, `metadata` JSON, `created_at` (serves as **timestamp**).

```mermaid
erDiagram
  USER ||--o{ USER_ORGANIZATION : has
  ORGANIZATION ||--o{ USER_ORGANIZATION : ""
  ORGANIZATION ||--o{ TASK : contains
  USER ||--o{ TASK : creates
  ORGANIZATION |o--o{ ORGANIZATION : parent
  USER ||--o{ AUDIT_LOG : writes
  TASK {
    string id PK
    string title
    string description
    string category
    string status
    string priority
    date due_date
    int sort_order
    string organization_id FK
    string created_by_id FK
  }
```

---

## RBAC

### Roles (hierarchy)

`OWNER` > `ADMIN` > `VIEWER` (see `roleRank` / `hasAtLeastRole` in `libs/auth`).

### Permissions (avoid hardcoding in controllers)

| Permission | Meaning |
|------------|---------|
| `CREATE_TASK` | Create tasks in an organization |
| `READ_TASK` | Read tasks (list scoped by visibility) |
| `UPDATE_TASK` | Update tasks in an organization |
| `DELETE_TASK` | Delete tasks in an organization |
| `VIEW_AUDIT_LOG` | Read audit entries |

### Role → permissions (default)

| Role | Tasks | Audit |
|------|-------|--------|
| `OWNER` | Full CRUD | Yes (`VIEW_AUDIT_LOG`) |
| `ADMIN` | Full CRUD | Yes (`VIEW_AUDIT_LOG`) — per assessment ("Owner and Admin only") |
| `VIEWER` | Read only | No |

### Effective role & hierarchy

- **Effective role** for organization `O` walks **up** the parent chain until a **membership** is found; that role applies to tasks in `O` (so an `OWNER` on a parent org is treated as `OWNER` for child org tasks).
- **Visible organizations** for listing: every org where the user has a membership, **plus all descendants**, so parent membership implies visibility into child org tasks.

### Guards and decorators

- **`JwtAuthGuard` (global `APP_GUARD`)** — Registered application-wide; every route requires a valid Bearer JWT **except** routes marked `@Public()` (`POST /auth/login`, `POST /auth/register`, `GET /`). This matches "token verification on all endpoints" with explicit public exceptions.
- **Passport JWT** — Extract header → verify signature/expiry → attach `user` to request (same as custom middleware).
- **`PermissionsGuard`** — Reads `@RequirePermissions(...)`; resolves `organizationId` from body, query, `params.organizationId`, or **`params.id`** via **Task** lookup for `PUT`/`DELETE /tasks/:id`. For `GET /tasks` and `GET /audit-log` (no org in request), uses **`hasTaskReadInAnyVisibleOrg`** / **`canReadAudit`** respectively.
- **`RolesGuard`** — Optional; use with `@RequireRoles(...)` from `@smallu/auth` when a route is role-centric.
- **DTO validation** — `class-validator` + global `ValidationPipe` (whitelist, forbid non-whitelisted).

---

## API (examples)

Base URL: `http://localhost:3000` (no `/api` prefix).

### Auth

**POST /auth/register** — Creates user, root organization, and `OWNER` membership.

```json
{
  "email": "you@example.com",
  "password": "long-password",
  "organizationName": "My Org"
}
```

Response matches login (access token + user summary).

**POST /auth/login**

```json
{ "email": "owner@demo.local", "password": "password123" }
```

```json
{
  "accessToken": "<jwt>",
  "tokenType": "Bearer",
  "expiresIn": 28800,
  "user": { "id": "…", "email": "owner@demo.local" }
}
```

**GET /auth/me** (Bearer required) — Returns the user's RBAC session snapshot.

```json
{
  "userId": "…",
  "email": "owner@demo.local",
  "organizations": [
    {
      "id": "…",
      "name": "Acme Corp",
      "parentId": null,
      "role": "OWNER",
      "permissions": ["CREATE_TASK", "READ_TASK", "UPDATE_TASK", "DELETE_TASK", "VIEW_AUDIT_LOG"]
    }
  ],
  "capabilities": {
    "canViewAudit": true,
    "canCreateTask": true,
    "canUpdateTask": true,
    "canDeleteTask": true
  }
}
```

### Tasks (Bearer required)

| Method | Path | Permission | Description |
|--------|------|------------|-------------|
| GET | `/tasks` | `READ_TASK` | List tasks scoped by org visibility |
| POST | `/tasks` | `CREATE_TASK` | Create task (body includes `organizationId`) |
| PUT | `/tasks/:id` | `UPDATE_TASK` | Edit task |
| DELETE | `/tasks/:id` | `DELETE_TASK` | Delete task |
| GET | `/tasks/stats` | `READ_TASK` | Analytics: counts by status, category, priority; overdue/upcoming |
| GET | `/tasks/reminders` | `READ_TASK` | Overdue + due-within-48h tasks sorted by urgency |

**POST /tasks** example:

```json
{
  "title": "New item",
  "organizationId": "<uuid>",
  "category": "WORK",
  "priority": "HIGH",
  "dueDate": "2026-04-15",
  "status": "TODO"
}
```

### Organizations

**GET /organizations** — Organizations visible to the user (membership + descendants); fields `id`, `name`, `parentId`.

### Audit

**GET /audit-log** — Requires `VIEW_AUDIT_LOG` (**OWNER** and **ADMIN**; **VIEWER** denied). Results are scoped to the calling user's visible organizations.

---

## Advanced features (standout extensions)

### 1. Smart Task Reminders & Priority System

- **Priority levels:** LOW, MEDIUM, HIGH, URGENT — stored per task, visible as color-coded badges.
- **Due dates:** Optional ISO date per task; overdue detection runs automatically.
- **Reminders panel:** Bell icon in the header shows a count badge when overdue tasks exist. Click to see all overdue + upcoming (within 48 hours) tasks sorted by urgency.
- **`GET /tasks/reminders`:** API endpoint returns scoped reminders (respects RBAC visibility).
- **Sort by priority / due date:** New sort modes in the dashboard.
- **Visual overdue indicators:** Red-tinted badges and "Xd overdue" labels on task cards.

In production, this would integrate with a cron job and an email service (e.g. SendGrid, SES) to deliver email reminders at configured intervals. The `GET /tasks/reminders` endpoint already provides the scoped data needed by such a scheduler.

### 2. Dashboard Analytics Panel

- **`GET /tasks/stats`:** API endpoint returns aggregated statistics: total tasks, breakdown by status/category/priority, overdue count, due-within-24h count, and completion rate.
- **Analytics toggle:** Accessible via the bar-chart icon in the header.
- **Stat cards:** Total, To-Do, In Progress, Done, Overdue, Completion % — with color-coded numbers.
- **Priority breakdown bar:** Horizontal stacked bar chart showing URGENT/HIGH/MEDIUM/LOW distribution with legend.
- **Real-time updates:** Stats refresh after every create, edit, delete, or drag-drop status change.

---

## Seeded demo users

Password for all: `password123`

| Email | Role | Scope |
|-------|------|--------|
| owner@demo.local | OWNER | Acme Corp (parent) |
| admin@demo.local | ADMIN | Engineering (child) |
| viewer@demo.local | VIEWER | Engineering (child) |

---

## Bonus features implemented

| Feature | Status |
|---------|--------|
| Task completion visualization (progress ring) | Done |
| Dark/light mode toggle | Done |
| Keyboard shortcuts | `Ctrl+N` (new task), `Ctrl+K` (search), `Esc` (close modals) |
| Registration UI | Done (separate page with org name) |
| RBAC-aware UI (capability-driven) | Done — buttons/sections hidden based on `GET /auth/me` capabilities |
| Role badge in header | Done — shows highest role (Owner/Admin/Viewer) |

---

## Tradeoffs and limitations

- **`synchronize: true`** (when `TYPEORM_SYNC` is not `false`) is convenient for development; production should use **migrations** and PostgreSQL.
- **Access token only** — no refresh-token rotation (see future work).
- **Audit on list** — `GET /tasks` logs a `READ` row (can be noisy at scale; tune or sample in production).
- **RBAC evaluation** walks org trees per request; at scale, cache effective roles per request or use materialized paths.
- **Permissions as enums** — The role→permission map is defined in code (`libs/auth/src/lib/rbac.ts`), not a database permissions table. This is a deliberate tradeoff: simpler, faster, and the fixed set of 5 permissions doesn't need runtime configuration. A database-backed model would allow dynamic permission assignment.
- **Two-level org hierarchy** — Modeled with `parentId` on Organization; depth enforcement is at the application layer (seed creates root + one child).
- **E2E** — Playwright project exists; full API E2E is not the primary test layer here (unit tests focus on RBAC).

---

## Future improvements

- **Refresh tokens** — Short-lived access + rotating refresh, httpOnly cookies optional.
- **RBAC caching** — Per-request memoization or Redis for hot paths.
- **CSRF** — If sessions move to cookies, use CSRF tokens; with Bearer-only SPA, risk profile differs.
- **Email reminders** — Cron job + email service (SendGrid/SES) triggered from `GET /tasks/reminders` data.
- **Advanced role delegation** — Allow Owner to assign/revoke roles from the dashboard.
- **Scaling** — Stateless API behind a load balancer; PostgreSQL with read replicas; horizontal pod autoscaling.
- **Security headers** — Helmet, rate limiting, stricter CORS in production.

---

## State management (frontend)

The dashboard uses **Angular signals** (`signal`, `computed`) and injectable **services** (`AuthService`, `TaskService`) for server state — no NgRx required by the brief. Session state (capabilities, role badge) is derived from `GET /auth/me` via computed signals.

## Testing

- **Backend (Jest):** `libs/auth` RBAC helpers; `RbacService` (inheritance, audit access, cross-org denial); `PermissionsGuard`; `AuthService` (login); `TasksController` (delegation + permission metadata).
- **Frontend (Jest):** root `App` smoke test; `TaskService` HTTP wiring; `TasksPageComponent` state; run `npm run test:all`.

## Submission (official instructions)

1. **Repository name:** `firstnameInitial` + `lastname` + hyphen + random UUID, e.g. `jdoe-0a19fc14-d0eb-42ed-850d-63023568a3e3`.
2. **Upload** via the official submission form (ensures routing to the hiring team).
3. **Video (up to 10 minutes, e.g. `.mp4`):** Walk through the solution, emphasize **authentication** and **RBAC** decisions, and call out **tradeoffs** and **unfinished** areas. No editing required; if sharing a link, use "anyone with the link can view." Max ~300 MB if uploading.
