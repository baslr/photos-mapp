import sharp from 'sharp';
import piexif from 'piexifjs';
import fs from 'node:fs';
import path from 'node:path';

function decimalToDMS(decimal: number): [[number, number], [number, number], [number, number]] {
  const absolute = Math.abs(decimal);
  const degrees = Math.floor(absolute);
  const minutesFloat = (absolute - degrees) * 60;
  const minutes = Math.floor(minutesFloat);
  const seconds = Math.round((minutesFloat - minutes) * 60 * 100);
  return [[degrees, 1], [minutes, 1], [seconds, 100]];
}

async function main() {
  const fixturesDir = path.resolve(import.meta.dirname, '..', 'tests', 'fixtures');
  fs.mkdirSync(fixturesDir, { recursive: true });

  // 1. sample-gps.jpg — image with GPS EXIF (Berlin Mitte: 52.52, 13.405)
  const gpsBuffer = await sharp({
    create: { width: 100, height: 100, channels: 3, background: { r: 100, g: 150, b: 200 } },
  }).jpeg({ quality: 80 }).toBuffer();

  const gpsExif = piexif.dump({
    '0th': {},
    Exif: {},
    GPS: {
      [piexif.GPSIFD.GPSLatitudeRef]: 'N',
      [piexif.GPSIFD.GPSLatitude]: decimalToDMS(52.52),
      [piexif.GPSIFD.GPSLongitudeRef]: 'E',
      [piexif.GPSIFD.GPSLongitude]: decimalToDMS(13.405),
    },
    '1st': {},
  });

  const gpsDataUri = piexif.insert(gpsExif, `data:image/jpeg;base64,${gpsBuffer.toString('base64')}`);
  const gpsResult = Buffer.from(gpsDataUri.replace('data:image/jpeg;base64,', ''), 'base64');
  fs.writeFileSync(path.join(fixturesDir, 'sample-gps.jpg'), gpsResult);
  console.log('Created sample-gps.jpg (52.52, 13.405)');

  // 2. sample-no-gps.jpg — image without GPS EXIF
  const noGpsBuffer = await sharp({
    create: { width: 100, height: 100, channels: 3, background: { r: 200, g: 100, b: 100 } },
  }).jpeg({ quality: 80 }).toBuffer();
  fs.writeFileSync(path.join(fixturesDir, 'sample-no-gps.jpg'), noGpsBuffer);
  console.log('Created sample-no-gps.jpg (no GPS)');

  // 3. sample-corrupt.jpg — broken file
  fs.writeFileSync(path.join(fixturesDir, 'sample-corrupt.jpg'), Buffer.from('not a real jpeg'));
  console.log('Created sample-corrupt.jpg (corrupt)');

  console.log('Fixtures ready!');
}

main().catch(console.error);
