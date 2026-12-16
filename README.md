# Ajaia Docs

A single-server document editor for the Ajaia full-stack assignment. Create and edit rich text, import `.txt`, `.md`, and `.docx` files, and share documents as an editor or a viewer. Access is checked on the server.

## Quick start

Requires Node.js 22 or newer.

```bash
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) and choose **Sydney Ani**. `npm run dev` starts the API on port 3001 and the Vite app on port 5173. The browser only talks to 5173; Vite proxies `/api`.

```bash
npm test
npm run build
npm start
```

`npm start` serves the API and the built client on [http://localhost:3000](http://localhost:3000) (`PORT` overrides that).

## Demo accounts

There are no passwords. Pick an account on the login screen, or use **Switch account** in the sidebar. The session is an httpOnly cookie. After that, every document route checks the owner and the share list.

| Name | Email | What they can already see |
| --- | --- | --- |
| Sydney Ani | `sydney@ajaia-docs.demo` | Owns **Product brief** and **Candidate loop**. Edits Maya’s critique. Views Alex’s sharing notes. |
| Maya Chen | `maya@ajaia-docs.demo` | Owns **Editor canvas critique** and the private **Launch note**. Edits the brief. Views the candidate loop. |
| Alex Rivera | `alex@ajaia-docs.demo` | Owns **Sharing and roles**. Views the brief. |

Delete `data/ajaia.db` (or the file at `DB_PATH`) and restart to restore the seed. An existing database is not reseeded.

## Supported files

Uploads accept **`.txt`**, **`.md`**, and **`.docx`** only, up to **5 MB**.

- Plain text becomes paragraphs. A blank line starts a new paragraph. A single line break stays in the paragraph.
- Markdown is rendered with `marked` (headings, emphasis, lists, links) and then sanitized.
- Word documents are converted with `mammoth`, including bold and underline, and then sanitized.
- Empty files, files with no readable text, unsupported types (including `.pdf` and old `.doc`), and files over 5 MB are rejected with a specific message. The same limits are shown in the upload dialog.
- **Create a new document** uses the file name as the title. **Import into the open document** replaces the body and keeps the title. Viewers cannot import.

Sample files are in `samples/`: `plain-notes.txt`, `meeting-notes.md`, and `project-update.docx`.

The editor can also **export** the current document as Markdown or HTML from the toolbar. Export does not require a server round trip.

## Environment

| Variable | Default | Purpose |
| --- | --- | --- |
| `PORT` | `3000` | HTTP port for `npm start` |
| `DATA_DIR` | `./data` | Directory for the SQLite file (`ajaia.db`) |
| `DB_PATH` | unset | Full path to the SQLite file. Overrides `DATA_DIR` |
| `COOKIE_SECURE` | unset | Set to `1` to mark the session cookie Secure |
| `NODE_ENV` | `production` when using `npm start` | Serves the built client |

## Tests

```bash
npm test
```

Vitest and Supertest cover document create/read/update/delete and rich-text persistence, `.txt` / `.md` / `.docx` import plus rejected files, and sharing (owner, editor, viewer, and a signed-in user with no grant). A request with no session receives **403** with code `UNAUTHENTICATED`. A signed-in user who is not allowed receives **403** with code `FORBIDDEN`.

## Deploy

`Dockerfile` runs `npm ci`, `npm run build`, and listens on port 3000. Mount a volume at `/data` (the image sets `DATA_DIR=/data`).

`render.yaml` is a one-click Render Blueprint on the **free** instance type. The free type has no persistent disk, so SQLite is written to `/tmp/data`: documents and shares persist across refreshes and normal use, but the database resets to the demo seed if the instance restarts or spins down after inactivity. For durable storage, switch to a plan with a disk and set `DATA_DIR` to the disk mount. The health check is `GET /api/health`.

No API keys or paid services are required.

## Links

| What | Link |
| --- | --- |
| Live app | [LIVE_URL_PENDING] (deploy from `render.yaml` on Render's free plan) |
| Source repo | https://github.com/sydneyani/ajaia-docs |
| Walkthrough video | https://drive.google.com/file/d/1gKVSe_Njx_TQrpp6cxc4qFbwHbpn1uUz/view |
| Submission folder | https://drive.google.com/drive/folders/1adTAN55jYWFxM5VF2X2Q1rsQyd_0KqPD |

## Project layout

- `server/` — Express API, SQLite, sanitizer, file conversion
- `src/` — React UI and TipTap editor
- `tests/` — API tests
- `samples/` — files to try in the upload dialog
- `screenshots/` — browser pass of the main flows

More detail is in `ARCHITECTURE.md`. The submission checklist is `SUBMISSION.md`.
