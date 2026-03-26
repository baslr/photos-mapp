import type { Database } from '../db.js';

export interface Bounds {
  south: number;
  north: number;
  west: number;
  east: number;
}

export interface ImageRecord {
  id: number;
  filepath: string;
  filename: string;
  lat: number;
  lng: number;
  thumbnail_hash: string;
  width: number | null;
  height: number | null;
}

export function queryByBounds(db: Database, bounds: Bounds): ImageRecord[] {
  const stmt = db.prepare(`
    SELECT id, filepath, filename, lat, lng, thumbnail_hash, width, height
    FROM images
    WHERE lat IS NOT NULL
      AND lng IS NOT NULL
      AND lat BETWEEN ? AND ?
      AND lng BETWEEN ? AND ?
  `);

  return stmt.all(bounds.south, bounds.north, bounds.west, bounds.east) as ImageRecord[];
}
