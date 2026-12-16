import type { DatabaseSync } from 'node:sqlite';

export const USERS = {
  sydney: {
    id: 'user-sydney',
    email: 'sydney@ajaia-docs.demo',
    name: 'Sydney Ani',
    initials: 'SA',
    color: '#1c5fd4',
    sortOrder: 1,
  },
  maya: {
    id: 'user-maya',
    email: 'maya@ajaia-docs.demo',
    name: 'Maya Chen',
    initials: 'MC',
    color: '#0f766e',
    sortOrder: 2,
  },
  alex: {
    id: 'user-alex',
    email: 'alex@ajaia-docs.demo',
    name: 'Alex Rivera',
    initials: 'AR',
    color: '#c2410c',
    sortOrder: 3,
  },
} as const;

export const DOC_IDS = {
  brief: 'doc-brief',
  loop: 'doc-loop',
  critique: 'doc-critique',
  sharing: 'doc-sharing',
  launch: 'doc-launch',
} as const;

const BRIEF = `
<h1>Ajaia Docs</h1>
<p>Ajaia Docs is the team’s writing desk. It keeps the tools people actually reach for — <strong>bold</strong>, <em>italic</em>, <u>underline</u>, headings, and lists — and pairs them with sharing that is easy to explain out loud.</p>
<h2>What to try</h2>
<p>This workspace is already filled in, so a reviewer can click around before creating anything. When you are ready, start a document of your own or bring one in from a file.</p>
<ol>
  <li>Edit this page and watch the status change from unsaved to saved.</li>
  <li>Upload a <code>.txt</code>, <code>.md</code>, or <code>.docx</code> file, up to 5 MB.</li>
  <li>Share a document with Maya or Alex, then switch accounts from the sidebar.</li>
</ol>
<h2>Roles</h2>
<ul>
  <li><strong>Owner</strong> — rename, delete, and decide who else gets in.</li>
  <li><strong>Editor</strong> — change the writing. Membership stays with the owner.</li>
  <li><strong>Viewer</strong> — read the page. The editor is locked, and the server refuses writes.</li>
</ul>
<h2>How this brief is shared</h2>
<blockquote><p>Maya can edit this page. Alex can read it. The launch note on Maya’s desk is still private.</p></blockquote>
<p>The candidate loop is the other document Sydney owns. Maya can follow that one as a viewer.</p>
`.trim();

const LOOP = `
<h1>Candidate loop</h1>
<p>A compact loop for the full-stack exercise. Maya has view access so design can follow along without changing the notes.</p>
<h2>Stages</h2>
<ol>
  <li><strong>Build</strong> — rich text, upload, and sharing that survive a refresh.</li>
  <li><strong>Verify</strong> — automated tests, then a pass in the browser as two different people.</li>
  <li><strong>Walk through</strong> — a short video of the real product, not a slide deck.</li>
</ol>
<h2>What good looks like</h2>
<ul>
  <li>A reviewer can switch from Sydney to Maya without creating an account.</li>
  <li>A viewer cannot edit, even by sending the write request directly.</li>
  <li>Closing the tab does not lose the document.</li>
</ul>
<p>Questions that come up during the loop can be written in the canvas critique, which Sydney is allowed to edit.</p>
`.trim();

const CRITIQUE = `
<h1>Editor canvas critique</h1>
<p>Notes from the latest pass on the writing canvas. Sydney can edit this document. It is not a private draft.</p>
<h2>What is working</h2>
<ul>
  <li>The page has a clear edge and enough margin to feel like paper.</li>
  <li>Owned and shared documents are separated in the sidebar.</li>
  <li>The role is visible in the header before anyone tries to type.</li>
</ul>
<h2>Keep an eye on</h2>
<ol>
  <li>The toolbar should stay understandable at a laptop width.</li>
  <li>View-only needs to be obvious, not a surprise after a failed save.</li>
  <li>Shared documents should name the owner, not just say “shared”.</li>
</ol>
<p><em>The launch announcement stays on Maya’s desk until the copy sounds like us.</em></p>
`.trim();

