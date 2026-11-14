# Photography Gallery Platform PRD

Nov 14, 2026 · @Hien

## 1. Product Vision and Goals

Give photographers a single, permission-aware place to deliver galleries to clients and collect feedback on edits, replacing manual OneDrive link-sharing and email/text-based photo selection.

**Goals**

- Let clients browse a shoot's photos online without needing OneDrive access or technical setup.
- Let clients select favorites (Workbook) without back-and-forth messaging.
- Let photographers deliver edited versions and collect structured feedback (comments, before/after comparison) in one place.
- Enforce per-client (or per-couple/per-shoot) privacy so clients only ever see their own galleries.

## 2. Target Users

| Role | Who | Needs |
| --- | --- | --- |
| Client / Subject | The couple, family or individual photographed; registers and logs in to view only their own shoot's folder(s) | Simple login, fast browsing, easy favoriting, clear before/after comparison |
| Photographer / Admin | Owns the OneDrive account and edits photos locally | Manage client accounts and folder permissions, upload edits, read client feedback |

## 3. Success Metrics

| Metric | Target |
| --- | --- |
| Client activation rate (registered clients who log in and view a gallery) | > 90% within 1 week of invite |
| Time from invite to first Workbook selection | < 3 days median |
| % of shoots delivered without an out-of-band email/text exchange | > 80% |
| Edited-photo feedback turnaround (client comment → photographer response) | < 48 hours |
| Gallery load time for a 200-photo folder | < 3 seconds |
| Cross-client data leakage incidents (wrong folder visible to wrong user) | 0 |

## 4. User Journeys

**Journey A — Client views and selects favorites**

1. Client receives an invite, registers with username/password, logs in.
2. Lands on homepage, sees only the folder(s) they have permission for (e.g. "Couple").
3. Browses the **All** tab; vertical and horizontal images render at their fixed sizes.
4. Clicks the heart icon on favorites; they appear in the **Workbook** tab.
5. Logs out.

**Journey B — Photographer delivers edits and client reviews them**

1. Photographer reviews the client's Workbook selections.
2. Edits the selected photos locally, then uploads them to the shoot's `edited` OneDrive subfolder.
3. Client opens the **Edited** tab and sees the new images pulled from that subfolder.
4. Client toggles/drags a before/after comparison of original vs. edited.
5. Client leaves a comment on the edit (e.g. "love this, can we brighten slightly?").
6. Photographer sees the comment, makes a further pass if needed, re-uploads.

**Journey C — Photographer onboards a new client/shoot**

1. Photographer creates a client account (or sends a registration invite).
2. Photographer maps the client to a specific OneDrive folder (grants folder-level permission).
3. Photographer uploads/organizes the shoot's photos in that OneDrive folder.
4. Client is notified and begins Journey A.

## 5. Functional Requirements

**5.1 Authentication**

- Register with username + password (password hashed/salted, min length + complexity rule).
- Login / logout; session expires after inactivity.
- Password reset flow (email-based) — recommended even though not in the original stories.

**5.2 Permissions & Folder Mapping**

- Each user is mapped to one or more OneDrive folders (e.g. "Couple"); a user sees only images in their mapped folder(s).
- Admin (photographer) can create/edit/revoke a user's folder mapping.
- Folder access check runs on every gallery/image request, not just at login.

**5.3 Homepage Gallery**

- Images are fetched from the user's mapped OneDrive folder via the Microsoft Graph API.
- Each image is tagged vertical or horizontal; the UI renders each at its type's fixed width/height (no layout shift, consistent grid).
- Three tabs: **All**, **Workbook**, **Edited**.

**5.4 All Tab**

- Displays every image in the mapped folder.
- Each image shows a heart/favorite icon.

**5.5 Workbook Tab**

- Clicking the heart icon in All adds/removes that image from Workbook.
- Workbook displays only the user's favorited images; favorite state persists across sessions.

**5.6 Edited Tab**

- Photographer edits Workbook-selected images locally, then uploads them to a designated OneDrive subfolder (e.g. `couple/edited`).
- The app polls/syncs that subfolder and lists matched edited images (matched to their original via filename or metadata convention).
- Side-by-side or slider before/after comparison of original vs. edited image.
- Client can leave comments on an edited image; photographer can see and reply to comments.
- Comment thread is tied to the specific image version.

**5.7 Sync**

- A scheduled or on-demand sync pulls new/changed files from OneDrive into the app's view (webhook via Graph API or periodic polling).

**5.8 Download**

- Clients can download individual photos, or a zip of their full Workbook or Edited selections.

**5.9 Workbook Limits / Package Tiers**

- Each client's account can have an optional Workbook selection cap (e.g. 20 included); admin configures the cap per client/package.
- Client sees remaining selections and is prompted (or blocked) when the cap is reached; admin can raise the cap manually (e.g. paid add-on).

**5.10 Admin Dashboard**

- Photographer-only view listing all clients with: registration status, folder mapping, Workbook selection count, pending-edit count (Workbook items not yet in Edited), unread comment count.
- Drill-in to a client to see their galleries and comment threads directly.

**5.11 Notifications**

- Email (and optionally SMS) to the client when a new Edited batch is uploaded.
- Email to the photographer when a client adds a Workbook selection or leaves a comment.
- Notification preferences configurable per user (on/off per event type).

## 6. Non-Functional Requirements

- **Security**: passwords hashed (e.g. bcrypt/argon2); OneDrive access via OAuth app credentials, never shared user passwords; strict folder-to-user authorization enforced server-side on every request.
- **Privacy**: no client can enumerate or guess another client's folder/images; image URLs are not predictable/guessable (signed, time-limited links).
- **Performance**: gallery of 200+ images loads in < 3s using thumbnails/lazy loading; full-resolution image loads on demand.
- **Scalability**: supports many client folders without re-architecture; OneDrive API rate limits handled with caching/backoff.
- **Reliability**: sync job retries on OneDrive API failure; no data loss of favorites/comments.
- **Availability**: target 99.5% uptime for the web app (OneDrive's own availability is a dependency/risk).
- **Usability**: works on mobile and desktop browsers (clients often view on phones); vertical/horizontal image grid is responsive.
- **Maintainability**: OneDrive folder-to-client mapping configurable without code changes.
- **Compliance**: image storage stays within the photographer's existing OneDrive account (no separate copy of client photos), minimizing data-residency/consent concerns.
