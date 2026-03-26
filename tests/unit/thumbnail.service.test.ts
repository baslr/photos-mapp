import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { generateThumbnail } from '../../src/server/services/thumbnail.service.js';
import sharp from 'sharp';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';

const fixturesDir = path.resolve(import.meta.dirname, '..', 'fixtures');

describe('ThumbnailService', () => {
  let tmpDir: string;

  beforeEach(() => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'thumb-test-'));
  });

  afterEach(() => {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it('should generate a 200x200 square JPEG thumbnail', async () => {
    const result = await generateThumbnail(
      path.join(fixturesDir, 'sample-gps.jpg'),
      tmpDir
    );

    expect(result).toBeDefined();
    expect(result.hash).toBeTruthy();

    const thumbPath = path.join(tmpDir, `${result.hash}.jpg`);
    expect(fs.existsSync(thumbPath)).toBe(true);

    const meta = await sharp(thumbPath).metadata();
    expect(meta.width).toBe(200);
    expect(meta.height).toBe(200);
    expect(meta.format).toBe('jpeg');
  });

  it('should return consistent hash for the same file', async () => {
    const result1 = await generateThumbnail(
      path.join(fixturesDir, 'sample-gps.jpg'),
      tmpDir
    );
    const result2 = await generateThumbnail(
      path.join(fixturesDir, 'sample-gps.jpg'),
      tmpDir
    );

    expect(result1.hash).toBe(result2.hash);
  });

  it('should skip regeneration if thumbnail exists (cache hit)', async () => {
    const result1 = await generateThumbnail(
      path.join(fixturesDir, 'sample-gps.jpg'),
      tmpDir
    );

    const thumbPath = path.join(tmpDir, `${result1.hash}.jpg`);
    const stat1 = fs.statSync(thumbPath);

    // Small delay to ensure mtime would differ
    await new Promise((r) => setTimeout(r, 50));

    const result2 = await generateThumbnail(
      path.join(fixturesDir, 'sample-gps.jpg'),
      tmpDir
    );

    const stat2 = fs.statSync(thumbPath);
    expect(stat1.mtimeMs).toBe(stat2.mtimeMs); // File was NOT rewritten
    expect(result2.hash).toBe(result1.hash);
  });

  it('should produce different hashes for different files', async () => {
    const result1 = await generateThumbnail(
      path.join(fixturesDir, 'sample-gps.jpg'),
      tmpDir
    );
    const result2 = await generateThumbnail(
      path.join(fixturesDir, 'sample-no-gps.jpg'),
      tmpDir
    );

    expect(result1.hash).not.toBe(result2.hash);
  });
});
