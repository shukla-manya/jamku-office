# Jamku-like office system — architecture & specification

**Jamku-like software** is a workflow automation and task management system for offices: it connects **clients**, standardized **services** (checklists), **assignments**, **deadlines**, **recurring compliance**, **documents**, and **reporting**.

This document is the canonical product/architecture narrative. The **reference implementation** lives in `server/` and `client/` in this repository.

---

## 1. Core tech stack

| Layer | Choice |
|--------|--------|
| UI | React (Vite) |
| API | Node.js + Express |
| Data | MongoDB (Mongoose) |
| Scheduled work | node-cron |
| Typical extras | JWT, bcrypt, Multer (+ local disk in v1; S3/Cloudinary in production), Nodemailer (optional SMTP), Axios + React Context, express-rate-limit on auth |

---

## 2. High-level architecture

1. **React** talks only to **Express** (REST, `/api`).
2. **Express** reads/writes **MongoDB**, validates input, enforces **JWT + RBAC**.
3. **node-cron** runs in the **same Node process** as the API (use an always-on host in production, or a dedicated worker with the same codepath).
4. **Files:** v1 stores files on disk under `UPLOAD_DIR`; the database holds **metadata + path**. Production should use **object storage** (S3/Cloudinary) and signed URLs or proxied downloads with auth checks.

---

## 3. Modules (feature list)

### 3.1 Authentication & identity

- Login: **mobile + password**; JWT on protected routes.
- **Forgot password:** OTP (hashed, expiry); reset with new password.
- **Roles:** `admin`, `employee`; **permissions:** fine-grained strings on the user document.
- **Rate limits:** login and OTP-related routes (configurable; `SKIP_RATE_LIMIT` for tests).

### 3.2 Dashboard

- Pending / in progress / **blocked**, **completed (rolling 7 days)**, overdue, due today, due in 7 days, unread notifications.
- Upcoming tasks list (open statuses with future deadlines).

### 3.3 Team management

- Admin: list users, create users, toggle `isActive` (soft disable).
- User fields: name, mobile, hashed password, role, permissions[], `isActive`.

### 3.4 Services & workflows

- Admin CRUD **services** with **checklist templates** (step name, mandatory, order).
- Flags: **recurringMonthly**, **recurringYearly** → drive cron job rules.
- **Tasks** copy checklist from the selected service on create.

### 3.5 Client management

- CRUD (with RBAC): tags, linked `services[]`, notes.
- **Search** by name or phone (`?search=`).
- **Client detail** page: profile + tasks for that client.

### 3.6 Documents

- Multipart upload; metadata on **Document**; optional `clientId` / `taskId`.
- Download via authenticated API (JWT); list filtered by RBAC.

### 3.7 Task management

- Create with client, optional service template, assignee, deadline, **priority** (`low` / `normal` / `high`).
- Status: `pending`, `in_progress`, **`blocked`** (with optional **blockedReason**), `completed`, `cancelled`.
- Checklist updates; assignee (or admin) can update; **reassign admin-only**.
- On transition to **completed**, notify **creator** (`task_completed`) if completer ≠ creator.

### 3.8 Compliance & recurring tasks

- **Monthly:** cron 1st 00:05 — services with `recurringMonthly`; **idempotent** `recurrenceKey` `…-M-YYYY-MM`.
- **Yearly:** Jan 1 00:15 — `recurringYearly`; key `…-Y-YYYY`.
- **Timezone:** cron uses **server clock** (document for exams: align with business TZ or UTC).

### 3.9 Notifications

- In-app **Notification** documents.
- Triggers implemented: **task_assigned**, **recurring_task**, **deadline_reminder**, **task_overdue** (deduped **once per user+task+type per UTC day** for daily cron), **task_completed**.

### 3.10 Reports & analytics

- Admin summary: counts by status (including blocked), overdue, due today, **open tasks by client** (aggregation).

### 3.11 Support

- Authenticated **contact form** → `SupportMessage` collection.

---

## 4. Database design

**Collections:** Users, Clients, Services, Tasks, Documents, Notifications, Otps, SupportMessages.

**Relationships**

- One **client** → many **tasks**.
- One **service** → template for many **tasks** (`serviceId`).
- One **user** → many assigned **tasks** (`assignedTo`).
- **Documents** → optional `clientId` / `taskId`.
- **Notifications** → `userId`.

---

## 5. Security (non-negotiable)

- HTTPS in production; **trust proxy** enabled for correct client IP behind proxies.
- bcrypt passwords; JWT secret in env; RBAC on sensitive routes.
- Server-side validation (express-validator).
- Rate limits on **login** and **OTP** flows.
- Least privilege on file download; v1 uses auth-checked download endpoint.

---

## 6. API map (Express)

| Prefix | Purpose |
|--------|---------|
| `/api/auth` | login, forgot-password, verify-otp, reset-password, me |
| `/api/users` | team (admin); me patch |
| `/api/clients` | CRUD + list filters `tag`, `search` |
| `/api/services` | templates (admin) |
| `/api/tasks` | CRUD-style: list, get, create, patch, delete (admin) |
| `/api/documents` | upload, list, download, delete (admin) |
| `/api/notifications` | list, mark read |
| `/api/dashboard` | stats |
| `/api/reports` | admin summary |
| `/api/support` | contact |

---

## 7. Frontend screens

Login, forgot password, dashboard, clients (**list + detail**), tasks (**list + detail**), notifications, services & team & reports (admin), support.

**UX:** employee sees **my tasks** in lists; admin sees **firm-wide** task list.

---

## 8. Build order (recommended)

Data model + RBAC → auth → users → services → clients → tasks → dashboard/reports → documents → notifications → cron → hardening → deploy.

---

## 9. Testing scenarios (demo)

1. Invalid login / OTP rejected.  
2. Employee blocked from admin-only routes.  
3. Assignee updates task; non-assignee non-admin cannot.  
4. Task from **service** has correct checklist.  
5. Recurring job does **not** duplicate same `recurrenceKey`.  
6. Daily cron: due-soon / overdue notifications (deduped per day).  
7. Document upload/download respects assignment.  
8. Reports show expected counts.

---

## 10. Deployment (exam paragraph)

Host the **React** build on **Vercel** or **Netlify** with `VITE_API_URL` pointing at the API. Run **Express** on **Render**, **AWS**, or a **VPS** with **Node 18+**, **always-on** so **cron** runs, and **HTTPS**. Use **MongoDB Atlas** with backups. Store **JWT_SECRET**, **MONGODB_URI**, SMTP, and storage credentials in **environment variables**. Configure **CORS** to the frontend origin. Document **cron timezone** vs business expectations.

---

## 11. Optional later

Socket.io, WhatsApp, multi-tenant, AI FAQ — out of v1 scope unless required for differentiation.

---

## 12. Exam flow (short recitation)

Users authenticate with **mobile + password** and **JWT**. Admins define **service templates** and **team permissions**. The firm maintains **clients** and **tasks** (manual or **recurring** from cron with **idempotent keys**). Employees update **status**, **blocked** state, **priority**, and **checklists** against **deadlines**. **Notifications** cover assignment, recurring creation, due-soon, overdue (deduped), and completion. **Documents** attach to clients/tasks with **access control**. **Reports** aggregate MongoDB data for oversight.
