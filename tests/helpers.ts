import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import request from 'supertest';
import { afterEach, beforeEach } from 'vitest';
import { createApp, type AppHandle } from '../server/app.js';

export const SYDNEY = 'sydney@ajaia-docs.demo';
export const MAYA = 'maya@ajaia-docs.demo';
export const ALEX = 'alex@ajaia-docs.demo';

export function useTestApp() {
  let ctx: AppHandle;
  let dir: string;

  beforeEach(() => {
    dir = mkdtempSync(path.join(tmpdir(), 'ajaia-'));
    ctx = createApp({ dbPath: path.join(dir, 'test.db'), serveStatic: false });
  });

  afterEach(() => {
    ctx.close();
    rmSync(dir, { recursive: true, force: true });
  });

  return {
    app: () => ctx.app,
  };
}

export async function loginAs(app: AppHandle['app'], email: string) {
  const agent = request.agent(app);
  const response = await agent.post('/api/auth/login').send({ email });
  if (response.status !== 200) {
    throw new Error(`login failed ${response.status} ${JSON.stringify(response.body)}`);
  }
  return agent;
}

export function expectStatus(response: request.Response, status: number): void {
  if (response.status !== status) {
    throw new Error(`expected ${status}, received ${response.status}: ${JSON.stringify(response.body)}`);
  }
}
