# Architecture

Ajaia Docs is one Node process. In development, Vite serves the UI and proxies `/api`. In production, Express serves the built files and the API on `PORT`.

## Stack

| Piece | Choice | Why |
| --- | --- | --- |
| UI | React 18, Vite, TipTap 2 | TipTap is MIT-licensed and needs no API key. The toolbar is the assignment’s set: bold, italic, underline, H1–H3 and normal text, lists, undo/redo, word and character counts. |
| API | Express 4 | Small, well known, and easy to test with Supertest. |
| Database | `node:sqlite` (`DatabaseSync`) | Ships with Node 22, so the Docker image does not compile a native addon. `DATA_DIR` or `DB_PATH` picks the file. |
| Import | `marked`, `mammoth`, `sanitize-html` | Markdown and Word become HTML, then the same allowlist used on save strips scripts, event handlers, and non-http(s)/mailto links. |
| Export | Turndown in the browser | Markdown and HTML download immediately from the editor. |
| Tests | Vitest + Supertest | The permission matrix is easy to get wrong in the UI and still be “hidden.” The tests call the API. |

`better-sqlite3` was the usual pick and was rejected: it needs node-gyp in the image. Realtime CRDT libraries and TipTap’s paid collaboration backend were rejected so sharing, import, and save could stay small and tested.

## Data model

SQLite tables, created on startup if they are missing:

- **users** — id, email, name, initials, color, sort order. Three demo rows.
- **sessions** — random token, stored as a SHA-256 hash, with an expiry. The cookie is httpOnly and `SameSite=Lax`.
- **documents** — title, `content_html`, `content_json`, owner, timestamps. HTML is what the editor reloads. JSON is the TipTap document from the last save. Imports store HTML and clear JSON; the next save writes both.
- **shares** — document, user, role `editor` or `viewer`. Deleting a document cascades to its shares. The owner is not a share row.

The seed runs only when `users` is empty. Restarting does not duplicate documents. Delete the database file to restore the sample set.

## Access control

The demo login has no password. That is intentional and documented. It is not “trust the client.” After login, the cookie is the session, and handlers do not trust a role sent from the browser.

| Action | Owner | Editor | Viewer | No grant / no session |
| --- | --- | --- | --- | --- |
| Read | yes | yes | yes | 403 |
| Edit content or import | yes | yes | 403 | 403 |
| Rename, delete, share | yes | 403 | 403 | 403 |

A missing session is **403** with `code: UNAUTHENTICATED` so it matches the assignment’s status code and the UI can return to the login screen. A signed-in user without access is **403** with `code: FORBIDDEN`. A missing document is **404**. A viewer’s editor is not editable, and the write routes still reject the request if that is bypassed.

Share changes are owner-only, including reading the share list. You cannot share with the owner, with an unknown email, or twice. Changing a role is a separate request from adding one.

## Save and upload

The editor debounces writes by 800ms and also saves on the Save button, Ctrl/Cmd+S, and when the title field blurs. The header shows unsaved, saving, saved, or failed. A failed save stays on screen with Retry. Leaving the page flushes a dirty document.

Uploads are multipart, capped at 5 MB before conversion. The extension must be `.txt`, `.md`, or `.docx`. Conversion happens on the server. The result has to contain readable text. Create and import are the same converter; import additionally requires editor or owner on that document.

## What was prioritized

- The permission checks, because a polished viewer lock that the API ignores would fail the assignment.
- A library that shows **Owned by me** and **Shared with me** before anyone creates a document.
- Save status you can see, and import errors that say what was wrong.
- One `npm start` process and a Dockerfile that does not need a compiler.

## What was left out

- Two people editing the same paragraph at once, and live cursors.
- Comments, suggestions, and version history.
- Passwords, magic links, or an OAuth provider. The grants table would stay; the login screen would change.
- Images, tables, and full-document search beyond the sidebar filter.
- A dark theme.

## Next few hours

1. **Conflict detection.** Send `updatedAt` with each save and return 409 when it does not match, with a reload choice. Two editors can overwrite each other today.
2. **History.** Store a snapshot on each save (or every few minutes) and let the owner restore one. The table is a child of `documents`.
3. **Presence without a CRDT.** A heartbeat of “Maya has this open” is useful and much smaller than shared cursors.
4. **A browser smoke test** for login → type → see “All changes saved” → share as viewer → switch account → confirm the editor is locked. The API tests already lock the rules; this would lock the screen.
