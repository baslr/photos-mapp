import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { queryByBounds } from '../../src/server/services/image-query.service.js';
import { createDb, type Database } from '../../src/server/db.js';

describe('ImageQueryService', () => {
  let db: Database;

  beforeEach(() => {
    db = createDb(':memory:');

    // Insert test data: images scattered across Berlin
    const insert = db.prepare(
      'INSERT INTO images (filepath, filename, lat, lng, thumbnail_hash) VALUES (?, ?, ?, ?, ?)'
    );
    insert.run('/img/mitte.jpg', 'mitte.jpg', 52.52, 13.405, 'hash_mitte');
    insert.run('/img/kreuzberg.jpg', 'kreuzberg.jpg', 52.497, 13.425, 'hash_kreuzberg');
    insert.run('/img/charlottenburg.jpg', 'charlottenburg.jpg', 52.516, 13.304, 'hash_charlottenburg');
    insert.run('/img/spandau.jpg', 'spandau.jpg', 52.534, 13.197, 'hash_spandau');
    insert.run('/img/no-gps.jpg', 'no-gps.jpg', null, null, 'hash_nogps');
  });

  afterEach(() => {
    db.close();
  });

  it('should return images within bounds', () => {
    // Bounds covering Mitte and Kreuzberg
    const results = queryByBounds(db, {
      south: 52.49,
      north: 52.53,
      west: 13.38,
      east: 13.45,
    });

    const filenames = results.map((r) => r.filename);
    expect(filenames).toContain('mitte.jpg');
    expect(filenames).toContain('kreuzberg.jpg');
    expect(filenames).not.toContain('charlottenburg.jpg');
    expect(filenames).not.toContain('spandau.jpg');
  });

  it('should return empty array for bounds with no images', () => {
    const results = queryByBounds(db, {
      south: 48.0,
      north: 48.1,
      west: 11.0,
      east: 11.1,
    });

    expect(results).toHaveLength(0);
  });

  it('should return all images when bounds cover everything', () => {
    const results = queryByBounds(db, {
      south: 52.0,
      north: 53.0,
      west: 13.0,
      east: 14.0,
    });

    // Should include all 4 images with GPS (not the null one)
    expect(results).toHaveLength(4);
  });

  it('should not return images with null coordinates', () => {
    const results = queryByBounds(db, {
      south: 0,
      north: 90,
      west: 0,
      east: 180,
    });

    const filenames = results.map((r) => r.filename);
    expect(filenames).not.toContain('no-gps.jpg');
  });

  it('should return expected fields for each image', () => {
    const results = queryByBounds(db, {
      south: 52.0,
      north: 53.0,
      west: 13.0,
      east: 14.0,
    });

    const mitte = results.find((r) => r.filename === 'mitte.jpg');
    expect(mitte).toBeDefined();
    expect(mitte).toHaveProperty('id');
    expect(mitte).toHaveProperty('filepath');
    expect(mitte).toHaveProperty('filename');
    expect(mitte).toHaveProperty('lat');
    expect(mitte).toHaveProperty('lng');
    expect(mitte).toHaveProperty('thumbnail_hash');
  });
});
