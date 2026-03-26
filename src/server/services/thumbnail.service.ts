import sharp from 'sharp';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

export interface ThumbnailResult {
  hash: string;
  path: string;
}

const THUMB_SIZE = 200;

export function computeHash(filepath: string): string {
  return crypto.createHash('sha256').update(filepath).digest('hex').slice(0, 16);
}

export async function generateThumbnail(
  filepath: string,
  outputDir: string
): Promise<ThumbnailResult> {
  const hash = computeHash(filepath);
  const outputPath = path.join(outputDir, `${hash}.jpg`);

  // Cache hit: skip if already exists
  if (fs.existsSync(outputPath)) {
    return { hash, path: outputPath };
  }

  // Ensure output directory exists
  fs.mkdirSync(outputDir, { recursive: true });

  await sharp(filepath)
    .resize(THUMB_SIZE, THUMB_SIZE, { fit: 'cover', position: 'centre' })
    .jpeg({ quality: 80 })
    .toFile(outputPath);

  return { hash, path: outputPath };
}
