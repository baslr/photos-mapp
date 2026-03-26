import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import { createApp } from '../../src/server/app.js';
import { createDb, type Database } from '../../src/server/db.js';
import sharp from 'sharp';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';

describe('GET /api/thumbnails/:hash', () => {
  let db: Database;
  let thumbDir: string;
  let app: ReturnType<typeof createApp>;

  beforeEach(async () => {
    db = createDb(':memory:');
    thumbDir = fs.mkdtempSync(path.join(os.tmpdir(), 'thumb-route-'));
    app = createApp(db, thumbDir);

    // Create a fake thumbnail
    await sharp({
      create: { width: 200, height: 200, channels: 3, background: { r: 100, g: 100, b: 100 } },
    })
      .jpeg()
      .toFile(path.join(thumbDir, 'testhash.jpg'));
  });

  afterEach(() => {
    db.close();
    fs.rmSync(thumbDir, { recursive: true, force: true });
  });

  it('should serve an existing thumbnail', async () => {
    const res = await request(app).get('/api/thumbnails/testhash');
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toMatch(/image\/jpeg/);
  });

  it('should return 404 for non-existent thumbnail', async () => {
    const res = await request(app).get('/api/thumbnails/nonexistent');
    expect(res.status).toBe(404);
  });

  it('should reject path traversal attempts', async () => {
    // Express normalizes URLs, so ../../ gets resolved before reaching the handler.
    // Test with encoded dots that could bypass naive checks.
    const res = await request(app).get('/api/thumbnails/..%2F..%2Fetc%2Fpasswd');
    // Should not return 200 — either 400 or 404 is acceptable
    expect([400, 404]).toContain(res.status);
  });
});
