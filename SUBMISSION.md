# Submission checklist

Ajaia Docs — full-stack document editor for the Ajaia assignment.

## Included

- [x] Create, rename (inline title and rename dialog), rich-text edit, autosave, Save button, save status, reopen
- [x] Bold, italic, underline, normal text, H1, H2, H3, bulleted list, numbered list, undo, redo, word count, character count
- [x] Upload `.txt`, `.md`, `.docx` up to 5 MB, as a new document or into the open document
- [x] Markdown and Word converted to editable HTML and sanitized
- [x] Clear errors for the wrong type, an empty file, a blank file, and a file over 5 MB
- [x] Demo accounts and a one-click switcher
- [x] Owner, editor, and viewer enforced on the API and in the editor
- [x] Owned vs shared in the sidebar and on the document
- [x] SQLite, seeded on first launch, `DATA_DIR` / `DB_PATH`
- [x] Export to Markdown and HTML
- [x] `npm run dev`, `npm run build && npm start`
- [x] `Dockerfile` and `render.yaml`
- [x] Vitest + Supertest for documents, uploads, and sharing
- [x] `README.md`, `ARCHITECTURE.md`, `AI_WORKFLOW.md`, this file, `walkthrough_video_url.txt`

## Demo accounts

| Name | Email |
| --- | --- |
| Sydney Ani | `sydney@ajaia-docs.demo` |
| Maya Chen | `maya@ajaia-docs.demo` |
| Alex Rivera | `alex@ajaia-docs.demo` |

No passwords. Use the login screen or **Switch account**.

## Local setup

```bash
npm install
npm run dev
```

UI: http://localhost:5173

```bash
npm test
npm run build
npm start
```

Production: http://localhost:3000

Supported uploads: `.txt`, `.md`, `.docx`, maximum 5 MB. Samples are in `samples/`.

## Live URL

Not deployed from the build environment. Put the public URL here after deploying with `render.yaml` or the `Dockerfile`.

```text
LIVE_URL=
```

## Walkthrough video

Sydney’s 3–5 minute video URL goes in `walkthrough_video_url.txt`.

```text
VIDEO_URL=
```

## Suggested click-through

1. Sign in as Sydney. The sidebar already splits owned and shared documents.
2. Open **Product brief**. Apply a heading, bold, italic, underline, and a list. Wait for **All changes saved**, then use **Save**.
3. Upload `samples/meeting-notes.md` as a new document.
4. Share a document with `maya@ajaia-docs.demo` as **Viewer**.
5. Switch to Maya Chen. The document is under **Shared with me**. The editor is locked, and the header says view only.
6. Export Markdown or HTML from the toolbar.
