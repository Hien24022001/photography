# Photography Gallery Platform PRD

Nov 14, 2026 · @Hien

## 1. Product Vision and Goals

Give photographers a single, permission-aware place to deliver galleries to clients and collect feedback on edits, replacing manual Google Drive link-sharing and email/text-based photo selection.

**Goals**

- Let clients browse a shoot's photos online without needing Google Drive access or technical setup.
- Let clients select favorites (Workbook) without back-and-forth messaging.
- Let photographers deliver edited versions and collect structured feedback (comments, before/after comparison) in one place.
- Enforce per-client (or per-couple/per-shoot) privacy so clients only ever see their own galleries.

## 2. Target Users

| Role | Who | Needs |
| --- | --- | --- |
| Client / Subject | The couple, family or individual photographed; logs in to view only their own shoot's folder(s) | Simple login, fast browsing, easy favoriting, clear before/after comparison |
| Photographer / Admin | Owns the Google Drive account and edits photos locally | Manage client accounts and folder permissions, upload edits, read client feedback |

## 3. Success Metrics

| Metric | Target |
| --- | --- |
| Client activation rate (clients who log in and view a gallery) | > 90% within 1 week of account creation |
| Time from account creation to first Workbook selection | < 3 days median |
| % of shoots delivered without an out-of-band email/text exchange | > 80% |
| Edited-photo feedback turnaround (client comment → photographer response) | < 48 hours |
| Gallery load time for a 200-photo folder | < 3 seconds |
| Cross-client data leakage incidents (wrong folder visible to wrong user) | 0 |

## 4. User Journeys

**Journey A — Client views and selects favorites**

1. Client receives their login email (temporary password), logs in and is made to choose their own password.
2. Lands on homepage, sees only the folder(s) they have permission for (e.g. "Couple").
3. Browses the **All** tab; vertical and horizontal images render at their fixed sizes.
4. Clicks the heart icon on favorites; they appear in the **Workbook** tab.
5. Logs out.

**Journey B — Photographer delivers edits and client reviews them**

1. Photographer reviews the client's Workbook selections.
2. Edits the selected photos locally, then uploads them to the shoot's `edited` Google Drive subfolder.
3. Client opens the **Edited** tab and sees the new images pulled from that subfolder.
4. Client toggles/drags a before/after comparison of original vs. edited.
5. Client leaves a comment on the edit (e.g. "love this, can we brighten slightly?").
6. Photographer sees the comment, makes a further pass if needed, re-uploads.

**Journey C — Photographer onboards a new client/shoot**

1. Photographer creates a client account with a generated temporary password and emails it to the client.
2. Photographer maps the client to a specific Google Drive folder (grants folder-level permission).
3. Photographer uploads/organizes the shoot's photos in that Google Drive folder.
4. Client is notified and begins Journey A.

## 5. Functional Requirements

**5.1 Authentication**

- No self-registration: the photographer creates client accounts with a generated temporary password. On first login the client must replace it (password hashed/salted, min length + complexity rule).
- Login / logout; session expires after inactivity.
- Password reset flow (email-based) — recommended even though not in the original stories.

**5.2 Permissions & Folder Mapping**

- Each user is mapped to one or more Google Drive folders (e.g. "Couple"); a user sees only images in their mapped folder(s).
- Admin (photographer) can create/edit/revoke a user's folder mapping.
- Folder access check runs on every gallery/image request, not just at login.

**5.3 Homepage Gallery**

- Images are fetched from the user's mapped Google Drive folder via the Google Drive API.
- Each image is tagged vertical or horizontal; the UI renders each at its type's fixed width/height (no layout shift, consistent grid).
- Three tabs: **All**, **Workbook**, **Edited**.

**5.4 All Tab**

- Displays every image in the mapped folder.
- Each image shows a heart/favorite icon.

**5.5 Workbook Tab**

- Clicking the heart icon in All adds/removes that image from Workbook.
- Workbook displays only the user's favorited images; favorite state persists across sessions.

**5.6 Edited Tab**

- Photographer edits Workbook-selected images locally, then uploads them to a designated Google Drive subfolder (e.g. `couple/edited`), keeping the same filename as the original.
- The app reads that subfolder live, on each request, and lists matched edited images (matched to their original by filename) — no background sync job; what's in Drive is what the client sees immediately.
- Side-by-side or slider before/after comparison of original vs. edited image.
- Client can leave comments on an edited image; photographer can see and reply to comments.
- Comment thread is tied to the specific image version.

**5.7 Download**

- Clients can download individual photos, or a zip of their full Workbook or Edited selections, generated on-demand per request.

**5.8 Workbook Limits / Package Tiers**

- Each client's account can have an optional Workbook selection cap (e.g. 20 included); admin configures the cap per client/package.
- Client sees remaining selections and is prompted (or blocked) when the cap is reached; admin can raise the cap manually (e.g. paid add-on).

**5.9 Admin Dashboard**

- Photographer-only view listing all clients with: registration status, folder mapping, Workbook selection count, pending-edit count (Workbook items not yet in Edited), unread comment count.
- Drill-in to a client to see their galleries and comment threads directly.

**5.10 Notifications**

- Email to the client when the photographer marks a new Edited batch as ready (manually triggered — there is no background job watching Drive for new uploads).
- Email to the photographer when a client adds a Workbook selection or leaves a comment.
- Notification preferences configurable per user (on/off per event type).

## 6. Non-Functional Requirements

- **Security**: passwords hashed (e.g. bcrypt/argon2); Google Drive access via a service account/OAuth app credentials, never shared user passwords; strict folder-to-user authorization enforced server-side on every request.
- **Privacy**: no client can enumerate or guess another client's folder/images; image URLs are not predictable/guessable (signed, time-limited links).
- **Performance**: gallery of 200+ images loads in < 3s using thumbnails/lazy loading; full-resolution image loads on demand.
- **Scalability**: supports many client folders without re-architecture; Google Drive API rate limits (per-user, per-project quota) handled with caching/backoff.
- **Reliability**: Drive API calls retry with backoff within the request, and fail gracefully (e.g. serve the last cached listing) if Drive is unreachable; no data loss of favorites/comments.
- **Availability**: target 99.5% uptime for the web app (Google Drive's own availability is a dependency/risk).
- **Usability**: works on mobile and desktop browsers (clients often view on phones); vertical/horizontal image grid is responsive.
- **Maintainability**: Google Drive folder-to-client mapping configurable without code changes.
- **Compliance**: image storage stays within the photographer's existing Google Drive account (no separate copy of client photos), minimizing data-residency/consent concerns.
