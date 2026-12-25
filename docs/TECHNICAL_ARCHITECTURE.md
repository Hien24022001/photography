# Photography Gallery Platform - Technical Architecture

Nov 14, 2026 · @Hien

## 1. Overview

A single Next.js codebase serves both the React frontend and the backend (API routes running on Node.js) — one deployable, one language, simpler ops for a small team.

**Guiding principles**

- **Google Drive is the system of record** for photos. The app never duplicates the client's photo files, and never persists a synced copy of folder/file listings — it stores only folder-permission mappings, favorites and comments.
- **Server-side authorization on every request.** Folder access is checked per request, never assumed from a cached client-side state.
- **Live reads, lightly cached.** For MVP simplicity there is no background sync worker — every gallery view fetches the current folder listing from the Drive API on request, with a short-TTL Redis cache to avoid hammering Drive's rate limits on repeat views.

## 2. System Architecture

The browser only ever talks to the Next.js app. All Google Drive and database access happens server-side; API routes fetch folder contents from Drive live, on each gallery request.

```
Browser (Client) ──> Next.js App (Frontend + API routes) ──> Notification Service (Email)
                            │        │        │
                            │        │        └──> Google Drive API ──> Google Drive (photo storage, source of truth)
                            │        └──> Redis Cache (sessions, short-TTL Drive listing cache) ──> PostgreSQL (users, folders, favorites, comments)
                            └──────────────────────────────────────────────────┘
```

- Browser → Next.js App: all page and API requests.
- Next.js App → PostgreSQL, Redis, Google Drive API, Notification Service: every server-side dependency, called directly within the request.
- Google Drive API → Google Drive: the only path to the actual photo files.

## 3. Frontend

- **Framework**: React via Next.js (App Router), TypeScript.
- **Rendering**: Server Components for the initial gallery load (fetch happens server-side, so Google Drive tokens never reach the browser); Client Components for interactive bits (heart/favorite toggle, before/after slider, comment box).
- **Styling**: Tailwind CSS + a small component library (buttons, tabs, modal) for consistency across All/Workbook/Edited.
- **State management**: Server state via React Query (or Next.js's built-in fetch caching) for gallery/image data; local component state for UI-only interactions (slider position, modal open/close). No global client store needed at this scale.
- **Key pages/routes**: `/login`, `/change-password`, `/gallery` (tabs: All, Workbook, Edited), `/admin` (photographer dashboard).
- **Image handling**: responsive `<Image>` components sized per the vertical/horizontal type; thumbnails for the grid, full-resolution lazy-loaded on open.

## 4. Backend

- **Runtime**: Node.js, exposed as Next.js API routes (Route Handlers) — no separate backend service to deploy for v1.
- **Core endpoints**: `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/gallery/:folderId?tab=all|workbook|edited`, `POST /api/favorites/:imageId`, `POST /api/comments`, `GET /api/admin/clients`.
- **Google Drive client**: a thin server-side wrapper around the Drive API, authenticated via a Google Cloud service account (with domain-wide delegation if the Drive lives in a Workspace account) so the app's own service identity reads Google Drive — clients never need a Google account.
- **No background worker**: `GET /api/gallery/:folderId?tab=all|workbook|edited` lists the mapped folder (and its `edited` subfolder, for the Edited tab) directly via the Drive API on each request, matching edited files to originals by filename. A short-TTL Redis cache (e.g. 2–5 min) sits in front of the Drive `files.list` call so repeat views in that window don't re-hit the API.
- **New-edit notification**: since there's no background job watching for new uploads, the photographer triggers the "edits are ready" client notification manually (e.g. a button in the admin dashboard) after uploading to the `edited` subfolder, rather than it firing automatically off a detected file change.

## 5. Database

**PostgreSQL** (relational, via Prisma or Drizzle ORM). Google Drive stays the source of truth for the photos themselves, including their listing — Postgres holds no cached copy of it, only who-can-see-what and how they reacted.

| Table | Key columns | Purpose |
| --- | --- | --- |
| `users` | id, email, password_hash, must_change_password, role (client \| admin) | Auth + role |
| `folder_mappings` | id, user_id, drive_folder_id, folder_path | Which Google Drive folder(s) a user can see |
| `favorites` | id, user_id, drive_file_id, created_at | Workbook selections, keyed directly to the Drive file |
| `comments` | id, drive_file_id, user_id, body, created_at | Feedback on an (edited) image |
| `packages` | id, user_id, workbook_limit | Optional selection cap per client |
| `notifications_log` | id, user_id, type, sent_at | Audit trail for sent notifications |

There is no `images` table: orientation, filename and which tab (all/edited) a photo belongs to are read live from the Drive API response on each request, not cached in Postgres. Favorites and comments reference a photo by its `drive_file_id` directly.

## 6. Google Drive Integration

- **Auth to Drive API**: a Google Cloud service account, with domain-wide delegation if the photographer's Drive is a Google Workspace account, scoped to `drive.readonly`. Clients authenticate only against our own app, never Google.
- **Folder convention**: one top-level folder per shoot (e.g. `couple/`), with an `edited/` subfolder for delivered edits (`couple/edited/`).
- **Matching originals to edits**: the photographer keeps the same filename as the original when saving to the `edited` subfolder; matching on filename happens live, at request time, within the shoot folder.
- **No sync job**: for MVP simplicity there's no background worker or webhook/polling pipeline keeping a database copy fresh. Every gallery/admin request calls `files.list` on the relevant Drive folder directly (behind the short-TTL Redis cache described in §4), so what the client sees is always what's currently in Drive.
- **Orientation**: read live from each file's `imageMediaMetadata.width`/`height` (returned by Drive's `files.list`/`files.get`) rather than tagged and stored ahead of time.
- **Serving images**: the app never exposes a direct Google Drive URL to the browser. API routes fetch the image server-side (via `files.get` with `alt=media`, or a short-lived signed download URL) so folder permissions are enforced on every view.

