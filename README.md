# TaskFlow

A portfolio-friendly **Team Task Management SaaS** — mini Jira/Trello with Kanban boards, realtime collaboration, and team workspaces.

**Single Node.js server** — Next.js frontend, Express API, and Socket.IO all run on one process (port 3000).

## Tech Stack

- Next.js 15 + React 19 + Tailwind CSS 4
- Express (API routes)
- PostgreSQL + Prisma
- Socket.IO (realtime)
- JWT auth

## Project Structure

```
server.ts          # Single entry — Next.js + API + Socket.IO
src/
  app/             # Next.js pages
  components/      # React components
  lib/             # Auth, Prisma, types, API client
  server/          # Express routes & middleware
prisma/            # Database schema & seed
```

## Quick Start

```bash
docker compose up -d          # PostgreSQL
npm install
cp .env.example .env
npm run db:generate
npm run db:push
npm run db:seed
npm run dev                   # http://localhost:3000
```

### Demo accounts

| Email | Password |
|-------|----------|
| alice@taskflow.dev | password123 |
| bob@taskflow.dev | password123 |

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start unified server (dev) |
| `npm run build` | Build Next.js |
| `npm run start` | Start unified server (production) |
| `npm run db:seed` | Seed demo data |

## License

MIT