const SHARING = `
<h1>Sharing and roles</h1>
<p>Checks live on the server, not only in hidden buttons. Sydney can view this note. Maya can edit it. Alex owns it.</p>
<h2>Expected responses</h2>
<ul>
  <li><strong>No session</strong> — the request is rejected before any document body is returned.</li>
  <li><strong>No grant</strong> — <code>403</code>, and the writing stays private.</li>
  <li><strong>Viewer</strong> — reads succeed. Writes return <code>403</code>.</li>
  <li><strong>Editor</strong> — content writes succeed. Rename, delete, and sharing stay with the owner.</li>
</ul>
<h2>Not in this version</h2>
<ol>
  <li>A link that works without an account.</li>
  <li>Two editors seeing each other’s cursors.</li>
  <li>Comments in the margin.</li>
</ol>
<p>The product brief is the best end-to-end demo of a document that already has both an editor and a viewer.</p>
`.trim();

const LAUNCH = `
<h1>Launch note</h1>
<p>Draft for the team, still private. Sharing stays off until this sounds like something we would actually send.</p>
<h2>The short version</h2>
<p>Ajaia Docs is a shared writing surface with a small set of tools done carefully: rich text, file import, and roles that mean what they say.</p>
<ul>
  <li>Create a document and keep typing. It saves.</li>
  <li>Bring in a Word doc, a Markdown file, or a plain text note.</li>
  <li>Hand someone the pen, or hand them a copy they can only read.</li>
</ul>
<p><em>Do not circulate yet.</em></p>
`.trim();

function iso(hoursAgo: number): string {
  return new Date(Date.now() - hoursAgo * 60 * 60 * 1000).toISOString();
}

export function seedIfEmpty(db: DatabaseSync): void {
  const count = db.prepare('SELECT COUNT(*) AS n FROM users').get() as { n: number } | undefined;
  if (count && count.n > 0) return;

  const insertUser = db.prepare(
    `INSERT INTO users (id, email, name, initials, color, sort_order) VALUES (?, ?, ?, ?, ?, ?)`,
  );
  const insertDoc = db.prepare(
    `INSERT INTO documents (id, title, content_html, content_json, owner_id, created_at, updated_at)
     VALUES (?, ?, ?, NULL, ?, ?, ?)`,
  );
  const insertShare = db.prepare(
    `INSERT INTO shares (document_id, user_id, role, created_at) VALUES (?, ?, ?, ?)`,
  );

  db.exec('BEGIN');
  try {
    for (const user of Object.values(USERS)) {
      insertUser.run(user.id, user.email, user.name, user.initials, user.color, user.sortOrder);
    }

    insertDoc.run(DOC_IDS.brief, 'Product brief', BRIEF, USERS.sydney.id, iso(72), iso(1));
    insertDoc.run(DOC_IDS.loop, 'Candidate loop', LOOP, USERS.sydney.id, iso(96), iso(5));
    insertDoc.run(DOC_IDS.critique, 'Editor canvas critique', CRITIQUE, USERS.maya.id, iso(80), iso(26));
    insertDoc.run(DOC_IDS.sharing, 'Sharing and roles', SHARING, USERS.alex.id, iso(60), iso(3));
    insertDoc.run(DOC_IDS.launch, 'Launch note', LAUNCH, USERS.maya.id, iso(48), iso(30));

    const sharedAt = iso(2);
    insertShare.run(DOC_IDS.brief, USERS.maya.id, 'editor', sharedAt);
    insertShare.run(DOC_IDS.brief, USERS.alex.id, 'viewer', sharedAt);
    insertShare.run(DOC_IDS.loop, USERS.maya.id, 'viewer', sharedAt);
    insertShare.run(DOC_IDS.critique, USERS.sydney.id, 'editor', sharedAt);
    insertShare.run(DOC_IDS.sharing, USERS.sydney.id, 'viewer', sharedAt);
    insertShare.run(DOC_IDS.sharing, USERS.maya.id, 'editor', sharedAt);

    db.exec('COMMIT');
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}
