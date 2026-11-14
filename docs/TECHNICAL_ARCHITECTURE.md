# Photography Gallery Platform - Technical Architecture

Nov 14, 2026 · @Hien

## 1. Overview

A single Next.js codebase serves both the React frontend and the backend (API routes running on Node.js) — one deployable, one language, simpler ops for a small team.

**Guiding principles**

- **OneDrive is the system of record** for photos. The app never duplicates the client's photo files — it stores only metadata, folder-permission mappings, favorites and comments.
- **Server-side authorization on every request.** Folder access is checked per request, never assumed from a cached client-side state.
- **Sync, don't block.** OneDrive calls (slow, rate-limited) happen in a background worker and a cache layer, not on the user's critical path.

## 2. System Architecture

The browser only ever talks to the Next.js app. All OneDrive and database access happens server-side; the background sync worker keeps the Edited tab fresh without the user waiting on a Graph API call.

```
Browser (Client) ──> Next.js App (Frontend + API routes) ──> Notification Service (Email / SMS)
                            │        │        │
                            │        │        └──> Microsoft Graph API ──> OneDrive (photo storage, source of truth)
                            │        └──> Redis Cache (sessions, Graph cache) ──> PostgreSQL (users, folders, comments)
                            └──────────────────────────────────────────────────┘
Background Sync Worker ──> Microsoft Graph API
Background Sync Worker ──> PostgreSQL
```

- Browser → Next.js App: all page and API requests.
- Next.js App → PostgreSQL, Redis, Microsoft Graph API, Notification Service: every server-side dependency.
- Background Sync Worker → Microsoft Graph API & PostgreSQL: polls/subscribes to OneDrive changes and writes fresh metadata, independent of user requests.
- Microsoft Graph API → OneDrive: the only path to the actual photo files.

## 3. Frontend

