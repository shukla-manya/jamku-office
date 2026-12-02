# Jamku-like Office Management System

MERN stack: React (Vite) + Express + MongoDB + node-cron.

**Architecture (full narrative):** [ARCHITECTURE.md](./ARCHITECTURE.md)  
**Planning / exam checklist:** [PRODUCT_SPEC.md](./PRODUCT_SPEC.md)

## Quick start

### Prerequisites

- Node.js 18+
- MongoDB (local or [Atlas](https://www.mongodb.com/cloud/atlas))

### Backend

```bash
cd server
cp .env.example .env
npm install
npm run dev
```

API runs at `http://localhost:5000`.

### Frontend

```bash
cd client
cp .env.example .env
npm install
npm run dev
```

App runs at `http://localhost:5173`.

### Seed admin (first run)

With the server running:

```bash
cd server && npm run seed
```

Default admin: mobile `9999999999`, password `Admin@123`.

## Features

- JWT auth, mobile login, OTP-based forgot password (dev OTP logged to console)
- RBAC: `admin` / `employee` + permission strings
- Clients, services (checklist templates), tasks, documents (local disk upload)
- Notifications (in-app), dashboard stats, reports aggregation
- node-cron: daily **due-soon** + **overdue** alerts (deduped per task per UTC day), **monthly** recurring tasks (1st), **yearly** (Jan 1)

## Production notes

- Use real SMS/email for OTP; set `SMTP_*` for Nodemailer
- Point `UPLOAD_DIR` to persistent storage; prefer S3/Cloudinary for scale
- Run API on an always-on host for cron jobs
