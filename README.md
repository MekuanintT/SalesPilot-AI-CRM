# SalesPilot AI CRM

A full-stack, multi-tenant SaaS CRM with AI tools and Stripe subscription billing built in — built solo from scratch.

## Features

- **Multi-tenant auth** — register/login, JWT access + refresh tokens, Google & GitHub OAuth, email verification, 2FA
- **Organizations** — multi-org support, role-based permissions (Owner/Admin/Manager/Sales/Viewer), team invites
- **CRM core** — companies, contacts, customers, leads, with a full activity timeline
- **Sales pipelines** — custom pipelines and stages, drag-and-drop Kanban board for deals
- **Tasks & meetings** — Kanban task board, meeting scheduling with a calendar-style list view
- **AI tools** — email writer, proposal generator, sales coach, meeting summarizer, and a chat assistant that answers questions using your live CRM data
- **Email campaigns** — templates with variable substitution, send tracking, open/click tracking
- **Reports** — revenue, lead conversion funnel, team performance ranking, CSV export
- **Billing** — Stripe Checkout subscriptions (Free/Starter/Pro/Enterprise), webhook-driven sync
- **Platform admin panel** — cross-tenant user/org/payment management

## Tech Stack

**Backend**
- NestJS · PostgreSQL · Prisma ORM
- JWT auth, Passport (Google/GitHub OAuth)
- Stripe (billing + webhooks)
- OpenAI-compatible AI integration (works with OpenAI or free providers like Groq)

**Frontend**
- Next.js 15 · React · TypeScript
- Tailwind CSS
- TanStack Query
- Recharts

## Project Structure
