import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { DOC_IDS } from '../server/seed.js';
import { ALEX, expectStatus, loginAs, MAYA, SYDNEY, useTestApp } from './helpers.js';

describe('documents', () => {
  const ctx = useTestApp();

  it('lists demo accounts and rejects a missing session', async () => {
    const health = await request(ctx.app()).get('/api/health');
    expectStatus(health, 200);
    expect(health.body.ok).toBe(true);

    const users = await request(ctx.app()).get('/api/users');
    expectStatus(users, 200);
    expect(users.body.users.map((user: { email: string }) => user.email)).toEqual([SYDNEY, MAYA, ALEX]);

    const me = await request(ctx.app()).get('/api/auth/me');
    expectStatus(me, 403);
    expect(me.body.code).toBe('UNAUTHENTICATED');

    const docs = await request(ctx.app()).get('/api/documents');
    expectStatus(docs, 403);
    expect(docs.body.code).toBe('UNAUTHENTICATED');

    const unknown = await request(ctx.app()).post('/api/auth/login').send({ email: 'nope@ajaia-docs.demo' });
    expectStatus(unknown, 400);
  });

  it('logs in, logs out, and keeps the session on later requests', async () => {
    const sydney = await loginAs(ctx.app(), SYDNEY);
    const me = await sydney.get('/api/auth/me');
    expectStatus(me, 200);
    expect(me.body.user.name).toBe('Sydney Ani');

    const logout = await sydney.post('/api/auth/logout');
    expectStatus(logout, 204);
    const after = await sydney.get('/api/auth/me');
    expectStatus(after, 403);
  });

  it('separates owned and shared documents and hides private ones', async () => {
    const sydney = await loginAs(ctx.app(), SYDNEY);
    const response = await sydney.get('/api/documents');
    expectStatus(response, 200);
    expect(response.body.documents.map((doc: { title: string }) => doc.title)).toEqual([
      'Product brief',
      'Sharing and roles',
      'Candidate loop',
      'Editor canvas critique',
    ]);
    expect(response.body.documents.map((doc: { role: string }) => doc.role)).toEqual([
      'owner',
      'viewer',
      'owner',
      'editor',
    ]);
    expect(response.body.documents[0].contentHtml).toBeUndefined();
    expect(response.body.documents[0].preview.startsWith('Ajaia Docs Ajaia Docs is')).toBe(true);
    const sharing = response.body.documents.find((doc: { title: string }) => doc.title === 'Sharing and roles');
    expect(sharing.preview.startsWith('Sharing and roles Checks live')).toBe(true);
    expect(JSON.stringify(response.body)).not.toContain('Do not circulate');

    const maya = await loginAs(ctx.app(), MAYA);
    const mayaList = await maya.get('/api/documents');
    expect(mayaList.body.documents.map((doc: { title: string }) => doc.title)).toContain('Launch note');

    const alex = await loginAs(ctx.app(), ALEX);
    const launch = await alex.get(`/api/documents/${DOC_IDS.launch}`);
    expectStatus(launch, 403);
    expect(launch.body.code).toBe('FORBIDDEN');
    expect(JSON.stringify(launch.body)).not.toContain('Do not circulate');
  });

  it('creates, saves rich text and JSON, reopens, and deletes', async () => {
    const sydney = await loginAs(ctx.app(), SYDNEY);
    const created = await sydney.post('/api/documents').send({ title: 'Scratch pad' });
    expectStatus(created, 201);
    const id = created.body.document.id as string;
    expect(created.body.document.role).toBe('owner');

    const html =
      '<h1>Hello</h1><p><strong>Bold</strong> <em>italic</em> <u>under</u></p><ul><li><p>One</p></li></ul><ol><li><p>Two</p></li></ol>';
    const json = { type: 'doc', content: [{ type: 'paragraph' }] };
    const saved = await sydney.patch(`/api/documents/${id}`).send({ contentHtml: html, contentJson: json });
    expectStatus(saved, 200);
    expect(saved.body.document.contentHtml).toContain('<h1>Hello</h1>');
    expect(saved.body.document.contentHtml).toContain('<strong>Bold</strong>');
    expect(saved.body.document.contentHtml).toContain('<em>italic</em>');
    expect(saved.body.document.contentHtml).toContain('<u>under</u>');
    expect(saved.body.document.contentHtml).toContain('<ul>');
    expect(saved.body.document.contentHtml).toContain('<ol>');
    expect(saved.body.document.contentJson).toEqual(json);

    const reopened = await sydney.get(`/api/documents/${id}`);
    expect(reopened.body.document.contentHtml).toContain('<u>under</u>');
    expect(reopened.body.document.contentJson).toEqual(json);

    const renamed = await sydney.patch(`/api/documents/${id}`).send({ title: 'Renamed pad' });
    expect(renamed.body.document.title).toBe('Renamed pad');

    const removed = await sydney.delete(`/api/documents/${id}`);
    expectStatus(removed, 204);
    const missing = await sydney.get(`/api/documents/${id}`);
    expectStatus(missing, 404);
  });

  it('strips scripts from saved HTML and rejects a bad title', async () => {
    const sydney = await loginAs(ctx.app(), SYDNEY);
    const created = await sydney.post('/api/documents').send({
      title: 'Unsafe',
      contentHtml: '<p>Safe</p><script>alert(1)</script><a href="javascript:alert(1)">x</a>',
    });
    expectStatus(created, 201);
    expect(created.body.document.contentHtml).toContain('Safe');
    expect(created.body.document.contentHtml.toLowerCase()).not.toContain('<script');
    expect(created.body.document.contentHtml.toLowerCase()).not.toContain('javascript:');

    const empty = await sydney.patch(`/api/documents/${created.body.document.id}`).send({ title: '   ' });
    expectStatus(empty, 400);
    const huge = await sydney.patch(`/api/documents/${created.body.document.id}`).send({ title: 'A'.repeat(121) });
    expectStatus(huge, 400);
  });

  it('lets an editor change content but not the title', async () => {
    const sydney = await loginAs(ctx.app(), SYDNEY);
    const before = await sydney.get(`/api/documents/${DOC_IDS.critique}`);
    const updated = await sydney.patch(`/api/documents/${DOC_IDS.critique}`).send({
      contentHtml: '<p>Sydney edited the critique.</p>',
    });
    expectStatus(updated, 200);
    expect(updated.body.document.contentHtml).toContain('Sydney edited the critique.');

    const rename = await sydney.patch(`/api/documents/${DOC_IDS.critique}`).send({ title: 'Taken over' });
    expectStatus(rename, 403);
    const reread = await sydney.get(`/api/documents/${DOC_IDS.critique}`);
    expect(reread.body.document.title).toBe(before.body.document.title);
  });
});
