import { describe, it, expect } from 'vitest';
import { extractGps } from '../../src/server/services/exif.service.js';
import path from 'node:path';

const fixturesDir = path.resolve(import.meta.dirname, '..', 'fixtures');

describe('ExifService', () => {
  it('should extract GPS coordinates from a JPEG with GPS EXIF', async () => {
    const result = await extractGps(path.join(fixturesDir, 'sample-gps.jpg'));
    expect(result).not.toBeNull();
    expect(result!.lat).toBeCloseTo(52.52, 1);
    expect(result!.lng).toBeCloseTo(13.405, 1);
  });

  it('should return null for a JPEG without GPS EXIF', async () => {
    const result = await extractGps(path.join(fixturesDir, 'sample-no-gps.jpg'));
    expect(result).toBeNull();
  });

  it('should return null for a corrupt file', async () => {
    const result = await extractGps(path.join(fixturesDir, 'sample-corrupt.jpg'));
    expect(result).toBeNull();
  });

  it('should return null for a non-existent file', async () => {
    const result = await extractGps('/nonexistent/path.jpg');
    expect(result).toBeNull();
  });
});