- **Framework**: React via Next.js (App Router), TypeScript.
- **Rendering**: Server Components for the initial gallery load (fetch happens server-side, so OneDrive tokens never reach the browser); Client Components for interactive bits (heart/favorite toggle, before/after slider, comment box).
- **Styling**: Tailwind CSS + a small component library (buttons, tabs, modal) for consistency across All/Workbook/Edited.
- **State management**: Server state via React Query (or Next.js's built-in fetch caching) for gallery/image data; local component state for UI-only interactions (slider position, modal open/close). No global client store needed at this scale.
- **Key pages/routes**: `/login`, `/register`, `/gallery` (tabs: All, Workbook, Edited), `/admin` (photographer dashboard).
- **Image handling**: responsive `<Image>` components sized per the vertical/horizontal type; thumbnails for the grid, full-resolution lazy-loaded on open.

## 4. Backend

- **Runtime**: Node.js, exposed as Next.js API routes (Route Handlers) — no separate backend service to deploy for v1.
- **Core endpoints**: `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/gallery/:folderId?tab=all|workbook|edited`, `POST /api/favorites/:imageId`, `POST /api/comments`, `GET /api/admin/clients`.
- **Microsoft Graph client**: a thin server-side wrapper (app-only OAuth, client-credentials flow) so the app's own service principal reads OneDrive — clients never need a Microsoft account.
- **Background Sync Worker**: a separate Node.js process (or a scheduled serverless function) that polls — or subscribes to Graph API change notifications (webhooks) for — each mapped folder's `edited` subfolder, writes new/changed file metadata to Postgres, and triggers client notifications.
- **Why a separate worker from the API routes**: OneDrive sync can be slow and must retry on failure; keeping it out of the request path keeps page loads fast and avoids serverless function timeouts.

## 5. Database

**PostgreSQL** (relational, via Prisma or Drizzle ORM). OneDrive stays the source of truth for the photos themselves; Postgres holds everything about who-can-see-what and how they reacted.

| Table | Key columns | Purpose |
| --- | --- | --- |
| `users` | id, username, password_hash, role (client \| admin) | Auth + role |
| `folder_mappings` | id, user_id, onedrive_folder_id, folder_path | Which OneDrive folder(s) a user can see |
| `images` | id, onedrive_item_id, folder_mapping_id, orientation (vertical \| horizontal), source (all \| edited), original_image_id (nullable, links an edit to its original) | Cached metadata per photo, synced from OneDrive |
| `favorites` | id, user_id, image_id, created_at | Workbook selections |
| `comments` | id, image_id, user_id, body, created_at | Feedback on an (edited) image |
| `packages` | id, user_id, workbook_limit | Optional selection cap per client |
| `notifications_log` | id, user_id, type, sent_at | Audit trail for sent notifications |

Postgres is never the image store — only `onedrive_item_id` / `onedrive_folder_id` references, kept fresh by the Background Sync Worker.

## 6. OneDrive Integration

- **Auth to Graph API**: app-only (client-credentials) OAuth against the photographer's Microsoft 365/OneDrive tenant — registered once as an Azure AD app with `Files.Read.All` scope. Clients authenticate only against our own app, never Microsoft.
- **Folder convention**: one top-level folder per shoot (e.g. `couple/`), with an `edited/` subfolder for delivered edits (`couple/edited/`).
- **Matching originals to edits**: edited files keep the same filename as their original (simplest, no extra metadata step); the sync worker matches on filename within the shoot folder. (Flagged as an open question below — metadata tagging is a more robust alternative if photographers rename files during editing.)
- **Sync mechanism**: Microsoft Graph **webhooks** (change notifications) on each mapped folder, with a periodic polling fallback (e.g. every 15 min) in case a webhook is missed — Graph webhooks expire and must be renewed.
- **Serving images**: the app never exposes a direct OneDrive URL to the browser. API routes fetch the image server-side (or generate a short-lived, signed download URL) so folder permissions are enforced on every view.

## 7. Authentication & Authorization

- **Password storage**: bcrypt/argon2 hashed, never plaintext or reversibly encrypted.
- **Sessions**: JWT or encrypted session cookie (httpOnly, secure, sameSite) issued on login; session validated on every API request via Next.js middleware.
- **Roles**: `client` (sees only their mapped folders) and `admin`/photographer (manages users, folder mappings, views all).
- **Authorization check**: every `/api/gallery/*`, `/api/favorites/*` and `/api/comments/*` call re-verifies the requesting user's `folder_mappings` against the folder/image being requested — never trusts a folder ID passed from the client alone.
- **Rate limiting**: login and register endpoints rate-limited per IP to reduce brute-force risk.

## 8. Infrastructure & Deployment

- **Hosting**: Next.js app on Vercel (or any Node-compatible host); the Background Sync Worker runs as a separate process/service (e.g. a small container, or a scheduled serverless function if webhook-driven).
- **Database**: managed PostgreSQL (e.g. Supabase, Neon, RDS).
- **Cache**: managed Redis (e.g. Upstash) for sessions and Graph API response caching.
- **Secrets**: Azure AD app credentials, DB connection string, session signing key stored as environment variables / a secrets manager — never committed to the repo.
- **Environments**: `local` → `staging` → `production`, each with its own Azure AD app registration and OneDrive test tenant where possible, so test uploads never touch real client folders.
- **CI/CD**: on push — lint, type-check, run tests, deploy preview (staging); merge to main deploys to production.
- **Monitoring**: error tracking (e.g. Sentry) for API routes and the sync worker; alert on repeated Graph API sync failures.

## 9. Open Technical Questions

- [ ] Filename matching vs. metadata tagging for linking an edited photo back to its original — which is more reliable given the photographer's actual editing workflow?
- [ ] Does the photographer's Microsoft 365 plan support Graph API webhooks/app registration, or will polling-only be required?
- [ ] Expected concurrent client count — does a single Vercel + managed Postgres/Redis setup suffice, or should we plan for more from day one?
- [ ] Should download (zip export) generate on-demand or be pre-built by the sync worker when a batch lands?
