import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import { createApp } from '../../src/server/app.js';
import { createDb, type Database } from '../../src/server/db.js';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';

const fixturesDir = path.resolve(import.meta.dirname, '..', 'fixtures');

describe('POST /api/index', () => {
  let db: Database;
  let thumbDir: string;
  let app: ReturnType<typeof createApp>;

  beforeEach(() => {
    db = createDb(':memory:');
    thumbDir = fs.mkdtempSync(path.join(os.tmpdir(), 'index-route-'));
    app = createApp(db, thumbDir);
  });

  afterEach(() => {
    db.close();
    fs.rmSync(thumbDir, { recursive: true, force: true });
  });

  it('should index all configured paths', async () => {
    // Add fixtures dir as a path
    db.prepare('INSERT INTO settings (path) VALUES (?)').run(fixturesDir);

    const res = await request(app).post('/api/index');
    expect(res.status).toBe(200);
    expect(res.body.results).toBeInstanceOf(Array);
    expect(res.body.results).toHaveLength(1);
    expect(res.body.results[0].indexed).toBeGreaterThanOrEqual(1);
  });

  it('should return empty results when no paths configured', async () => {
    const res = await request(app).post('/api/index');
    expect(res.status).toBe(200);
    expect(res.body.results).toHaveLength(0);
  });
});
