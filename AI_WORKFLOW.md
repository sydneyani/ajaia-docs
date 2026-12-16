# AI workflow

This project was built in Cursor, using the Grok Build cloud agent. The assignment was the spec. The agent created the repository, wrote the app, ran the tests, and checked the built UI in a browser.

## Where the model sped the work up

The useful part was not a single autocomplete. It was holding the whole path at once: schema, role checks, TipTap toolbar, upload conversion, seed documents, and the tests that call those routes. That would otherwise be a lot of context switching between a migration, a React page, and a Supertest file.

A few places that paid off:

- The permission matrix was written as tests first in the same pass as the handlers, so “viewer can read, viewer cannot PATCH” was an executable check instead of a note.
- The seed documents were written as real pages (a product brief, a critique, a private launch note) so the first screen is a library, not an empty state.
- File conversion stayed on the server, with one sanitizer for saves and uploads, instead of growing a second parser in the browser.

## What was changed or rejected

**Rejected: `better-sqlite3`.** It is the usual Node SQLite library and it needs a native build. The Docker image would have needed compilers. Node 22’s built-in `node:sqlite` is enough for this app, and the image stays `node:22-bookworm-slim` with `npm ci` and `npm run build`.

**Rejected: live multiplayer and TipTap’s collaboration service.** Yjs or a paid collab key would have been a second product. The assignment’s risk is wrong permissions and broken import, not missing cursors. Those are listed as follow-up work in `ARCHITECTURE.md`, not half-implemented.

**Rejected: “auth” that is only a user id in `localStorage`.** The login screen is one click and has no password, because that is what the review needs. The session is still a random cookie stored as a hash, and document routes do not accept a role from the client.

**Changed: Word underline.** Mammoth drops underline unless you map it. Its own test suite says so (`underline is ignored by default`, and `u => em` as the example). The converter uses `u => u` so an underlined run survives as an `<u>` the editor can edit. The upload test checks that the sample `.docx` still contains the underlined sentence.

**Changed: dependencies after install.** `npm install` warned that Multer 1.x is deprecated, and `npm audit` reported a high-severity open redirect in React Router 6. Runtime dependencies were moved to Multer 2.5 and React Router 7.18. The upload and navigation code was rechecked; the API tests still pass. Vitest’s own advisory is in a dev dependency and is not in the production image after `npm prune`. Forcing Vitest 5 mid-build was not worth the churn.

**Changed: HTML is not trusted because TipTap produced it.** Saves and imports go through `sanitize-html`. A test writes a `<script>` and a `javascript:` link and asserts neither comes back. Markdown import uses the same path, so a `.md` file is not a bypass.

**Kept, on purpose: last-write-wins.** Adding optimistic concurrency in the first version would have made the save indicator harder to explain. It is the first item in the “next few hours” list instead of a silent `updatedAt` check that the UI did not handle.

**Changed after the browser pass: library previews.** Stripping tags for the card preview glued the heading to the next sentence (`Ajaia DocsAjaia Docs is…`). Block endings and line breaks now become spaces before the tags are removed, and a test checks the seeded brief and the sharing note. The share dialog also hid nothing when every demo account already had access, so the email form sat under a message that said there was nobody left to add. The form is shown only when someone can still be invited.

## How it was checked

- `npm test` — Vitest + Supertest: document CRUD and rich-text JSON/HTML round trip, `.txt` / `.md` / `.docx` import, rejected type / empty / blank / oversized / broken Word files, and owner vs editor vs viewer vs a user with no grant.
- `npm run typecheck` — client, server, and tests.
- `npm run build && npm start` — the same server a host would run, then the flows in a browser: Sydney’s library, editing until the status reads saved, sharing, upload, and Maya’s view-only document.

The browser pass is what caught anything the API tests cannot see: whether “Owned by me” and “Shared with me” are actually obvious, whether a viewer’s toolbar is locked, and whether the save status is readable without hunting.

## Walkthrough narration

I was traveling during the assignment window, so the walkthrough video's voiceover was generated with ElevenLabs text-to-speech (a stock voice), and the video was assembled with ffmpeg from the recorded browser pass, the screenshots, and summary slides. The narration says this at the start and the end of the video.
