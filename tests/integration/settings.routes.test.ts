import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import { createApp } from '../../src/server/app.js';
import { createDb, type Database } from '../../src/server/db.js';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';

describe('Settings Routes', () => {
  let db: Database;
  let app: ReturnType<typeof createApp>;

  beforeEach(() => {
    db = createDb(':memory:');
    const thumbDir = fs.mkdtempSync(path.join(os.tmpdir(), 'settings-test-'));
    app = createApp(db, thumbDir);
  });

  afterEach(() => {
    db.close();
  });

  describe('GET /api/settings/paths', () => {
    it('should return empty array initially', async () => {
      const res = await request(app).get('/api/settings/paths');
      expect(res.status).toBe(200);
      expect(res.body).toEqual([]);
    });

    it('should return configured paths', async () => {
      db.prepare('INSERT INTO settings (path) VALUES (?)').run('/photos');
      const res = await request(app).get('/api/settings/paths');
      expect(res.status).toBe(200);
      expect(res.body).toHaveLength(1);
      expect(res.body[0].path).toBe('/photos');
    });
  });

  describe('POST /api/settings/paths', () => {
    it('should add a new path', async () => {
      const res = await request(app)
        .post('/api/settings/paths')
        .send({ path: '/photos' });
      expect(res.status).toBe(201);

      const rows = db.prepare('SELECT * FROM settings').all() as Array<{ path: string }>;
      expect(rows).toHaveLength(1);
      expect(rows[0].path).toBe('/photos');
    });

    it('should return 400 for missing path', async () => {
      const res = await request(app).post('/api/settings/paths').send({});
      expect(res.status).toBe(400);
    });

    it('should return 409 for duplicate path', async () => {
      await request(app).post('/api/settings/paths').send({ path: '/photos' });
      const res = await request(app).post('/api/settings/paths').send({ path: '/photos' });
      expect(res.status).toBe(409);
    });
  });

  describe('DELETE /api/settings/paths/:id', () => {
    it('should delete a path', async () => {
      db.prepare('INSERT INTO settings (path) VALUES (?)').run('/photos');
      const rows = db.prepare('SELECT id FROM settings').all() as Array<{ id: number }>;

      const res = await request(app).delete(`/api/settings/paths/${rows[0].id}`);
      expect(res.status).toBe(204);

      const remaining = db.prepare('SELECT * FROM settings').all();
      expect(remaining).toHaveLength(0);
    });

    it('should return 404 for non-existent id', async () => {
      const res = await request(app).delete('/api/settings/paths/999');
      expect(res.status).toBe(404);
    });
  });
});
