# Pace v2 — Test release

Pace is a local-first React 18 + Vite reading planner. This update is not yet deployed. The original production key `pace_books_v1` and local `YYYY-MM-DD` format are retained. The original light palette and typography remain the defaults.

## Test safely
1. Export your current production books from Stats before changing anything.
2. Create a new branch (for example `pace-v2-preview`) in your existing GitHub repository. Copy the contents of this folder into that branch (not the parent folder itself), commit, and open Vercel's preview deployment URL. Do not merge to the production branch yet.
3. Append `?preview=1` to that preview URL to seed three sample books; this mode stores books in `pace_demo_books_v1` and uses separate preference keys. Without the query the app runs normally, but a different Vercel origin has independent localStorage.
4. Test on iPhone/Safari and as a home-screen app. Import a copy of your backup only into the separate preview deployment when ready to test real-data migration.
5. Merge the approved branch after confirming Vercel's production build and the tests below.

## Changes
- Shelf daily totals and grouped planned, done, upcoming, overdue, paused, finished and archived books.
- Tracker moves logging above progress; remembers input mode; adds rest days, future estimated reading pages, pause, reschedule and archive controls.
- New-book manual entry, editable Open Library metadata, live estimate and draft preserved when adjusting the plan. Debounced search aborts old requests and distinguishes network errors.
- Stats now includes a weekly chart, monthly logged total, historical best streak, finished books, theme controls, and data controls even with an empty shelf.
- Backup import validation and explicit replace confirmation; visible save failure warning. An old starting-page discrepancy is repaired on load by inferring the starting page from current progress minus logged pages, only if that inferred value is valid. This preserves visible progress and history. Invalid or inconsistent imported logs are rejected rather than guessed at.
- Historical goal snapshots preserve past targets on rescheduling/pausing; legacy history is reconstructed from available data and cannot recover past plans that were already discarded. Completion date is derived from chronological entries when edited, added or deleted. Undo restores an entry onto current history rather than overwriting later changes.
- Midnight refresh retained. End-page logging uses today; explicit backdated page logs remain selected at rollover.
- Calendar reminder export (.ics), optional dark theme, PNG iOS icon, manifest, reduced motion and accessibility improvements. Calendar events are not automatically updated when plans change. This is not a push notification service; install behavior depends on browser. No service worker/offline cache added.

## Verification
- JSX transpiled successfully with TypeScript; a self-contained React 18.2 preview was rendered in Chromium at a mobile viewport, using an in-memory storage substitute because browser navigation was restricted. Browser interactions passed for book logging, delete/undo, plan adjustment, Stats, dark mode and backup export/import round trip, with no page errors. Google Fonts were not available in the test environment, so screenshots use fallback fonts.
- Logic tests passed for fixed daily target, rest day, preservation of past schedules, completion/reopening, backdated logs, sample data and storage key.
- `npm install` could not connect to the npm registry (DNS EAI_AGAIN). Full Vite production build, Open Library network calls, real localStorage persistence on iOS, and live midnight/home-screen behavior are not yet verified.
- Cloud sync is not implemented. It needs an owned backend such as Supabase, authentication, row-level security, migration and sync conflict handling. Do not share private service credentials.

## Before merging
- Confirm existing production backup is saved; confirm Vercel preview builds.
- Open all five screens on iPhone and desktop; verify no horizontal overflow, font loading, and safe-area navigation.
- Test scheduled and rest days, future edits and custom-day selection, pause/resume, archive and restore.
- Log pages and end-page entries, backdate, delete and undo including after logging another entry.
- Finish a book, delete final log entry, and finish again; check completion date and history.
- Import/export backup from empty and populated shelves; cancel replacement; reject malformed backup.
- Test midnight rollover and resume from background; check logging date and today’s goal.
- Test calendar .ics import, install icon and dark mode on actual devices.

## Book lookup update

Book search now uses Open Library, with Google Books as a fallback. Vercel serves `/api/books` on the same origin to reduce browser cross-origin failures. Optional `GOOGLE_BOOKS_API_KEY` is a server-only environment variable if Google Books requires a key/quota. The standalone and embedded previews attempt public APIs directly, then show explicitly labeled sample catalog results when possible. Preview samples are not used in production. No storage or date format changes. Actual external API access still requires a connected browser/Vercel test.

## iPhone layout patch

Keeps content inside iOS safe areas, uses the dynamic viewport height with a fallback, leaves page scrolling enabled, avoids input-focus auto-zoom, and resets scroll when navigating. Replaces index.html and src/App.jsx only; storage, book search and reading logic are unchanged.
