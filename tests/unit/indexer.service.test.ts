import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { indexDirectory } from '../../src/server/services/indexer.service.js';
import { createDb, type Database } from '../../src/server/db.js';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';

const fixturesDir = path.resolve(import.meta.dirname, '..', 'fixtures');

describe('IndexerService', () => {
  let db: Database;
  let thumbDir: string;

  beforeEach(() => {
    db = createDb(':memory:');
    thumbDir = fs.mkdtempSync(path.join(os.tmpdir(), 'idx-thumb-'));
  });

  afterEach(() => {
    db.close();
    fs.rmSync(thumbDir, { recursive: true, force: true });
  });

  it('should index images with GPS from a directory', async () => {
    const result = await indexDirectory(fixturesDir, db, thumbDir);

    // sample-gps.jpg has GPS, sample-no-gps.jpg doesn't, sample-corrupt.jpg fails
    expect(result.total).toBeGreaterThanOrEqual(2); // at least found 2 image files
    expect(result.indexed).toBeGreaterThanOrEqual(1); // at least 1 with GPS

    const rows = db.prepare('SELECT * FROM images WHERE lat IS NOT NULL').all();
    expect(rows.length).toBeGreaterThanOrEqual(1);
  });

  it('should skip already indexed files on re-indexing', async () => {
    await indexDirectory(fixturesDir, db, thumbDir);
    const firstRun = db.prepare('SELECT COUNT(*) as count FROM images').get() as { count: number };

    const result = await indexDirectory(fixturesDir, db, thumbDir);
    const secondRun = db.prepare('SELECT COUNT(*) as count FROM images').get() as { count: number };

    expect(secondRun.count).toBe(firstRun.count);
    expect(result.skipped).toBeGreaterThan(0);
  });

  it('should handle non-existent directory gracefully', async () => {
    const result = await indexDirectory('/nonexistent/path', db, thumbDir);
    expect(result.total).toBe(0);
    expect(result.errors).toHaveLength(0);
  });

  it('should store images without GPS with null coordinates', async () => {
    await indexDirectory(fixturesDir, db, thumbDir);

    const noGpsRows = db.prepare('SELECT * FROM images WHERE lat IS NULL').all();
    // sample-no-gps.jpg should be stored with null coords
    expect(noGpsRows.length).toBeGreaterThanOrEqual(1);
  });
});
