# Photography Gallery Platform - Delivery Plan

Each feature (F) is a self-contained part that can be built, reviewed and merged on its own. User stories (US) belong to exactly one feature. Build in order; each feature lists what it depends on.

Scope follows [PRD.md](PRD.md) and [TECHNICAL_ARCHITECTURE.md](TECHNICAL_ARCHITECTURE.md): Google Drive read live (no sync job), filename matching for edits, on-demand zips, ~10 concurrent clients.

| Feature | Name | Depends on |
| --- | --- | --- |
| F0001 | Project foundation | - |
| F0002 | Authentication | F0001 |
| F0003 | Google Drive integration | F0001 |
| F0004 | Client accounts & folder permissions | F0002, F0003 |
| F0005 | Gallery - All tab | F0004 |
| F0006 | Favorites & Workbook | F0005 |
| F0007 | Edited tab & before/after | F0006 |
| F0008 | Comments | F0007 |
| F0009 | Downloads | F0006, F0007 |
| F0010 | Admin dashboard | F0006, F0008 |
| F0011 | Notifications | F0007, F0008 |
| F0012 | Workbook limits | F0006 |
| F0013 | Hardening & launch | all |
| F0014 | Enhancements | F0009 |

F0010 to F0013 are on hold for now; F0014 is built first.

---

## F0001: Project foundation

Done when: an empty app deploys to staging with a working database and CI.

- US12345: As a developer, I want a Next.js (App Router, TypeScript, Tailwind) project scaffolded so that all features share one codebase.
- US12346: As a developer, I want PostgreSQL connected through an ORM with migrations so that schema changes are versioned.
- US12347: As a developer, I want Redis connected for sessions and caching so that later features can rely on it.
- US12348: As a developer, I want environment variables and secrets handled outside the repo so that credentials are never committed.
- US12349: As a developer, I want CI (lint, type-check, tests) on every push so that broken code is caught early.
- US12350: As a developer, I want preview/staging deploys so that each part can be reviewed live.

## F0002: Authentication

Done when: a client account (created by the photographer) can log in, replace its temporary password, log out and reset a password; protected routes reject anonymous visitors.

- US12351: As a client, I want to log in with the email and temporary password the photographer gave me and be made to choose my own password so that I can access my gallery securely.
- US12352: As a client, I want my password stored hashed with a minimum length/complexity rule so that my account is secure.
- US12353: As a user, I want to log in and log out so that I control my session.
- US12354: As a user, I want my session to expire after inactivity so that a shared device stays safe.
- US12355: As a user, I want to reset a forgotten password by email so that I'm not locked out.
- US12356: As the system, I want login and change-password rate-limited per IP so that brute force is harder.
- US12357: As the system, I want middleware to block unauthenticated access to `/gallery` and `/admin` so that private pages stay private.

## F0003: Google Drive integration

Done when: the server can list a folder and stream an image from Drive, with nothing exposed to the browser.

- US12358: As a developer, I want a Google Cloud service account wired into a server-side Drive client so that the app can read the photographer's Drive.
- US12359: As the system, I want to list the images in a Drive folder (name, id, width, height) so that galleries can render.
- US12360: As the system, I want to derive vertical/horizontal orientation from each file's dimensions so that no manual tagging is needed.
- US12361: As the system, I want to serve thumbnails and full-resolution images through our own API so that Drive URLs and tokens never reach the browser.
- US12362: As the system, I want folder listings cached in Redis for a few minutes so that Drive rate limits are respected.
- US12363: As the system, I want Drive calls to retry with backoff and fall back to the last cached listing so that brief Drive outages don't break the app.

## F0004: Client accounts & folder permissions

Done when: the photographer can onboard a client and that client sees only their mapped folder(s), enforced on every request.

- US12364: As the photographer, I want to create a client account with a generated temporary password and email it to the client so that I can onboard a client.
- US12365: As the photographer, I want to map a client to one or more Drive folders so that they see only their shoot.
- US12366: As the photographer, I want to revoke a mapping so that access can end after delivery (to change a folder, remove it and add the new one).
- US12367: As the system, I want every gallery and image request to re-check the user's mapping server-side so that no client can reach another client's photos.
- US12368: As a client, I want image URLs to be unguessable and time-limited so that links can't be shared or enumerated.

## F0005: Gallery - All tab

Done when: a client logs in and browses their folder in a fast, consistent grid.

- US12369: As a client, I want to see only my mapped folder(s) after login so that I find my shoot quickly.
- US12370: As a client, I want the All tab to show every image in the folder so that I can browse the full shoot.
- US12371: As a client, I want vertical and horizontal images rendered at fixed sizes so that the grid doesn't jump around.
- US12372: As a client, I want thumbnails with lazy loading so that a 200-photo folder loads in under 3 seconds.
- US12373: As a client, I want to open an image at full resolution so that I can look at details.
- US12374: As a client on a phone, I want the grid to be responsive so that I can browse on mobile.

## F0006: Favorites & Workbook

