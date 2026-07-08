# SalesPilot AI CRM — Frontend

Next.js 15 + React 19 + TypeScript + Tailwind + shadcn/ui.

## Getting started (Docker)

```bash
cp .env.example .env
docker compose up --build
```

App runs at http://localhost:3000. Make sure the backend is also running
(see `salespilot-backend`) at http://localhost:4000 so `NEXT_PUBLIC_API_URL`
resolves correctly.

## Getting started (local, no Docker)

```bash
npm install
cp .env.example .env
npm run dev
```

## Project structure

```
src/
  app/            # App Router pages & layouts
    layout.tsx
    page.tsx
    globals.css
  lib/
    utils.ts      # cn() helper for Tailwind class merging (shadcn/ui convention)
```

## Roadmap (build order)

1. ✅ Project scaffold + Tailwind/shadcn theme + Docker
2. shadcn/ui component setup (button, input, card, dialog, table, etc.)
3. Auth pages (login, register, forgot/reset password, OAuth buttons)
4. App shell (sidebar nav, topbar, org switcher)
5. Dashboard (widgets + Recharts: revenue, lead sources, funnel, conversion)
6. Customers module (list, profile, timeline)
7. Leads + Sales Pipeline (Kanban, drag & drop, realtime via WebSockets)
8. Tasks + Calendar
9. AI Assistant UI (email writer, proposal generator, sales coach, chat)
10. Reports, Team management, Billing, Admin panel
11. Dark mode, i18n, responsive polish
