<div align="center">

# SalesPilot AI CRM

**A multi-tenant, AI-assisted sales CRM — NestJS + Prisma + PostgreSQL API with a Next.js 15 dashboard.**

![NestJS](https://img.shields.io/badge/NestJS-10-E0234E?logo=nestjs&logoColor=white)
![Next.js](https://img.shields.io/badge/Next.js-15-000000?logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![Prisma](https://img.shields.io/badge/Prisma-5-2D3748?logo=prisma&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-4169E1?logo=postgresql&logoColor=white)
![Stripe](https://img.shields.io/badge/Stripe-Billing-635BFF?logo=stripe&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-ready-2496ED?logo=docker&logoColor=white)
![License](https://img.shields.io/badge/license-UNLICENSED-lightgrey)

</div>

---

## Table of Contents

1. [Overview](#1-overview)
2. [Feature Status](#2-feature-status)
3. [Architecture](#3-architecture)
4. [Tech Stack](#4-tech-stack)
5. [Repository Layout](#5-repository-layout)
6. [Getting Started](#6-getting-started)
7. [Configuration](#7-configuration)
8. [Database](#8-database)
9. [Authentication & Authorization](#9-authentication--authorization)
10. [API Reference](#10-api-reference)
11. [Module Guides](#11-module-guides)
12. [Frontend Guide](#12-frontend-guide)
13. [Scripts Reference](#13-scripts-reference)
14. [Docker & Deployment](#14-docker--deployment)
15. [Security](#15-security)
16. [Known Limitations & Roadmap](#16-known-limitations--roadmap)
17. [Troubleshooting](#17-troubleshooting)
18. [License](#18-license)

---

## 1. Overview

SalesPilot is a full-stack CRM for sales teams. It combines the usual CRM building blocks — companies, contacts, customers, leads, pipelines, deals, tasks and meetings — with email tooling, reporting, Stripe subscription billing and a set of LLM-powered assistants (email writer, proposal generator, sales coach, meeting summarizer and chat over your CRM data).

**Design principles**

- **Multi-tenant by construction.** Every business record belongs to an `Organization`. All CRM routes are namespaced under `/organizations/:id/...`, and a guard verifies membership before any handler runs.
- **Role-based access control.** Five roles (`OWNER`, `ADMIN`, `MANAGER`, `SALES`, `VIEWER`) enforced with declarative `@Roles()` decorators.
- **Secure-by-default API.** Global input validation (whitelisting, rejecting unknown fields), `helmet`, CORS allow-listing, bcrypt password hashing, rotating refresh tokens and optional TOTP two-factor authentication.
- **Provider-agnostic AI.** Any OpenAI-compatible endpoint can be used by setting `AI_BASE_URL` and `AI_MODEL`.
- **Zero-config local development.** Without SMTP configured, outgoing emails are logged to the console so verification and reset links can be copied straight from the terminal.

---

## 2. Feature Status

> This table reflects what is wired end-to-end in the code today. "Backend" means the REST API exists; "Frontend" means there is a working UI for it.

| Area | Capability | Backend | Frontend |
|---|---|:---:|:---:|
| **Auth** | Register (creates user + organization), login, refresh-token rotation, logout, `/me` | ✅ | ✅ |
| | Email verification, forgot / reset password | ✅ | ❌ pages missing |
| | TOTP two-factor auth (generate, enable, disable, login challenge) | ✅ | 🟡 login challenge only; no enrolment UI |
| | Google & GitHub OAuth | ✅ | 🟡 callback handled; no sign-in buttons |
| **Organizations** | Create / list / update / delete, multi-org membership | ✅ | 🟡 General settings tab |
| | Members: list, change role, remove | ✅ | ✅ |
| | Invites: create, list, revoke, accept | ✅ | 🟡 create/list/revoke; no accept page |
| **CRM core** | Companies, Contacts, Customers (search, CRUD) | ✅ | ✅ |
| | Customer timeline & notes | ✅ | ❌ |
| **Sales** | Leads with stage Kanban board (drag & drop) | ✅ | ✅ |
| | Pipelines & stages (custom, won/lost flags) | ✅ | 🟡 create pipelines, add/delete stages; no rename/reorder/flag UI |
| | Deals with pipeline Kanban board (drag & drop) | ✅ | ✅ |
| **Work** | Tasks (status, priority, labels, due date, assignee) | ✅ | ✅ |
| | Meetings (schedule, date-range filter) | ✅ | ✅ |
| | In-app notifications | ✅ | ❌ |
| **Email** | Templates with `{{variable}}` substitution | ✅ | ✅ |
| | Send email, open-pixel & click tracking, status history | ✅ | ✅ |
| | Campaigns (grouping of emails) | ✅ | ❌ |
| **AI** | Email Writer, Proposal Generator, Sales Coach, Meeting Summary, CRM Chat | ✅ | ✅ |
| | Persistent conversation history | ✅ | 🟡 stored; no history browser |
| **Reports** | Revenue by month, conversion funnel, per-rep performance, team ranking | ✅ | ✅ |
| | CSV export (deals / leads / customers) | ✅ | ✅ |
| **Billing** | Stripe Checkout session, subscription status, cancel, webhooks | ✅ | ⚠️ see [Known Limitations](#16-known-limitations--roadmap) |
| **Platform admin** | Bootstrap admin, platform stats, users, organizations, plan override, payments, audit logs | ✅ | ❌ |
| **UX** | Global search, dark/light theme, responsive layout, marketing landing page | — | ✅ |

---

## 3. Architecture

```mermaid
flowchart LR
    subgraph Client
        UI["Next.js 15 dashboard<br/>React 19 · TanStack Query · Zustand"]
    end

    subgraph Server["NestJS API  (prefix: /api)"]
        GUARDS["JwtAuthGuard → OrgMemberGuard → RolesGuard"]
        MODS["Feature modules<br/>auth · organizations · CRM · deals · tasks<br/>emails · ai · reports · billing · admin"]
        GUARDS --> MODS
    end

    UI -- "REST + Bearer JWT" --> GUARDS
    MODS -- "Prisma ORM" --> PG[("PostgreSQL 16")]
    MODS -- "chat completions" --> LLM["OpenAI-compatible LLM"]
    MODS -- "Checkout · Subscriptions" --> STRIPE["Stripe"]
    STRIPE -- "signed webhooks" --> MODS
    MODS -- "SMTP (Nodemailer)" --> SMTP["Mail provider"]
    MODS -. "provisioned, not yet used" .-> REDIS[("Redis 7")]
```

### Request lifecycle

```
HTTP request
  └─ helmet / compression / CORS
      └─ ValidationPipe (whitelist · transform · forbidNonWhitelisted)
          └─ JwtAuthGuard        → authenticates the user from the Bearer token
              └─ OrgMemberGuard  → confirms membership of :id, attaches req.member
                  └─ RolesGuard  → enforces @Roles(...) when present
                      └─ Controller → Service → Prisma (always filtered by organizationId)
```

### Multi-tenancy model

- A **User** can belong to many **Organizations** through the **Member** join table (`@@unique([userId, organizationId])`), each membership carrying its own `Role`.
- Every tenant-owned table has an `organizationId` column (indexed) with `onDelete: Cascade`, so deleting an organization removes all of its data.
- Services scope every query by `organizationId` — IDs from other tenants return `404`, never data.

---

## 4. Tech Stack

### Backend (`salespilot-backend`)

| Concern | Technology |
|---|---|
| Framework | NestJS 10 (REST), Swagger / OpenAPI via `@nestjs/swagger` |
| Language | TypeScript 5 |
| Database | PostgreSQL 16 with Prisma 5 ORM and SQL migrations |
| Auth | Passport (`local`, `jwt`, `jwt-refresh`, `google-oauth20`, `github2`), `@nestjs/jwt`, bcrypt, `otplib` (TOTP), `qrcode` |
| Validation | `class-validator`, `class-transformer` |
| Email | Nodemailer (SMTP) |
| AI | `openai` SDK (works with any OpenAI-compatible base URL) |
| Billing | `stripe` SDK with signature-verified webhooks |
| Hardening | `helmet`, `compression`, strict CORS |
| Tooling | ESLint, Prettier, Jest (configured), ts-node, Docker |

### Frontend (`salespilot-frontend`)

| Concern | Technology |
|---|---|
| Framework | Next.js 15 (App Router, Turbopack in dev, `output: 'standalone'`) |
| UI | React 19, Tailwind CSS 3 (class-based dark mode), `lucide-react`, `class-variance-authority`, `tailwind-merge` |
| Data fetching | TanStack Query 5 |
| State | Zustand 5 with `persist` (auth + current organization) |
| Forms & validation | React Hook Form + Zod |
| Charts | Recharts |
| Payments UI | `@stripe/stripe-js`, `@stripe/react-stripe-js` |

---

## 5. Repository Layout

The project ships as two independent applications. The recommended layout is a simple monorepo:

```
salespilot/
├── salespilot-backend/            # NestJS API
│   ├── prisma/
│   │   ├── schema.prisma          # Full data model (see §8)
│   │   ├── migrations/            # SQL migrations + migration_lock.toml
│   │   └── seed.ts                # Demo organization seed
│   ├── src/
│   │   ├── main.ts                # Bootstrap: prefix, helmet, CORS, validation, Swagger
│   │   ├── app.module.ts          # Root module
│   │   ├── config/                # Typed environment configuration
│   │   ├── common/                # Guards (org-member, roles, platform-admin) & decorators
│   │   ├── prisma/                # Global PrismaService / PrismaModule
│   │   ├── auth/                  # Controllers, service, DTOs, guards, Passport strategies
│   │   ├── organizations/         # Orgs, members, invites
│   │   ├── companies/ contacts/ customers/
│   │   ├── leads/ pipelines/ deals/
│   │   ├── tasks/ meetings/ notifications/
│   │   ├── emails/                # Templates, campaigns, sending, tracking
│   │   ├── mail/                  # SMTP transport (console fallback)
│   │   ├── ai/                    # LLM assistants
│   │   ├── reports/               # Analytics + CSV export
│   │   ├── billing/               # Stripe checkout + webhook
│   │   ├── admin/                 # Platform-admin endpoints
│   │   └── users/
│   ├── docker-compose.yml         # postgres + redis + api (dev)
│   ├── Dockerfile                 # multi-stage: deps · development · build · production
│   └── .env.example
│
└── salespilot-frontend/           # Next.js dashboard
    ├── src/
    │   ├── app/                   # App Router pages (landing, auth, dashboard/*, billing/*)
    │   ├── components/            # Feature components, modal, sidebar, topbar, global search
    │   └── lib/
    │       ├── api/               # One typed client module per backend resource
    │       ├── api-client.ts      # fetch wrapper with automatic token refresh
    │       ├── store/             # Zustand stores (auth, organization)
    │       ├── types/             # Shared TypeScript models
    │       ├── theme/             # Light/dark theme provider
    │       └── pricing-plans.ts   # Plan catalogue for the billing UI
    ├── docker-compose.yml
    ├── Dockerfile
    └── .env.example
```

> **Note on the source archives:** the archive named `prisma.zip` contains the **entire backend** (`prisma/`, `src/` and project root files), and `src.zip` contains the **entire frontend**. Extract each into its own folder as shown above.

---

## 6. Getting Started

### Prerequisites

| Tool | Version | Notes |
|---|---|---|
| Node.js | 20+ | Matches the Docker images (`node:20-alpine`) |
| npm | 10+ | Lock files are `package-lock.json` |
| Docker + Compose | recent | Recommended path; provides Postgres and Redis |
| PostgreSQL | 16 | Only if running without Docker |
| Redis | 7 | Provisioned by Compose; not yet consumed by the code (see §16) |

### Option A — Docker (recommended)

**1. Start the backend stack** (PostgreSQL, Redis, API with hot reload):

```bash
cd salespilot-backend
cp .env.example .env          # review secrets before any non-local use
docker compose up --build
```

On boot the API container runs `prisma migrate deploy` and then `npm run start:dev`.

| Service | URL |
|---|---|
| API base | http://localhost:4000/api |
| Swagger UI | http://localhost:4000/api/docs |
| Health check | http://localhost:4000/api/health |

**2. Start the frontend:**

```bash
cd salespilot-frontend
cp .env.example .env
docker compose up --build
```

Open **http://localhost:3000**.

### Option B — Local (no Docker)

```bash
# Backend
cd salespilot-backend
npm install
cp .env.example .env            # point DATABASE_URL / REDIS_HOST at your local services
npm run prisma:generate
npm run prisma:migrate          # applies migrations (dev)
npm run start:dev

# Frontend (new terminal)
cd salespilot-frontend
npm install
cp .env.example .env
npm run dev                     # http://localhost:3000
```

### First run checklist

1. Open http://localhost:3000/register and create an account. Registration creates your user **and** an organization (you become its `OWNER`) and signs you in.
2. **Create a pipeline** (Dashboard → *Pipelines*). Deals require a pipeline with stages; see the note in [Known Limitations](#16-known-limitations--roadmap).
3. *(Optional)* Seed demo data: `npm run prisma:seed` (creates a "Demo Organization" only).
4. *(Optional)* Look in the API console for `Would send email:` to grab your email-verification link — no SMTP required locally.
5. *(Optional)* Promote yourself to platform admin — see [Platform administration](#platform-administration).

### Quick API smoke test (Swagger)

1. Open http://localhost:4000/api/docs.
2. `POST /auth/register` with `email`, `password` (min. 8 chars), `organizationName`.
3. Copy `accessToken` from the response → click **Authorize** → paste the token.
4. `GET /auth/me` should return your user. Use the returned organization ID for any `/organizations/{id}/...` route.

---

## 7. Configuration

### Backend environment variables

Copy `.env.example` to `.env`. Variables marked **†** are read by the code but are **not yet listed** in `.env.example`; add them manually when needed.

| Variable | Default | Required | Description |
|---|---|:---:|---|
| `NODE_ENV` | `development` | | Runtime mode |
| `PORT` | `4000` | | HTTP port |
| `API_PREFIX` | `api` | | Global route prefix (Swagger is served at `/<prefix>/docs`) |
| `CORS_ORIGIN` | `http://localhost:3000` | | Allowed browser origin (single value) |
| `DATABASE_URL` | — | ✅ | PostgreSQL connection string |
| `REDIS_HOST` / `REDIS_PORT` / `REDIS_PASSWORD` | `localhost` / `6379` / — | | Redis connection (reserved for background jobs) |
| `JWT_ACCESS_SECRET` | — | ✅ | Signs access tokens |
| `JWT_REFRESH_SECRET` | — | ✅ | Signs refresh tokens |
| `JWT_ACCESS_EXPIRES_IN` | `15m` | | Access-token lifetime |
| `JWT_REFRESH_EXPIRES_IN` | `7d` | | Refresh-token lifetime (format `<n>[smhd]`) |
| `JWT_VERIFICATION_SECRET` | — | ✅ | Signs email-verification tokens (24 h) |
| `JWT_RESET_SECRET` | — | ✅ | Signs password-reset tokens (1 h) |
| `JWT_2FA_SECRET` | — | ✅ | Signs the 5-minute 2FA challenge token |
| `FRONTEND_URL` | `http://localhost:3000` | ✅ | Used to build verification / reset / invite / OAuth redirect links |
| `BACKEND_URL` **†** | `http://localhost:4000/api` | | Public API URL used in email open/click tracking links |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` / `GOOGLE_CALLBACK_URL` | — | | Google OAuth |
| `GITHUB_CLIENT_ID` / `GITHUB_CLIENT_SECRET` / `GITHUB_CALLBACK_URL` | — | | GitHub OAuth |
| `SMTP_HOST` / `SMTP_PORT` / `SMTP_USER` / `SMTP_PASSWORD` / `SMTP_FROM` | — / `587` | | Outgoing mail. **If `SMTP_HOST` is empty, emails are logged instead of sent** |
| `OPENAI_API_KEY` | — | for AI | API key for the LLM provider |
| `AI_MODEL` | `gpt-4o-mini` | | Model name sent to the provider |
| `AI_BASE_URL` **†** | OpenAI default | | Point at any OpenAI-compatible provider |
| `STRIPE_SECRET_KEY` | — | for billing | Stripe secret key |
| `STRIPE_WEBHOOK_SECRET` | — | for billing | Signing secret for `/api/billing/webhook` |
| `ADMIN_BOOTSTRAP_SECRET` **†** | — | for admin | Shared secret used to promote the first platform admin |
| `S3_*` | — | | Declared in `.env.example`; **not used by the code yet** |

> **Docker note:** `docker-compose.yml` overrides `DATABASE_URL`, `REDIS_HOST` and `REDIS_PORT` for the `api` container so it talks to the `postgres` and `redis` services by name.

### Frontend environment variables

| Variable | Default | Description |
|---|---|---|
| `NEXT_PUBLIC_API_URL` | `http://localhost:4000/api` | Base URL of the backend API |
| `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` **†** | — | Stripe publishable key (required for the billing UI; throws if missing) |
| `NEXT_PUBLIC_STRIPE_PRICE_STARTER` **†** | — | Stripe Price ID for the Starter plan |
| `NEXT_PUBLIC_STRIPE_PRICE_PRO` **†** | — | Stripe Price ID for the Pro plan |
| `NEXT_PUBLIC_STRIPE_PRICE_ENTERPRISE` **†** | — | Stripe Price ID for the Enterprise plan |
| `NEXT_PUBLIC_WS_URL` | `http://localhost:4000` | Declared in `.env.example`; reserved for real-time features, **not used yet** |

> `NEXT_PUBLIC_*` values are inlined at build time. Rebuild the frontend after changing them.

### Third-party setup

<details>
<summary><strong>Google / GitHub OAuth</strong></summary>

1. Create OAuth credentials in the Google Cloud Console and/or GitHub Developer Settings.
2. Set the callback URLs to match `GOOGLE_CALLBACK_URL` / `GITHUB_CALLBACK_URL`
   (defaults: `http://localhost:4000/api/auth/google/callback` and `.../github/callback`).
3. Add the client ID and secret to `.env` and restart the API.
4. Start the flow by navigating the browser to `GET /api/auth/google` or `GET /api/auth/github`. On success the API redirects to `FRONTEND_URL/oauth-callback`, which stores the tokens and opens the dashboard. If the account has 2FA enabled, the redirect goes to `/login` with a `tempToken` instead.

Without credentials the strategies fall back to a `not-configured` placeholder and the OAuth endpoints will not complete a login.
</details>

<details>
<summary><strong>Stripe</strong></summary>

1. In the Stripe dashboard (test mode), create one recurring **Price** per plan (Starter, Pro, Enterprise).
2. Set `STRIPE_SECRET_KEY` on the backend; set the publishable key and the three `NEXT_PUBLIC_STRIPE_PRICE_*` variables on the frontend.
3. Forward webhooks to your local API with the Stripe CLI and copy the printed signing secret into `STRIPE_WEBHOOK_SECRET`:
   ```bash
   stripe listen --forward-to localhost:4000/api/billing/webhook
   ```
4. Webhook events handled: `checkout.session.completed`, `invoice.paid`, `invoice.payment_failed`, `customer.subscription.updated`, `customer.subscription.deleted`.
</details>

<details>
<summary><strong>AI provider</strong></summary>

Set `OPENAI_API_KEY`. To use a different OpenAI-compatible provider (e.g. a gateway, a self-hosted model server or another vendor), also set `AI_BASE_URL` and `AI_MODEL`. Until a key is set, AI endpoints return `400` with a clear configuration message.
</details>

---

## 8. Database

PostgreSQL via Prisma. The complete model lives in [`prisma/schema.prisma`](salespilot-backend/prisma/schema.prisma); tables are mapped to `snake_case` plural names (e.g. `Deal` → `deals`, `AiMessage` → `ai_prompts`).

### Entity groups

| Group | Models |
|---|---|
| **Tenancy & identity** | `Organization`, `User`, `Member`, `OrganizationInvite`, `RefreshToken`, `Permission`, `MemberPermission` |
| **CRM core** | `Company`, `Contact`, `Customer` |
| **Sales** | `Lead`, `Pipeline`, `Stage`, `Deal` |
| **Work** | `Task`, `Meeting` |
| **Email** | `EmailTemplate`, `EmailCampaign`, `Email` |
| **Platform** | `Notification`, `Subscription`, `Payment` |
| **Records** | `Activity`, `Note`, `Attachment`, `AuditLog` |
| **AI** | `AiConversation`, `AiMessage` |

### Simplified relationship diagram

```mermaid
erDiagram
    ORGANIZATION ||--o{ MEMBER : has
    USER ||--o{ MEMBER : "belongs via"
    ORGANIZATION ||--o{ COMPANY : owns
    ORGANIZATION ||--o{ CONTACT : owns
    ORGANIZATION ||--o{ CUSTOMER : owns
    ORGANIZATION ||--o{ LEAD : owns
    ORGANIZATION ||--o{ PIPELINE : owns
    PIPELINE ||--|{ STAGE : contains
    PIPELINE ||--o{ DEAL : holds
    STAGE ||--o{ DEAL : "current stage"
    CUSTOMER ||--o{ DEAL : "has"
    LEAD |o--o{ DEAL : "converts to"
    DEAL ||--o{ TASK : "has"
    DEAL ||--o{ MEETING : "has"
    CUSTOMER ||--o{ NOTE : "has"
    ORGANIZATION ||--o{ SUBSCRIPTION : "billed via"
    SUBSCRIPTION ||--o{ PAYMENT : records
    EMAIL_TEMPLATE ||--o{ EMAIL : "used by"
    EMAIL_CAMPAIGN ||--o{ EMAIL : groups
    AI_CONVERSATION ||--o{ AI_MESSAGE : contains
```

### Enumerations

| Enum | Values |
|---|---|
| `Role` | `OWNER`, `ADMIN`, `MANAGER`, `SALES`, `VIEWER` |
| `SubscriptionPlan` | `FREE`, `STARTER`, `PRO`, `ENTERPRISE` |
| `SubscriptionStatus` | `ACTIVE`, `TRIALING`, `PAST_DUE`, `CANCELED`, `INCOMPLETE` |
| `LeadStage` | `NEW`, `CONTACTED`, `QUALIFIED`, `PROPOSAL`, `NEGOTIATION`, `WON`, `LOST` |
| `LeadPriority` | `LOW`, `MEDIUM`, `HIGH` |
| `DealStatus` | `OPEN`, `WON`, `LOST` |
| `TaskStatus` / `TaskPriority` | `TODO`, `IN_PROGRESS`, `DONE` / `LOW`, `MEDIUM`, `HIGH`, `URGENT` |
| `EmailStatus` | `DRAFT`, `QUEUED`, `SENT`, `FAILED` |
| `AiConversationType` | `EMAIL_WRITER`, `PROPOSAL_GENERATOR`, `SALES_COACH`, `MEETING_SUMMARY`, `CUSTOMER_CHAT` |

### Migrations

| Migration | Purpose |
|---|---|
| `20260708225434_add_auth_module` | Initial schema (organizations, auth, CRM, sales, email, billing, AI, audit) |
| `20260720064151_add_platform_admin` | Adds `users.isPlatformAdmin` |

```bash
npm run prisma:migrate                    # create + apply a migration in development
npm run prisma:migrate:deploy             # apply existing migrations (CI / production)
npm run prisma:studio                     # browse data in Prisma Studio
npm run prisma:generate                   # regenerate the Prisma client
npm run prisma:seed                       # seed the demo organization
```

### Business rules enforced in the data layer

- Deleting an `Organization` cascades to all tenant data.
- A deal can only be placed in a stage that belongs to its own pipeline (validated on create and move).
- Moving a deal into a stage flagged `isWon` / `isLost` sets `status` to `WON` / `LOST` and stamps `closedAt`; moving it back reopens the deal.
- An organization must always retain at least one `OWNER`.

---

## 9. Authentication & Authorization

### Token model

| Token | Lifetime | Secret | Purpose |
|---|---|---|---|
| Access JWT | `JWT_ACCESS_EXPIRES_IN` (15 m) | `JWT_ACCESS_SECRET` | `Authorization: Bearer` on every API call |
| Refresh JWT | `JWT_REFRESH_EXPIRES_IN` (7 d) | `JWT_REFRESH_SECRET` | Exchanged at `/auth/refresh`; persisted in `refresh_tokens` and **rotated** (the old token is revoked) on each use |
| Verification token | 24 h | `JWT_VERIFICATION_SECRET` | Email verification link |
| Reset token | 1 h | `JWT_RESET_SECRET` | Password-reset link (completing a reset revokes all refresh tokens) |
| 2FA challenge token | 5 min | `JWT_2FA_SECRET` | Bridges password login and TOTP code entry |

Passwords are hashed with **bcrypt (12 rounds)**; the minimum length is 8 characters.

### Login flows

```
Password login
  POST /auth/login ──► (2FA off) ──► { accessToken, refreshToken }
                  └──► (2FA on)  ──► { requiresTwoFactor: true, tempToken }
                                        └─ POST /auth/2fa/verify { tempToken, code } ──► tokens

OAuth login
  GET /auth/google | /auth/github ──► provider consent ──► callback
      ──► redirect to FRONTEND_URL/oauth-callback?accessToken=…&refreshToken=…
      (or /login?tempToken=…&twoFactor=true when 2FA is enabled)
```

Accounts created through OAuth are marked email-verified automatically.

### Roles & permissions

Role checks run via `@Roles(...)` after `OrgMemberGuard`. Endpoints **without** a `@Roles` decorator are open to **any member** of the organization.

| Action | OWNER | ADMIN | MANAGER | SALES | VIEWER |
|---|:---:|:---:|:---:|:---:|:---:|
| Read CRM data, reports, AI tools | ✅ | ✅ | ✅ | ✅ | ✅ |
| Create / update companies, contacts, customers, leads, deals, tasks, meetings, email templates | ✅ | ✅ | ✅ | ✅ | ✅ ¹ |
| Delete companies, contacts, customers, leads, deals, tasks | ✅ | ✅ | ✅ | ❌ | ❌ |
| Create / update / delete email campaigns | ✅ | ✅ | ✅ | ❌ | ❌ |
| Create / delete pipelines, manage stages | ✅ | ✅ | ❌ | ❌ | ❌ |
| Update organization, manage members & invites | ✅ | ✅ | ❌ | ❌ | ❌ |
| Start checkout / cancel subscription | ✅ | ✅ | ❌ | ❌ | ❌ |
| Delete the organization | ✅ | ❌ | ❌ | ❌ | ❌ |

¹ **`VIEWER` is not currently read-only** — write endpoints that lack a `@Roles` decorator accept any member. Add `@Roles(...)` to those routes (or a write-guard) if you need a true read-only role. The `Permission` / `MemberPermission` tables exist for fine-grained permissions but are **not enforced yet**.

### Platform administration

A separate `isPlatformAdmin` flag on `User` gates the `/admin/*` endpoints through `PlatformAdminGuard`, independent of organization roles.

```bash
# 1. Set ADMIN_BOOTSTRAP_SECRET in the backend .env and restart the API.
# 2. Register a normal user, then promote it:
curl -X POST http://localhost:4000/api/admin/bootstrap \
  -H "Content-Type: application/json" \
  -d '{"email":"you@example.com","secret":"<ADMIN_BOOTSTRAP_SECRET>"}'
# 3. Remove ADMIN_BOOTSTRAP_SECRET from the environment and restart.
```

> The bootstrap endpoint is protected only by the shared secret and can be called repeatedly. Unset the secret after promoting your admin.

---

## 10. API Reference

- **Base URL:** `http://localhost:4000/api` (configurable via `API_PREFIX`)
- **Interactive docs:** `GET /api/docs` (Swagger UI with *Authorize* for Bearer tokens)
- **Auth:** `Authorization: Bearer <accessToken>` unless marked *Public*
- **Tenant routes:** `/organizations/:id/...` — `:id` is the organization ID and the caller must be a member
- **Validation:** unknown or malformed fields are rejected with `400`

The tables below are a summary; Swagger is the source of truth for request/response schemas.

### Health

| Method | Path | Access |
|---|---|---|
| GET | `/health` | Public |

### Authentication — `/auth`

| Method | Path | Access | Description |
|---|---|---|---|
| POST | `/auth/register` | Public | Create user + organization (as `OWNER`), send verification email |
| POST | `/auth/login` | Public | Email/password; may return a 2FA challenge |
| POST | `/auth/refresh` | Refresh token | Rotate the token pair |
| POST | `/auth/logout` | Bearer | Revoke all refresh tokens |
| GET | `/auth/me` | Bearer | Current user |
| POST | `/auth/verify-email` | Public | Verify email with token |
| POST | `/auth/resend-verification` | Bearer | Resend verification email |
| POST | `/auth/forgot-password` | Public | Request reset email |
| POST | `/auth/reset-password` | Public | Set a new password with token |
| POST | `/auth/2fa/generate` | Bearer | Create TOTP secret + QR code |
| POST | `/auth/2fa/enable` | Bearer | Confirm a code to enable 2FA |
| POST | `/auth/2fa/disable` | Bearer | Disable 2FA (needs a valid code) |
| POST | `/auth/2fa/verify` | Public | Complete login with `tempToken` + code |
| GET | `/auth/google`, `/auth/github` | Public | Begin OAuth |
| GET | `/auth/google/callback`, `/auth/github/callback` | Public | OAuth callbacks |

### Organizations — `/organizations`, `/invites`

| Method | Path | Min. role | Description |
|---|---|---|---|
| POST | `/organizations` | Any user | Create organization (caller becomes `OWNER`; a **Default Pipeline** with 7 stages is created) |
| GET | `/organizations` | Any user | Organizations the caller belongs to |
| GET | `/organizations/:id` | Member | Get organization |
| PATCH | `/organizations/:id` | ADMIN | Update details |
| DELETE | `/organizations/:id` | OWNER | Delete organization and all data |
| GET | `/organizations/:id/members` | Member | List members |
| PATCH | `/organizations/:id/members/:memberId` | ADMIN | Change role |
| DELETE | `/organizations/:id/members/:memberId` | ADMIN | Remove member |
| POST | `/organizations/:id/invites` | ADMIN | Invite by email (7-day token) |
| GET | `/organizations/:id/invites` | ADMIN | List pending invites |
| DELETE | `/organizations/:id/invites/:inviteId` | ADMIN | Revoke invite |
| POST | `/invites/accept` | Any user | Accept an invite (email must match) |

### CRM core

All paths are prefixed with `/organizations/:id`.

| Resource | Endpoints | Notes |
|---|---|---|
| **Companies** `/companies` | `POST /` · `GET /?search=` · `GET /:companyId` · `PATCH /:companyId` · `DELETE /:companyId` | Delete: MANAGER+ |
| **Contacts** `/contacts` | `POST /` · `GET /?search=` · `GET /:contactId` · `PATCH /:contactId` · `DELETE /:contactId` | Delete: MANAGER+ |
| **Customers** `/customers` | `POST /` · `GET /?search=` · `GET /:customerId` · `PATCH /:customerId` · `DELETE /:customerId` | Delete: MANAGER+ |
| | `GET /:customerId/timeline` | Merged notes, activities and meetings |
| | `POST /:customerId/notes` | Add a note |

### Sales

| Resource | Endpoints | Notes |
|---|---|---|
| **Leads** `/leads` | `POST /` · `GET /?stage=&assignedUserId=` · `GET /board` · `GET /:leadId` · `PATCH /:leadId` · `PATCH /:leadId/stage` · `DELETE /:leadId` | `board` returns leads grouped by stage; assigning a lead notifies the assignee; delete: MANAGER+ |
| **Pipelines** `/pipelines` | `GET /` · `GET /:pipelineId` · `POST /` · `DELETE /:pipelineId` | Writes: ADMIN+ |
| | `POST /:pipelineId/stages` · `PATCH /:pipelineId/stages/:stageId` · `DELETE /:pipelineId/stages/:stageId` | Rename, reorder, flag won/lost — ADMIN+ |
| **Deals** `/deals` | `POST /` · `GET /?pipelineId=&assignedUserId=` · `GET /board?pipelineId=` · `GET /:dealId` · `PATCH /:dealId` · `PATCH /:dealId/move` · `DELETE /:dealId` | `move` updates status/`closedAt` and notifies the assignee; delete: MANAGER+ |

### Work

| Resource | Endpoints | Notes |
|---|---|---|
| **Tasks** `/tasks` | `POST /` · `GET /?status=&assignedUserId=&dealId=` · `GET /:taskId` · `PATCH /:taskId` · `PATCH /:taskId/status` · `DELETE /:taskId` | Assignment notifies the assignee; delete: MANAGER+ |
| **Meetings** `/meetings` | `POST /` · `GET /?from=&to=` · `GET /:meetingId` · `PATCH /:meetingId` · `DELETE /:meetingId` | `from` / `to` are ISO dates |
| **Notifications** `/notifications` | `GET /?unreadOnly=true` · `PATCH /:notificationId/read` · `PATCH /read-all` | Scoped to the current user |

### Email

| Method | Path | Min. role | Description |
|---|---|---|---|
| POST / GET | `/organizations/:id/email-templates` | Member | Create / list templates |
| GET / PATCH / DELETE | `/organizations/:id/email-templates/:templateId` | Member | Manage a template |
| POST | `/organizations/:id/email-campaigns` | MANAGER | Create a campaign |
| GET | `/organizations/:id/email-campaigns[/:campaignId]` | Member | List / get (with its emails) |
| PATCH / DELETE | `/organizations/:id/email-campaigns/:campaignId` | MANAGER | Update / delete |
| POST | `/organizations/:id/emails/send` | Member | Send from a template or raw subject/body |
| GET | `/organizations/:id/emails?campaignId=&status=` | Member | List sent emails |
| GET | `/organizations/:id/emails/:emailId` | Member | Email with open/click timestamps |
| GET | `/track/open/:emailId` | Public | 1×1 tracking pixel |
| GET | `/track/click/:emailId?url=` | Public | Records the click, then redirects |

### AI — `/organizations/:id/ai`

| Method | Path | Body (summary) | Returns |
|---|---|---|---|
| POST | `/ai/email-writer` | `prompt`, optional `customerId` | `{ email, conversationId }` |
| POST | `/ai/proposal-generator` | optional `dealId`, `notes` | `{ proposal, conversationId }` (Markdown: Scope / Pricing / Timeline) |
| POST | `/ai/sales-coach` | `question`, optional `dealId` | `{ advice, conversationId }` |
| POST | `/ai/meeting-summary` | `transcript` | `{ summary, conversationId }` (Summary / Action Items / Risks / Next Steps) |
| POST | `/ai/chat` | `message`, optional `conversationId` | `{ reply, conversationId }` |
| GET | `/ai/conversations` | — | Current user's conversations |
| GET | `/ai/conversations/:conversationId` | — | Full conversation with messages |

### Reports — `/organizations/:id/reports`

| Method | Path | Description |
|---|---|---|
| GET | `/reports/revenue?months=6` | Monthly revenue from won deals |
| GET | `/reports/conversion` | Lead funnel counts per stage + overall conversion rate |
| GET | `/reports/performance` | Per-member revenue, deals won and tasks completed |
| GET | `/reports/team-ranking` | Members ranked by revenue won |
| GET | `/reports/export?type=deals\|leads\|customers` | CSV download |

### Billing

| Method | Path | Min. role | Description |
|---|---|---|---|
| POST | `/organizations/:id/billing/checkout` | ADMIN | Create a Stripe Checkout session → `{ url }` (body: `priceId`, `plan`) |
| GET | `/organizations/:id/billing/subscription` | Member | Current subscription (defaults to `FREE`) |
| POST | `/organizations/:id/billing/cancel` | ADMIN | Cancel the Stripe subscription |
| POST | `/billing/webhook` | Stripe signature | Webhook receiver (raw body required) |

### Platform admin — `/admin`

| Method | Path | Access |
|---|---|---|
| POST | `/admin/bootstrap` | Shared secret |
| GET | `/admin/stats` | Platform admin |
| GET | `/admin/users?page=&pageSize=` | Platform admin |
| GET | `/admin/organizations?page=&pageSize=` | Platform admin |
| PATCH | `/admin/organizations/:orgId/plan` | Platform admin |
| GET | `/admin/payments?page=&pageSize=` | Platform admin |
| GET | `/admin/audit-logs?page=&pageSize=` | Platform admin |

---

## 11. Module Guides

### Pipelines, leads & deals

- **Leads** carry a coarse lifecycle (`NEW → … → WON/LOST`), value, probability (0–100), source, priority and assignee. `GET /leads/board` returns them grouped by stage for a Kanban view, and `PATCH /leads/:id/stage` powers drag & drop.
- **Pipelines** are fully customizable per organization. Each stage has an `order` and optional `isWon` / `isLost` flags. New organizations created via `POST /organizations` receive a **Default Pipeline**: *New → Contacted → Qualified → Proposal → Negotiation → Won → Lost*.
- **Deals** live in a pipeline stage and carry value, currency (default `USD`), probability, status and assignee. `PATCH /deals/:id/move` validates stage ownership, updates status and `closedAt`, and notifies the assignee.

### Email

- **Templates** support `{{variable}}` placeholders. Pass `variables: { name: "Ada" }` to `POST /emails/send`; unmatched placeholders are left intact.
- **Sending** creates an `Email` record as `QUEUED`, injects a tracking pixel, sends through SMTP and marks it `SENT` (or `FAILED` and rethrows).
- **Open tracking** — a hidden `<img>` calls `GET /track/open/:emailId`; the first hit stamps `openedAt`.
- **Click tracking** — wrap links as `{BACKEND_URL}/track/click/:emailId?url=<encoded destination>`; the first hit stamps `clickedAt` and redirects.
- Tracking only works when `BACKEND_URL` is reachable by the recipient's mail client (not `localhost`).
- With no `SMTP_HOST`, the API logs each message to the console instead of sending it.

### AI assistants

| Assistant | Context it uses |
|---|---|
| **Email Writer** | Your prompt + optional customer / company / contact names |
| **Proposal Generator** | Optional deal title, value, stage and customer + free-form notes; outputs Markdown |
| **Sales Coach** | Optional deal with its 10 most recent notes and 10 most recent activities |
| **Meeting Summary** | The transcript you provide |
| **CRM Chat** | A bounded snapshot: the 50 most recently updated customers (with last-activity date), lead counts by stage, and deal counts by status, plus up to 20 prior messages of the conversation |

Every exchange is saved to `ai_conversations` / `ai_prompts` and is only visible to the user who created it. The chat assistant is instructed to answer only from the supplied data and to say so when the data is insufficient. It uses context-stuffing, not retrieval — it will not see records outside the snapshot.

### Billing

1. An `OWNER`/`ADMIN` calls `POST /billing/checkout` with a Stripe `priceId` and `plan`; the API creates (or reuses) a Stripe customer and returns a Checkout URL.
2. Stripe calls `POST /billing/webhook`. The raw request body is preserved (`rawBody: true`) and the signature is verified with `STRIPE_WEBHOOK_SECRET`.
3. Event handling:

| Stripe event | Effect |
|---|---|
| `checkout.session.completed` | Subscription → `ACTIVE`, stores Stripe subscription ID; organization plan set |
| `invoice.paid` | Records a `SUCCEEDED` payment |
| `invoice.payment_failed` | Records a `FAILED` payment; subscription → `PAST_DUE` |
| `customer.subscription.updated` | Syncs status and `currentPeriodEnd` |
| `customer.subscription.deleted` | Subscription → `CANCELED`; organization plan reset to `FREE` |

Plan catalogue shown in the UI: **Starter $29/mo**, **Pro $79/mo**, **Enterprise (custom)**.

### Reports

Revenue is computed from deals with `status = WON` and a `closedAt` inside the requested window. Conversion uses lead stage counts. Performance and ranking aggregate won deals and completed tasks per member. CSV output is RFC-4180 escaped.

### Notifications

Created automatically when a lead or task is assigned to someone else, and when an assigned deal changes stage. They are stored per user and organization (`IN_APP` channel). Reading them is available via the API; a UI is not yet built.

---

## 12. Frontend Guide

### Routes

| Route | Description |
|---|---|
| `/` | Marketing landing page (features, pricing, FAQ) |
| `/login`, `/register` | Authentication (login includes the 2FA code step) |
| `/oauth-callback` | Receives OAuth tokens and redirects to the dashboard |
| `/dashboard` | KPI cards, monthly revenue bar chart, lead-conversion pie chart |
| `/dashboard/companies` · `contacts` · `customers` | CRM records with search and create/edit/delete |
| `/dashboard/leads` | Drag-and-drop Kanban by lead stage |
| `/dashboard/pipelines` | Create pipelines, add and delete stages (rename / reorder / won-lost flags are API-only) |
| `/dashboard/deals` | Drag-and-drop Kanban per pipeline |
| `/dashboard/tasks` · `meetings` | Three-column task board (To Do / In Progress / Done) and meeting scheduling |
| `/dashboard/emails` | Sent emails, templates and the send form |
| `/dashboard/ai` | Five-tab AI workspace |
| `/dashboard/reports` | Revenue, funnel, team ranking and CSV export |
| `/dashboard/settings` | General, Members (invites & roles) and Billing tabs |
| `/billing/success`, `/billing/cancelled` | Post-checkout landing pages |

### Client architecture

- **`lib/api-client.ts`** — a thin `fetch` wrapper that injects the Bearer token. On a `401` it calls `/auth/refresh` once, stores the rotated pair and retries the request; if refresh fails it logs the user out.
- **`lib/api/*.ts`** — one module per backend resource returning typed promises; **`lib/types/*.ts`** holds the matching models.
- **TanStack Query** manages caching, invalidation and loading states.
- **Zustand stores** — `auth-store` (tokens + user) and `org-store` (organizations + active organization) are persisted to `localStorage`.
- **Theming** — class-based dark mode with a toggle in the top bar.
- **Global search** — debounced search across companies, contacts, customers, deals and leads.

---

## 13. Scripts Reference

### Backend

| Script | Description |
|---|---|
| `npm run start:dev` | Run with watch mode |
| `npm run start:debug` | Run with the Node inspector |
| `npm run build` / `npm run start:prod` | Compile to `dist/` and run it |
| `npm run lint` / `npm run format` | ESLint (auto-fix) / Prettier |
| `npm test` · `test:watch` · `test:cov` · `test:e2e` | Jest runners (see §16 — no tests are written yet) |
| `npm run prisma:generate` · `prisma:migrate` · `prisma:migrate:deploy` · `prisma:studio` · `prisma:seed` | Prisma workflows |

### Frontend

| Script | Description |
|---|---|
| `npm run dev` | Next.js dev server with Turbopack |
| `npm run build` / `npm start` | Production build and server |
| `npm run lint` | ESLint |

---

## 14. Docker & Deployment

### Images

Both Dockerfiles are multi-stage (`deps` → `development` → `build` → `production`).

| Target | Backend | Frontend |
|---|---|---|
| `development` | Hot reload via `npm run start:dev`; source mounted by Compose | `next dev` on port 3000 |
| `production` | `node dist/main` on port 4000, includes `prisma/` for migrations | Next.js standalone server (`node server.js`) on port 3000 |

Build a production image:

```bash
docker build --target production -t salespilot-api ./salespilot-backend
docker build --target production -t salespilot-web ./salespilot-frontend
```

### Production checklist

- [ ] Generate **strong, unique** values for all five `JWT_*` secrets (e.g. `openssl rand -base64 48`).
- [ ] Set `NODE_ENV=production`, and set `FRONTEND_URL`, `CORS_ORIGIN` and `BACKEND_URL` to your real HTTPS origins.
- [ ] Use a managed PostgreSQL instance; run `npx prisma migrate deploy` as a release step (do **not** run `migrate dev`).
- [ ] Terminate TLS in front of both apps; the API sets security headers via `helmet`.
- [ ] Configure real SMTP credentials, or verification / reset / invite emails will only be logged.
- [ ] Configure Stripe live keys, create the live Prices, and register the webhook endpoint `https://<api-host>/api/billing/webhook`.
- [ ] Unset `ADMIN_BOOTSTRAP_SECRET` after promoting the first platform admin.
- [ ] Rebuild the frontend with the production `NEXT_PUBLIC_*` values (they are baked in at build time).
- [ ] Review the items in [Security](#15-security) before exposing the app publicly.

> **Frontend production image:** the Dockerfile copies `/app/public`, but the project has no `public/` folder. Create an empty `public/` directory (e.g. with a `.gitkeep`) or remove that `COPY` line, otherwise `docker build --target production` fails.

---

## 15. Security

### Implemented controls

- Global `ValidationPipe` with `whitelist`, `transform` and `forbidNonWhitelisted`.
- `helmet` security headers, response compression and an explicit CORS origin with credentials.
- bcrypt password hashing (cost 12); generic responses on credential failure.
- Short-lived access tokens, **rotating** refresh tokens persisted server-side and revocable; refresh tokens are revoked on logout and password reset.
- Optional TOTP 2FA with a 5-minute challenge token.
- Tenant isolation: membership guard on every organization route and `organizationId` scoping in every query.
- Organization-ownership safeguards (an organization can never be left without an `OWNER`).
- Invite tokens are 256-bit random values, expire after 7 days and must be accepted by the invited email address.
- Stripe webhooks are accepted only with a valid signature over the raw body.
- Secrets are read from the environment; `.env` files are git-ignored.

### Hardening recommendations

These are gaps found while reviewing the code; address them before a public launch.

| # | Area | Finding | Recommendation |
|---|---|---|---|
| 1 | Token storage | The frontend persists access and refresh tokens in `localStorage`, readable by any XSS. | Move to `httpOnly`, `Secure`, `SameSite` cookies, or at minimum add a strict CSP. |
| 2 | OAuth redirect | Tokens are returned in the redirect **query string** (`/oauth-callback?accessToken=…`), where they can leak via history and logs. | Use a short-lived one-time code exchanged by the frontend, or set cookies on the redirect. |
| 3 | Click tracker | `GET /track/click/:emailId?url=` redirects to any supplied URL (**open redirect**). | Store the destination server-side or sign the URL; allow-list schemes (`http`/`https`). |
| 4 | Rate limiting | `@nestjs/throttler` is installed but not enabled; login, 2FA, forgot-password and AI endpoints are unthrottled. | Register `ThrottlerModule` globally with stricter limits on `/auth/*` and `/ai/*`. |
| 5 | 2FA secret | The TOTP secret is stored in plaintext in `users.twoFactorSecret`. | Encrypt at rest (application-level key or KMS). |
| 6 | Read-only role | `VIEWER` can call write endpoints that have no `@Roles` decorator. | Add role guards to write routes, or introduce a default-deny write policy. |
| 7 | Admin bootstrap | Callable repeatedly with only a shared secret. | Unset the secret after first use, or make the route one-shot. |
| 8 | Audit trail | The `audit_logs` table is only read (by `/admin/audit-logs`); nothing writes to it yet. | Emit audit events from sensitive operations (role changes, deletions, billing). |
| 9 | Tracking URLs | Open/click IDs are unauthenticated identifiers by design. | Acceptable for pixels, but pair with signed URLs if exposure is a concern. |

---

## 16. Known Limitations & Roadmap

This section is deliberately candid so contributors know exactly where the project stands.

### Issues to fix first

| Priority | Issue | Details |
|:---:|---|---|
| 🔴 | **In-app plan upgrade is broken** | *Settings → Billing* calls `POST /organizations/:id/billing/subscribe-intent` (an embedded Stripe `PaymentElement` flow), but the backend only implements `POST /billing/checkout` (Stripe-hosted Checkout, returns `{ url }`). Either implement `subscribe-intent` on the API (returning `clientSecret` + `subscriptionId`) **or** switch the UI to `createCheckoutSession` and redirect to the returned URL — the frontend client for it already exists in `lib/api/billing.ts`. |
| 🔴 | **Email links lead to missing pages** | The API emails links to `/verify-email`, `/reset-password` and `/accept-invite`, and the UI has no "forgot password" screen. None of these routes exist in the frontend yet. |
| 🟠 | **No default pipeline after sign-up** | Only `POST /organizations` seeds the *Default Pipeline*. `POST /auth/register` creates the organization without one, so new users must create a pipeline before creating deals. Seed the same pipeline inside the registration transaction. |
| 🟠 | **No automated tests** | Jest and Supertest are configured, but there are no spec files or `test/` directory. |
| 🟡 | **Env template incomplete** | `.env.example` omits `BACKEND_URL`, `AI_BASE_URL`, `ADMIN_BOOTSTRAP_SECRET` (backend) and the Stripe publishable key / Price IDs (frontend). The backend ZIP also contains a duplicate `src/.env.example` and a stray `src/env-additions.txt`. |

### Declared but not yet implemented

| Item | State |
|---|---|
| Redis / BullMQ background jobs | Redis is provisioned in Compose and `@nestjs/bullmq`, `bullmq`, `ioredis` are installed; no queues or processors exist. Emails are sent inline. |
| Real-time (Socket.IO) | `@nestjs/websockets`, `@nestjs/platform-socket.io` and `socket.io-client` are installed; there is no gateway or client. Kanban boards use REST on drop. |
| File attachments / S3 | `Attachment` model and `S3_*` variables exist; no upload endpoints or storage client. |
| Fine-grained permissions | `Permission` / `MemberPermission` tables exist; not enforced. |
| Activity feed | The `Activity` table is read by the customer timeline, but no code creates activity records yet. |
| Google Calendar sync | `Meeting.googleEventId` column exists; no integration. |
| Notification channels | `EMAIL`, `PUSH`, `SLACK` enum values exist; only `IN_APP` rows are created. |
| Campaign dispatch | Campaigns group emails; there is no bulk-send / scheduling flow. |
| Semantic search / RAG | AI chat uses a bounded data snapshot; the schema contains no vector columns. |
| i18n | Not implemented. |
| Seed data | `prisma/seed.ts` creates only a demo organization (no users, leads or deals). |

### Frontend surfaces not yet built

Notification center · 2FA enrolment · OAuth sign-in buttons · customer timeline & notes · email campaigns · AI conversation history · platform-admin console · verify-email / forgot / reset / accept-invite pages.

### Suggested roadmap

1. Resolve the billing flow mismatch and add the missing auth/invite pages.
2. Apply the security hardening items in [§15](#15-security).
3. Add unit tests for services and e2e tests for auth, tenancy isolation and RBAC; wire up CI (lint · test · build · `prisma migrate deploy` check).
4. Introduce BullMQ for email sending, reminders (task due / meeting) and campaign dispatch.
5. Add WebSocket gateways for live Kanban updates and notifications.
6. Build the file-attachment pipeline (S3 / R2) and activity logging.
7. Pagination for list endpoints (currently unpaginated except the admin routes).

---

## 17. Troubleshooting

| Symptom | Likely cause & fix |
|---|---|
| `AI features are not configured yet…` (400) | `OPENAI_API_KEY` is empty. Set it (and optionally `AI_BASE_URL` / `AI_MODEL`) and restart the API. |
| `Billing is not configured yet…` (400) | `STRIPE_SECRET_KEY` is missing. |
| Stripe webhook returns signature errors | `STRIPE_WEBHOOK_SECRET` is wrong, or a proxy altered the raw body. Use `stripe listen` locally and copy its signing secret. |
| No verification / reset / invite email arrives | `SMTP_HOST` is unset — the message is logged in the API console under `Would send email:`. |
| Google/GitHub login does nothing | Missing client credentials or callback URL mismatch with the provider console. |
| Browser shows CORS errors | `CORS_ORIGIN` must exactly match the frontend origin (scheme, host and port). |
| `Organization membership could not be verified` / `403` | The token user isn't a member of the `:id` organization in the URL. |
| Deal creation fails with "Pipeline not found" | The organization has no pipeline yet — create one under *Pipelines*. |
| `@prisma/client did not initialize yet` | Run `npm run prisma:generate`. |
| `P1001: Can't reach database server` | Postgres isn't running or `DATABASE_URL` host is wrong (`localhost` locally, `postgres` inside Compose). |
| Port 3000 / 4000 / 5432 / 6379 already in use | Stop the conflicting process or change the published ports in `docker-compose.yml`. |
| Frontend `NEXT_PUBLIC_*` changes have no effect | They are inlined at build time — restart `npm run dev` or rebuild the image. |
| `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY is not set` | Add the key to the frontend `.env` (or `.env.local`). |
| Tracking pixel never fires | `BACKEND_URL` isn't publicly reachable from the recipient's mail client. |

---

## 18. License

The packages are marked `"private": true` with `"license": "UNLICENSED"` — **all rights reserved**. No permission is granted to use, copy, modify or distribute this software without explicit written consent from the owner. Replace this section if you choose to open-source the project.
