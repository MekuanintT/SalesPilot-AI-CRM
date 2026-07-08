# SalesPilot AI CRM — Backend

NestJS + PostgreSQL + Prisma + Redis/BullMQ API for SalesPilot AI CRM.

## Stack
- NestJS (REST API, WebSockets, Swagger docs)
- PostgreSQL + Prisma ORM
- Redis + BullMQ (background jobs)
- JWT + Passport (local, Google OAuth, GitHub OAuth)
- OpenAI API (AI features)
- Stripe (billing)

## Getting started (Docker — recommended)

```bash
cp .env.example .env
docker compose up --build
```

This starts Postgres, Redis, and the API with hot-reload. On boot it runs
`prisma migrate deploy` automatically. The API will be available at:

- API: http://localhost:4000/api
- Swagger docs: http://localhost:4000/api/docs
- Health check: http://localhost:4000/api/health

## Getting started (local, no Docker)

Requires Node 20+, a local Postgres instance, and a local Redis instance.

```bash
npm install
cp .env.example .env   # edit DATABASE_URL / REDIS_HOST to point at your local services
npm run prisma:generate
npm run prisma:migrate
npm run start:dev
```

## Seeding demo data

```bash
npm run prisma:seed
```

## Project structure

```
src/
  config/          # typed env configuration
  common/          # shared guards, decorators, filters, pipes (added as we build modules)
  app.module.ts     # root module
  main.ts           # bootstrap (Swagger, CORS, validation, security middleware)
prisma/
  schema.prisma     # Full DB schema: org/auth, CRM core, pipeline, tasks,
                     # email, billing, activities, audit log, AI module
  seed.ts           # demo data seed script
```

## Database schema

The schema in `prisma/schema.prisma` covers every module from the spec:

- **Org & auth**: `Organization`, `User`, `Member`, `Permission`/`MemberPermission`, `OrganizationInvite`, `RefreshToken`
- **CRM core**: `Company`, `Contact`, `Customer`
- **Sales**: `Lead`, `Pipeline`, `Stage`, `Deal`
- **Work**: `Task`, `Meeting`
- **Email**: `EmailTemplate`, `EmailCampaign`, `Email`
- **Notifications & billing**: `Notification`, `Subscription`, `Payment`
- **Records**: `Activity`, `Note`, `Attachment`, `AuditLog`
- **AI**: `AiConversation`, `AiMessage` (maps to `ai_prompts` table per spec)

After pulling this down, generate your first migration (needs a running Postgres — via `docker compose up -d postgres` or your own local instance):

```bash
npm run prisma:migrate -- --name init
```

This creates the `prisma/migrations/` folder and applies it. `docker compose up` for the full stack will then just run `migrate deploy` against it.

## Auth module

Endpoints live under `/api/auth` (see full list + try-it-out in Swagger at
`/api/docs`):

| Endpoint | Purpose |
|---|---|
| `POST /auth/register` | Create user + organization (as OWNER), sends verification email |
| `POST /auth/login` | Email+password login. Returns tokens, or `{ requiresTwoFactor: true, tempToken }` if 2FA is on |
| `POST /auth/refresh` | Exchange a refresh token for a new pair (rotates the old one) |
| `POST /auth/logout` | Revoke all refresh tokens for the current user |
| `GET /auth/me` | Get the current user (requires `Authorization: Bearer <accessToken>`) |
| `POST /auth/verify-email` | Verify email via the token from the verification link |
| `POST /auth/resend-verification` | Resend the verification email |
| `POST /auth/forgot-password` / `POST /auth/reset-password` | Password reset flow |
| `POST /auth/2fa/generate` | Get a QR code to scan in an authenticator app |
| `POST /auth/2fa/enable` / `POST /auth/2fa/disable` | Turn 2FA on/off (needs a valid code) |
| `POST /auth/2fa/verify` | Complete login when 2FA is required |
| `GET /auth/google`, `GET /auth/github` | Start OAuth flow (needs client ID/secret in `.env`) |

**No SMTP configured?** Verification and reset emails just get logged to the
terminal (look for `Would send email:` in the console) so you can copy the
link out during local development.

**Quick test via Swagger:**
1. `docker compose up` (or run locally), open http://localhost:4000/api/docs
2. Try `POST /auth/register` with an email/password/organizationName
3. Copy the `accessToken` from the response, click "Authorize" in Swagger, paste it in as `Bearer <token>`
4. Try `GET /auth/me` — should return your user

**OAuth setup:** Google/GitHub login will 404 until you add real
`GOOGLE_CLIENT_ID`/`GOOGLE_CLIENT_SECRET` and `GITHUB_CLIENT_ID`/`GITHUB_CLIENT_SECRET`
to `.env` from their respective developer consoles, with callback URLs matching
`GOOGLE_CALLBACK_URL` / `GITHUB_CALLBACK_URL`.

## Roadmap (build order)

1. ✅ Project scaffold + Docker Compose
2. ✅ Full Prisma schema (Customers, Leads, Deals, Pipelines, Tasks, Emails, Notifications, etc.)
3. ✅ Auth module (register/login, JWT access+refresh, Google/GitHub OAuth, email verification, 2FA)
4. Organizations module (multi-tenant, invites, roles/permissions)
5. Customers, Leads, Deals, Pipeline modules
6. Tasks, Calendar, Notifications
7. AI module (email writer, proposal generator, sales coach, meeting summary, chat-with-data)
8. Email module (send, templates, campaigns, tracking)
9. Billing (Stripe)
10. Reports & Admin panel
11. Tests (unit + e2e) and CI/CD
