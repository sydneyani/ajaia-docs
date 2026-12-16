import { MAX_UPLOAD_BYTES } from '../server/constants.js';
import { describe, expect, it } from 'vitest';
import { DOC_IDS } from '../server/seed.js';
import { sampleDocx } from './docx.js';
import { ALEX, expectStatus, loginAs, MAYA, SYDNEY, useTestApp } from './helpers.js';

const MARKDOWN = `# Weekly plan

A **bold** move and an *italic* one.

- Ship sharing
- Ship uploads

<script>alert('x')</script>
[bad](javascript:alert(1))
`;

describe('file upload', () => {
  const ctx = useTestApp();

  it('creates a document from plain text', async () => {
    const sydney = await loginAs(ctx.app(), SYDNEY);
    const response = await sydney
      .post('/api/uploads')
      .field('mode', 'create')
      .attach('file', Buffer.from('Hello team\n\nThis is paragraph two.\nLine two of paragraph two.\n'), 'notes.txt');
    expectStatus(response, 201);
    expect(response.body.document.title).toBe('notes');
    expect(response.body.document.contentHtml).toBe(
      '<p>Hello team</p><p>This is paragraph two.<br />Line two of paragraph two.</p>',
    );
    expect(response.body.document.role).toBe('owner');
  });

  it('converts markdown and strips active content', async () => {
    const sydney = await loginAs(ctx.app(), SYDNEY);
    const response = await sydney
      .post('/api/uploads')
      .field('mode', 'create')
      .attach('file', Buffer.from(MARKDOWN), 'weekly.md');
    expectStatus(response, 201);
    const html = String(response.body.document.contentHtml);
    expect(html).toContain('<h1');
    expect(html).toContain('<strong>bold</strong>');
    expect(html).toContain('<em>italic</em>');
    expect(html).toContain('<ul>');
    expect(html).toContain('Ship sharing');
    expect(html.toLowerCase()).not.toContain('<script');
    expect(html.toLowerCase()).not.toContain('javascript:');
  });

  it('converts a docx file, including a .DOCX name', async () => {
    const sydney = await loginAs(ctx.app(), SYDNEY);
    const response = await sydney
      .post('/api/uploads')
      .field('mode', 'create')
      .attach('file', sampleDocx(), 'Project Update.DOCX');
    expectStatus(response, 201);
    expect(response.body.document.title).toBe('Project Update');
    const html = String(response.body.document.contentHtml);
    expect(html).toContain('Hello from Word');
    expect(html).toContain('<strong>');
    expect(html).toContain('Project update');
    expect(html).toContain('Underlined line');
  });

  it('rejects an unsupported type, an empty file, whitespace, and a broken Word file', async () => {
    const sydney = await loginAs(ctx.app(), SYDNEY);

    const pdf = await sydney.post('/api/uploads').field('mode', 'create').attach('file', Buffer.from('%PDF-1.4'), 'notes.pdf');
    expectStatus(pdf, 400);
    expect(pdf.body.error).toMatch(/\.txt, \.md, or \.docx/);

    const empty = await sydney.post('/api/uploads').field('mode', 'create').attach('file', Buffer.alloc(0), 'empty.txt');
    expectStatus(empty, 400);
    expect(empty.body.error).toMatch(/empty/i);

    const blank = await sydney.post('/api/uploads').field('mode', 'create').attach('file', Buffer.from('  \n\n  '), 'blank.txt');
    expectStatus(blank, 400);
    expect(blank.body.error).toMatch(/no readable text/i);

    const broken = await sydney.post('/api/uploads').field('mode', 'create').attach('file', Buffer.from('not a zip'), 'notes.docx');
    expectStatus(broken, 400);
    expect(broken.body.error).toMatch(/Word document/);
  });

  it('rejects a file over 5 MB', async () => {
    const sydney = await loginAs(ctx.app(), SYDNEY);
    const response = await sydney
      .post('/api/uploads')
      .field('mode', 'create')
      .attach('file', Buffer.alloc(MAX_UPLOAD_BYTES + 1, 0x61), 'huge.txt');
    expectStatus(response, 413);
    expect(response.body.error).toMatch(/5 MB/);
  });

  it('imports into the open document for an editor and refuses a viewer', async () => {
    const sydney = await loginAs(ctx.app(), SYDNEY);
    const before = await sydney.get(`/api/documents/${DOC_IDS.critique}`);
    const imported = await sydney
      .post('/api/uploads')
      .field('mode', 'import')
      .field('documentId', DOC_IDS.critique)
      .attach('file', Buffer.from('# Imported\n\nNew body.'), 'incoming.md');
    expectStatus(imported, 200);
    expect(imported.body.document.title).toBe(before.body.document.title);
    expect(imported.body.document.contentHtml).toContain('New body');

    const maya = await loginAs(ctx.app(), MAYA);
    const denied = await maya
      .post('/api/uploads')
      .field('mode', 'import')
      .field('documentId', DOC_IDS.loop)
      .attach('file', Buffer.from('Nope'), 'nope.txt');
    expectStatus(denied, 403);

    const alex = await loginAs(ctx.app(), ALEX);
    const missing = await alex
      .post('/api/uploads')
      .field('mode', 'import')
      .field('documentId', DOC_IDS.launch)
      .attach('file', Buffer.from('Secret'), 'secret.txt');
    expectStatus(missing, 403);
    expect(JSON.stringify(missing.body)).not.toContain('Do not circulate');
  });
});
