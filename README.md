# School Management System

Enterprise-grade School Management System built with Turborepo, NestJS, Next.js, and MongoDB.

## Architecture

```
/
├── apps/
│   ├── api/          → NestJS backend (port 3001)
│   └── web/          → Next.js 14 frontend (port 3000)
├── packages/
│   └── shared/       → Shared TypeScript types, enums, Zod schemas
├── docker-compose.yml
└── .env.example
```

## Quick Start (Docker)

```bash
# 1. Copy env file
cp .env.example .env

# 2. Start everything
docker compose up --build

# Access:
# Frontend:  http://localhost:3000
# API:       http://localhost:3001/api/v1
# Swagger:   http://localhost:3001/api/docs
# MongoDB:   localhost:27017
```

## Local Development

```bash
# Install dependencies
npm install --prefix packages/shared
npm install --prefix apps/api
npm install --prefix apps/web

# Build shared package first
npm run build --prefix packages/shared

# Start API (terminal 1)
npm run dev --prefix apps/api

# Start Web (terminal 2)
npm run dev --prefix apps/web
```

## API Modules

| Module | Endpoints |
|--------|-----------|
| Auth | POST /auth/login, /auth/register, /auth/refresh, /auth/logout |
| Schools | CRUD /schools |
| Branches | CRUD /branches |
| Students | CRUD /students + transfer + history |
| Parents | CRUD /parents + link/unlink students |
| Teachers | CRUD /teachers + schedule |
| Staff | CRUD /staff |
| Classes | CRUD /classes + assign subjects |
| Subjects | CRUD /subjects |
| Attendance | POST /attendance/bulk, PUT /correct, GET /report |
| Exams | CRUD /exams + results + report-card + analytics |
| Fees | /fees/structures, /fees/payments, /fees/report |
| Timetable | CRUD /timetables + validate + teacher schedule |
| Communication | /communication/announcements + notifications |
| Transport | /transport/buses + routes + assign |
| Inventory | CRUD /inventory + transfer + report |
| Dashboard | GET /dashboard/summary + /analytics |

## Roles

| Role | Access |
|------|--------|
| school_admin | Full access to all modules |
| branch_admin | Branch-scoped access |
| teacher | Attendance, exams, timetable (read) |
| accountant | Fees and financial reports |
| parent | Own children's data |
| staff | Limited read access |

## Environment Variables

See `.env.example` for all required variables.
