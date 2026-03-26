import fs from 'node:fs';
import path from 'node:path';
import { extractGps } from './exif.service.js';
import { generateThumbnail } from './thumbnail.service.js';
import type { Database } from '../db.js';

const IMAGE_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.webp', '.tiff']);

export interface IndexResult {
  total: number;
  indexed: number;
  skipped: number;
  errors: string[];
}

function findImages(dir: string): string[] {
  const results: string[] = [];

  try {
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    for (const entry of entries) {
      const fullPath = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        results.push(...findImages(fullPath));
      } else if (entry.isFile()) {
        const ext = path.extname(entry.name).toLowerCase();
        if (IMAGE_EXTENSIONS.has(ext)) {
          results.push(fullPath);
        }
      }
    }
  } catch {
    // Directory doesn't exist or can't be read
  }

  return results;
}

export async function indexDirectory(
  dirPath: string,
  db: Database,
  thumbnailDir: string
): Promise<IndexResult> {
  const result: IndexResult = { total: 0, indexed: 0, skipped: 0, errors: [] };

  const images = findImages(dirPath);
  result.total = images.length;

  const checkStmt = db.prepare('SELECT id FROM images WHERE filepath = ?');
  const insertStmt = db.prepare(
    'INSERT INTO images (filepath, filename, lat, lng, thumbnail_hash) VALUES (?, ?, ?, ?, ?)'
  );

  for (const filepath of images) {
    try {
      // Skip if already indexed
      const existing = checkStmt.get(filepath);
      if (existing) {
        result.skipped++;
        continue;
      }

      const gps = await extractGps(filepath);
      let thumbnailHash: string | null = null;

      try {
        const thumb = await generateThumbnail(filepath, thumbnailDir);
        thumbnailHash = thumb.hash;
      } catch {
        // Thumbnail generation failed, continue without it
      }

      const filename = path.basename(filepath);
      insertStmt.run(filepath, filename, gps?.lat ?? null, gps?.lng ?? null, thumbnailHash);
      result.indexed++;
    } catch (err) {
      result.errors.push(`${filepath}: ${err instanceof Error ? err.message : String(err)}`);
    }
  }

  return result;
}
