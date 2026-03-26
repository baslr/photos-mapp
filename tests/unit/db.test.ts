import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { createDb, type Database } from '../../src/server/db.js';

describe('Database', () => {
  let db: Database;

  beforeEach(() => {
    db = createDb(':memory:');
  });

  afterEach(() => {
    db.close();
  });

  it('should create images table', () => {
    const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='images'").get() as { name: string } | undefined;
    expect(tables).toBeDefined();
    expect(tables!.name).toBe('images');
  });

  it('should create settings table', () => {
    const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='settings'").get() as { name: string } | undefined;
    expect(tables).toBeDefined();
    expect(tables!.name).toBe('settings');
  });

  it('should insert and query images', () => {
    db.prepare(
      'INSERT INTO images (filepath, filename, lat, lng, thumbnail_hash) VALUES (?, ?, ?, ?, ?)'
    ).run('/test/img.jpg', 'img.jpg', 52.52, 13.405, 'abc123');

    const row = db.prepare('SELECT * FROM images WHERE filepath = ?').get('/test/img.jpg') as Record<string, unknown>;
    expect(row).toBeDefined();
    expect(row.filename).toBe('img.jpg');
    expect(row.lat).toBe(52.52);
    expect(row.lng).toBe(13.405);
    expect(row.thumbnail_hash).toBe('abc123');
  });

  it('should enforce unique filepath', () => {
    db.prepare(
      'INSERT INTO images (filepath, filename, lat, lng, thumbnail_hash) VALUES (?, ?, ?, ?, ?)'
    ).run('/test/img.jpg', 'img.jpg', 52.52, 13.405, 'abc123');

    expect(() => {
      db.prepare(
        'INSERT INTO images (filepath, filename, lat, lng, thumbnail_hash) VALUES (?, ?, ?, ?, ?)'
      ).run('/test/img.jpg', 'img.jpg', 52.52, 13.405, 'abc123');
    }).toThrow();
  });

  it('should insert and query settings paths', () => {
    db.prepare('INSERT INTO settings (path) VALUES (?)').run('/photos');
    const rows = db.prepare('SELECT * FROM settings').all() as Array<{ id: number; path: string }>;
    expect(rows).toHaveLength(1);
    expect(rows[0].path).toBe('/photos');
  });

  it('should enforce unique settings path', () => {
    db.prepare('INSERT INTO settings (path) VALUES (?)').run('/photos');
    expect(() => {
      db.prepare('INSERT INTO settings (path) VALUES (?)').run('/photos');
    }).toThrow();
  });

  it('should have an index on lat/lng', () => {
    const indexes = db.prepare("SELECT name FROM sqlite_master WHERE type='index' AND tbl_name='images'").all() as Array<{ name: string }>;
    const indexNames = indexes.map((i) => i.name);
    expect(indexNames).toContain('idx_images_coords');
  });
});