## 7. Authentication & Authorization

- **Password storage**: bcrypt/argon2 hashed, never plaintext or reversibly encrypted.
- **Sessions**: JWT or encrypted session cookie (httpOnly, secure, sameSite) issued on login; session validated on every API request via Next.js middleware.
- **Roles**: `client` (sees only their mapped folders) and `admin`/photographer (manages users, folder mappings, views all).
- **Authorization check**: every `/api/gallery/*`, `/api/favorites/*` and `/api/comments/*` call re-verifies the requesting user's `folder_mappings` against the folder/image being requested — never trusts a folder ID passed from the client alone.
- **Rate limiting**: login and change-password endpoints rate-limited per IP to reduce brute-force risk.

## 8. Infrastructure & Deployment

- **Hosting**: Next.js app on Vercel (or any Node-compatible host) — no separate worker process to deploy, since there's no background sync job. At ~10 concurrent clients, a single Vercel instance + managed Postgres/Redis is sufficient — no need to plan for horizontal scale from day one.
- **Database**: managed PostgreSQL (e.g. Supabase, Neon, RDS).
- **Cache**: managed Redis (e.g. Upstash) for sessions and Drive API response caching.
- **Secrets**: Google service account credentials (JSON key), DB connection string, session signing key stored as environment variables / a secrets manager — never committed to the repo.
- **Environments**: `local` → `staging` → `production`, each with its own Google Cloud project/service account and Drive test folder where possible, so test uploads never touch real client folders.
- **CI/CD**: on push — lint, type-check, run tests, deploy preview (staging); merge to main deploys to production.
- **Monitoring**: error tracking (e.g. Sentry) for API routes; alert on repeated Drive API failures (rate-limit errors, auth failures).

## 9. Resolved Technical Questions

- **Original/edit matching**: filename matching — the photographer renames edited files to match their original's filename when uploading to the `edited` subfolder. No metadata tagging needed.
- **Sync mechanism**: no sync job for MVP — Drive is queried live on each request, behind a short-TTL cache. No push notifications, no background worker, no cached `images` table.
- **Expected scale**: ~10 concurrent clients — a single Vercel app + managed Postgres/Redis is sufficient; no need to design for horizontal scale from day one.
- **Download/zip export**: generated on-demand per request (fetch selected files from Drive, stream as a zip) — simpler, and acceptable at this scale since zips are infrequent and small (one client's Workbook/Edited selection, not the whole gallery).
- **New-edit client notification**: triggered manually by the photographer (no background job to detect new uploads automatically).
