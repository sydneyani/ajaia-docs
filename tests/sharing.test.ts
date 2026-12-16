import { describe, expect, it } from 'vitest';
import { ALEX, expectStatus, loginAs, MAYA, SYDNEY, useTestApp } from './helpers.js';

describe('sharing and access control', () => {
  const ctx = useTestApp();

  it('lets the owner grant, change, and revoke access', async () => {
    const sydney = await loginAs(ctx.app(), SYDNEY);
    const created = await sydney.post('/api/documents').send({
      title: 'Private draft',
      contentHtml: '<p>Only Sydney so far.</p>',
    });
    expectStatus(created, 201);
    const id = created.body.document.id as string;

    const alex = await loginAs(ctx.app(), ALEX);
    const hidden = await alex.get(`/api/documents/${id}`);
    expectStatus(hidden, 403);
    expect(JSON.stringify(hidden.body)).not.toContain('Only Sydney');

    const shared = await sydney.post(`/api/documents/${id}/shares`).send({ email: ALEX, role: 'editor' });
    expectStatus(shared, 201);
    expect(shared.body.shares).toEqual([
      expect.objectContaining({ role: 'editor', user: expect.objectContaining({ email: ALEX }) }),
    ]);

    const edited = await alex.patch(`/api/documents/${id}`).send({ contentHtml: '<p>Alex can write.</p>' });
    expectStatus(edited, 200);
    expect(edited.body.document.contentHtml).toContain('Alex can write.');

    const rename = await alex.patch(`/api/documents/${id}`).send({ title: 'Alex title' });
    expectStatus(rename, 403);
    const remove = await alex.delete(`/api/documents/${id}`);
    expectStatus(remove, 403);
    const reshare = await alex.post(`/api/documents/${id}/shares`).send({ email: MAYA, role: 'viewer' });
    expectStatus(reshare, 403);

    const viewer = await sydney.patch(`/api/documents/${id}/shares/${edited.body.document.owner.id}`).send({ role: 'nope' });
    expectStatus(viewer, 400);

    const alexId = shared.body.shares[0].user.id as string;
    const demoted = await sydney.patch(`/api/documents/${id}/shares/${alexId}`).send({ role: 'viewer' });
    expectStatus(demoted, 200);
    expect(demoted.body.shares[0].role).toBe('viewer');

    const blocked = await alex.patch(`/api/documents/${id}`).send({ contentHtml: '<p>Should not stick.</p>' });
    expectStatus(blocked, 403);
    const still = await alex.get(`/api/documents/${id}`);
    expectStatus(still, 200);
    expect(still.body.document.role).toBe('viewer');
    expect(still.body.document.contentHtml).toContain('Alex can write.');
    expect(still.body.document.contentHtml).not.toContain('Should not stick');

    const revoked = await sydney.delete(`/api/documents/${id}/shares/${alexId}`);
    expectStatus(revoked, 200);
    expect(revoked.body.shares).toEqual([]);
    const gone = await alex.get(`/api/documents/${id}`);
    expectStatus(gone, 403);

    const listed = await alex.get('/api/documents');
    expect(listed.body.documents.map((doc: { id: string }) => doc.id)).not.toContain(id);
  });

  it('rejects bad share targets and duplicate grants', async () => {
    const sydney = await loginAs(ctx.app(), SYDNEY);
    const created = await sydney.post('/api/documents').send({ title: 'Roster' });
    const id = created.body.document.id as string;

    const self = await sydney.post(`/api/documents/${id}/shares`).send({ email: SYDNEY, role: 'editor' });
    expectStatus(self, 400);

    const unknown = await sydney.post(`/api/documents/${id}/shares`).send({ email: 'pat@ajaia-docs.demo', role: 'viewer' });
    expectStatus(unknown, 400);

    const badRole = await sydney.post(`/api/documents/${id}/shares`).send({ email: MAYA, role: 'admin' });
    expectStatus(badRole, 400);

    const first = await sydney.post(`/api/documents/${id}/shares`).send({ email: MAYA, role: 'viewer' });
    expectStatus(first, 201);
    const again = await sydney.post(`/api/documents/${id}/shares`).send({ email: MAYA, role: 'editor' });
    expectStatus(again, 409);

    const maya = await loginAs(ctx.app(), MAYA);
    const reads = await maya.get(`/api/documents/${id}`);
    expectStatus(reads, 200);
    expect(reads.body.document.role).toBe('viewer');
    const writes = await maya.patch(`/api/documents/${id}`).send({ contentHtml: '<p>No.</p>' });
    expectStatus(writes, 403);
  });

  it('lets only the owner delete a document', async () => {
    const sydney = await loginAs(ctx.app(), SYDNEY);
    const created = await sydney.post('/api/documents').send({ title: 'Disposable' });
    const id = created.body.document.id as string;
    await sydney.post(`/api/documents/${id}/shares`).send({ email: MAYA, role: 'editor' });

    const maya = await loginAs(ctx.app(), MAYA);
    const denied = await maya.delete(`/api/documents/${id}`);
    expectStatus(denied, 403);
    const still = await sydney.get(`/api/documents/${id}`);
    expectStatus(still, 200);

    const removed = await sydney.delete(`/api/documents/${id}`);
    expectStatus(removed, 204);
    const missing = await maya.get(`/api/documents/${id}`);
    expectStatus(missing, 404);
  });
});
