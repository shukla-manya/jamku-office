# Jamku Office — v1 product spec (planning + build alignment)

## 1. One-sentence story

We are building a **workflow and task system for an office**: clients, recurring compliance work, assignments, documents, reminders, and a dashboard that surfaces what is stuck.

## 2. v1 scope

| Must have (v1) | Later (nice to have) |
|-----------------|----------------------|
| Auth (mobile + password, JWT), forgot password via OTP | WhatsApp automation |
| Users, roles (`admin` / `employee`), permission strings | Live chat, Socket.io |
| Clients (tags, linked services) | AI assistant |
| Services with checklist templates | Multi-branch / multi-tenant |
| Tasks (assign, status, deadline, checklist from template) | Advanced SLA engines |
| In-app notifications + cron-driven alerts | SMS / WhatsApp providers |
| Dashboard + simple admin reports | Full ticketing product |
| Documents (upload, link to client/task, RBAC on download) | Virus scan, signed URL policies |
| Support contact form | FAQ CMS |

## 3. Data and relationships

**Who owns what**

- **Admin:** firm configuration (services, team, reports), all clients/tasks, archive/delete policies, document delete.
- **Employee:** only tasks **assigned to them** (read/update checklist and status), uploads on those tasks, client list if they have `view_clients`; create clients only with `manage_clients`.

**Connections**

- **Client → Task:** many tasks per client (`clientId` on Task).
- **User → Task:** assignee (`assignedTo`) and creator (`createdBy`); employee workload is filtered by assignee.
- **Service → Task:** optional `serviceId`; on create, **checklist is copied** from `Service.checklist` into `Task.checklist` with `done: false`.
- **Recurrence:** `Service.recurringMonthly` / `Service.recurringYearly` drive cron. **Task** stores `source: recurring`, `recurrenceKey` unique per client+service+period to prevent duplicates.

**Collections (mental ER)**

Users, Clients, Services, Tasks, Documents, Notifications, Otps, SupportMessages.

## 4. RBAC rules (plain language)

Full narrative: **[ARCHITECTURE.md](./ARCHITECTURE.md)**.

1. Every API checks **JWT**; invalid or missing token → no access.
2. **Admin** bypasses permission strings for management features (team, services, reports, task delete, client archive).
3. **Employee** may **list and update only tasks where they are the assignee** (except admin views all tasks).
4. **Employee** with `edit_tasks` may **create tasks**; non-admins assign new tasks to **themselves**; **admin** may assign to any user.
5. **Employee** may **change status and checklist** only on tasks assigned to them; **admin** may do so for any task.
6. **Reassign** (`assignedTo` change) is **admin only**.
7. **Client list** requires `view_clients` **or** admin.
8. **Create/update clients** requires `manage_clients` **or** admin.
9. **Client phone** appears wherever `view_clients` is granted; do not expose to anonymous callers.
10. **Documents:** upload allowed on tasks the user can access; **download** allowed if admin, uploader, or assignee of linked task; **list** filtered the same way.
11. **Document delete** is **admin only**.
12. **Services** CRUD is **admin only**.
13. **Team / users** list and create are **admin only**.
14. **Reports summary** (`/reports/summary`) is **admin only**.
15. **Support contact** requires a logged-in user (stores ticket with `userId`).
16. **Login** and **OTP** endpoints are **rate-limited** (`express-rate-limit`; disable in tests with `SKIP_RATE_LIMIT=true`).

## 5. Screens and happy path

**Screens:** Login, Forgot password, Dashboard, Tasks (+ detail), Clients (**list + detail**), Services (admin), Team (admin), Reports (admin), Support, **Notifications**.

**Happy path:** Admin defines **Service** (checklist + optional monthly/yearly flags) → **Client** subscribed to that service → **Task** created from template and **assigned** → Employee completes **checklist** and marks **completed** → **Dashboard** counts and **Reports** reflect completion; **cron** can spawn the next period’s recurring task and send **notifications**.

## 6. API groups and actions

| Group | Actions |
|-------|---------|
| `/api/auth` | login, forgot-password (OTP), verify-otp (optional), reset-password, me |
| `/api/users` | me (get/patch), list/create/patch (admin), toggle `isActive` |
| `/api/clients` | list (`tag`, `search`), get by id, create, patch, archive (admin) |
| `/api/services` | list, create, patch, delete (admin) |
| `/api/tasks` | list (filters), get by id, create, patch (status, checklist, reassign admin), delete (admin) |
| `/api/documents` | upload (multipart), list (filters), download (auth blob), delete (admin) |
| `/api/notifications` | list mine, mark one read, mark all read |
| `/api/dashboard` | stats (role-aware task counts + unread) |
| `/api/reports` | summary aggregates (admin) |
| `/api/support` | contact (authenticated) |

## 7. Automation and notifications

| Trigger | When | Default assignee | Notification |
|---------|------|------------------|----------------|
| Recurring **monthly** task | Cron `5 0 1 * *` (1st 00:05) | First active admin (fallback: any active user) | `recurring_task` to assignee |
| Recurring **yearly** task | Cron `15 0 1 1 *` (Jan 1 00:15) | Same as monthly | `recurring_task` |
| **Due soon** (≤ 2 days, not overdue) | Cron `0 8 * * *` | — | `deadline_reminder` to assignee (max **once per task per UTC day**) |
| **Overdue** (deadline passed; open = pending, in_progress, **blocked**) | Same daily job | — | `task_overdue` to assignee (max **once per task per UTC day**) |
| **Task assigned / reassigned** | On API create/patch | — | `task_assigned` |
| **Task completed** | Status → `completed` | — | `task_completed` to **creator** when completer ≠ creator |

## 8. Documents and access

- **Storage:** local `UPLOAD_DIR` in v1 (swap to **S3/Cloudinary** in production).
- **Links:** optional `clientId`, optional `taskId`; at least one recommended for traceability.
- **RBAC:** matches §4 rules; downloads must go through authenticated API (blob + JWT in app).

## 9. Demo / exam test scenarios

1. **Login** as admin and as employee; wrong password rejected.
2. **Role restriction:** employee cannot open Reports API or Team UI (redirect).
3. **Create client** (admin or `manage_clients`) with tags and subscribed services.
4. **Create task** from **service template**; verify checklist steps match service.
5. **Employee** completes checklist items and sets status **completed**; dashboard pending count drops.
6. **Recurring:** set service `recurringMonthly` / `recurringYearly`, subscribe client; trigger seed or wait for cron / manual `node` invoke in dev.
7. **Reminders / overdue:** task with near deadline and past deadline receives **at most one** notification per type per day when cron runs.
8. **Reports:** admin sees aggregate counts and open tasks by client.

## 10. Deployment (one paragraph)

Deploy the **React** build to **Vercel** or **Netlify** with `VITE_API_URL` pointing to the API origin. Run the **Express** API on **Render**, **AWS**, or a **VPS** with **Node 18+**, a single always-on instance so **node-cron** runs reliably, and **HTTPS** termination. Use **MongoDB Atlas** for the database, enable backups, and store **JWT_SECRET**, **MONGODB_URI**, SMTP credentials, and cloud storage keys in the host’s **environment variables**—never commit secrets. Configure **CORS** to the frontend origin and use the same **timezone awareness** you document for cron (server UTC vs business timezone).

---

**Single “do today” action:** complete §3 + §4 + §5 on paper for your own firm rules, then implement only deltas against this repo.