Done when: a client can heart photos and see them in Workbook, persisted across sessions.

- US12375: As a client, I want a heart icon on each image in All so that I can mark favorites.
- US12376: As a client, I want to un-heart an image so that I can change my mind.
- US12377: As a client, I want a Workbook tab showing only my favorites so that I can review my selection.
- US12378: As a client, I want my favorites saved across sessions and devices so that I never lose them.

## F0007: Edited tab & before/after

Done when: edits uploaded to the `edited` subfolder appear matched to their originals, with a comparison view.

- US12379: As the photographer, I want edits I upload to the `edited` subfolder (same filename as the original) to appear for the client so that delivery needs no extra step.
- US12380: As a client, I want an Edited tab listing my edited photos so that I can review the results.
- US12381: As the system, I want edited files matched to originals by filename, and unmatched files flagged, so that mismatches are visible.
- US12382: As a client, I want a before/after slider (or side-by-side) of original vs. edited so that I can see what changed.

## F0008: Comments

Done when: clients and the photographer can discuss an edited image in a thread.

- US12383: As a client, I want to comment on an edited image so that I can request changes.
- US12384: As the photographer, I want to see and reply to comments on an image so that I can respond.
- US12385: As a client, I want to see the photographer's replies in the same thread so that the discussion stays in one place.
- US12386: As the system, I want each thread tied to a specific image version (Drive file id) so that feedback stays attached to the right edit.

## F0009: Downloads

Done when: clients can download single photos and zips generated on demand.

- US12387: As a client, I want to download an individual photo so that I can keep it.
- US12388: As a client, I want to download a zip of my Workbook so that I get all my picks at once.
- US12389: As a client, I want to download a zip of my Edited photos so that I get the finished set.
- US12390: As the system, I want zips streamed on demand, with permission checks, so that nothing is pre-built or stored.

## F0010: Admin dashboard

Done when: the photographer sees all clients' status at a glance and can drill in.

- US12391: As the photographer, I want a list of clients with registration status and folder mapping so that I can manage them.
- US12392: As the photographer, I want each client's Workbook selection count so that I know how much editing is expected.
- US12393: As the photographer, I want a pending-edit count (Workbook items not yet in Edited) so that I know what's left to deliver.
- US12394: As the photographer, I want an unread-comment count per client so that I can prioritize replies.
- US12395: As the photographer, I want to open a client's galleries and comment threads directly so that I can see what they see.

## F0011: Notifications

Done when: the right people get emails for the right events, and can opt out.

- US12396: As the photographer, I want an email when a client adds a Workbook selection so that I'm aware of progress.
- US12397: As the photographer, I want an email when a client leaves a comment so that I can reply promptly.
- US12398: As the photographer, I want a "notify client: edits ready" button so that clients are told when a batch is delivered (manual, since there is no sync job).
- US12399: As a user, I want to turn each notification type on or off so that I only get what I want.
- US12400: As the system, I want sent notifications logged so that there is an audit trail.

## F0012: Workbook limits

Done when: the photographer can cap selections per client and clients see their remaining count.

- US12402: As the photographer, I want to set a Workbook cap per client so that package tiers are enforced.
- US12403: As a client, I want to see how many selections I have left so that I can plan.
- US12404: As a client, I want to be blocked (with a clear message) at the cap so that I understand why I can't add more.
- US12405: As the photographer, I want to raise a client's cap manually so that I can handle paid add-ons.

## F0013: Hardening & launch

Done when: the app is safe, observable and ready for real clients.

- US12406: As the photographer, I want error tracking on API routes and Drive failures so that I'm alerted to problems.
- US12407: As the photographer, I want a security pass (auth, authorization, cross-client leakage tests) so that no client can see another's photos.
- US12408: As a client, I want the full flow verified on mobile and desktop browsers so that it works on my phone.
- US12409: As the photographer, I want a production environment with separate Google Cloud credentials and a test Drive folder for staging so that tests never touch real client photos.
- US12410: As the photographer, I want a short runbook (onboard a client, deliver edits, rotate credentials) so that I can operate the app myself.

## F0014: Enhancements

Done when: the gallery pages are more useful and attractive, and a client can learn how to use them without help.

- US12411: As a client, I want the top of a gallery page to show something useful instead of a single-photo banner so that it is worth the space.
- US12412: As a client, I want attractive tabs, back link and "Download all as zip" button so that the page feels polished and the actions are easy to find.
- US12413: As a client, I want a tab with fewer than 3 photos to start on the left instead of the middle so that the grid looks the same in every tab.
- US12414: As a client, I want a short guide to the gallery so that I know how to pick favorites, comment and download.
- US12415: As a client, I want to mark my picks complete, after a confirmation, so that my photographer knows the selection is final. Hearts are then locked until the photographer reopens them.
- US12416: As a client, I want the gallery page to show where my shoot stands, what is in it and a few of its photos so that I know what to do next.
- US12417: As a user, I want the app in Vietnamese and English, with Vietnamese by default and a switch in the header, so that I can read it in my own language.
