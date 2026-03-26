import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import { createApp } from '../../src/server/app.js';
import { createDb, type Database } from '../../src/server/db.js';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';

describe('GET /api/images', () => {
  let db: Database;
  let app: ReturnType<typeof createApp>;

  beforeEach(() => {
    db = createDb(':memory:');
    const thumbDir = fs.mkdtempSync(path.join(os.tmpdir(), 'api-test-'));
    app = createApp(db, thumbDir);

    // Seed test data
    const insert = db.prepare(
      'INSERT INTO images (filepath, filename, lat, lng, thumbnail_hash, width, height) VALUES (?, ?, ?, ?, ?, ?, ?)'
    );
    insert.run('/img/mitte.jpg', 'mitte.jpg', 52.52, 13.405, 'hash_mitte', 1200, 800);
    insert.run('/img/kreuzberg.jpg', 'kreuzberg.jpg', 52.497, 13.425, 'hash_kreuzberg', 800, 1200);
    insert.run('/img/spandau.jpg', 'spandau.jpg', 52.534, 13.197, 'hash_spandau', 1920, 1080);
  });

  afterEach(() => {
    db.close();
  });

  it('should return images within bounds', async () => {
    const res = await request(app)
      .get('/api/images')
      .query({ bounds: '52.49,13.38,52.53,13.45' });

    expect(res.status).toBe(200);
    expect(res.body).toBeInstanceOf(Array);
    expect(res.body).toHaveLength(2);
    const filenames = res.body.map((r: { filename: string }) => r.filename);
    expect(filenames).toContain('mitte.jpg');
    expect(filenames).toContain('kreuzberg.jpg');
  });

  it('should return 400 for missing bounds', async () => {
    const res = await request(app).get('/api/images');
    expect(res.status).toBe(400);
  });

  it('should return 400 for invalid bounds format', async () => {
    const res = await request(app)
      .get('/api/images')
      .query({ bounds: 'invalid' });
    expect(res.status).toBe(400);
  });

  it('should return empty array for bounds with no images', async () => {
    const res = await request(app)
      .get('/api/images')
      .query({ bounds: '48.0,11.0,48.1,11.1' });

    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(0);
  });
});
