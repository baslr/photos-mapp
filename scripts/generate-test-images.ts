import sharp from 'sharp';
import piexif from 'piexifjs';
import fs from 'node:fs';
import path from 'node:path';

// Berlin bounding box
const BOUNDS = {
  south: 52.4,
  north: 52.58,
  west: 13.25,
  east: 13.55,
};

const IMAGE_COUNT = 200;
const IMAGE_SIZE = 500;
const OUTPUT_DIR = path.resolve(import.meta.dirname, '..', 'test-images');

function generateCoordinates(count: number): Array<{ lat: number; lng: number }> {
  const coords: Array<{ lat: number; lng: number }> = [];
  const rows = 14;
  const cols = 15;
  const latStep = (BOUNDS.north - BOUNDS.south) / rows;
  const lngStep = (BOUNDS.east - BOUNDS.west) / cols;

  // Create grid points
  const gridPoints: Array<{ lat: number; lng: number }> = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      gridPoints.push({
        lat: BOUNDS.south + (r + 0.5) * latStep,
        lng: BOUNDS.west + (c + 0.5) * lngStep,
      });
    }
  }

  // Shuffle and pick 'count' points, adding jitter
  for (let i = gridPoints.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [gridPoints[i], gridPoints[j]] = [gridPoints[j], gridPoints[i]];
  }

  for (let i = 0; i < count && i < gridPoints.length; i++) {
    coords.push({
      lat: gridPoints[i].lat + (Math.random() - 0.5) * 0.01,
      lng: gridPoints[i].lng + (Math.random() - 0.5) * 0.01,
    });
  }

  return coords;
}

function decimalToDMS(decimal: number): [[number, number], [number, number], [number, number]] {
  const absolute = Math.abs(decimal);
  const degrees = Math.floor(absolute);
  const minutesFloat = (absolute - degrees) * 60;
  const minutes = Math.floor(minutesFloat);
  const seconds = Math.round((minutesFloat - minutes) * 60 * 100);
  return [
    [degrees, 1],
    [minutes, 1],
    [seconds, 100],
  ];
}

function createGpsExif(lat: number, lng: number): string {
  const gpsIfd: Record<string, unknown> = {
    [piexif.GPSIFD.GPSLatitudeRef]: lat >= 0 ? 'N' : 'S',
    [piexif.GPSIFD.GPSLatitude]: decimalToDMS(lat),
    [piexif.GPSIFD.GPSLongitudeRef]: lng >= 0 ? 'E' : 'W',
    [piexif.GPSIFD.GPSLongitude]: decimalToDMS(lng),
  };

  const exifObj = { '0th': {}, Exif: {}, GPS: gpsIfd, '1st': {} };
  return piexif.dump(exifObj);
}

function randomColor(): { r: number; g: number; b: number } {
  return {
    r: Math.floor(Math.random() * 256),
    g: Math.floor(Math.random() * 256),
    b: Math.floor(Math.random() * 256),
  };
}

async function createImage(index: number): Promise<Buffer> {
  // Base background color
  const bg = randomColor();

  // Create base image
  let image = sharp({
    create: {
      width: IMAGE_SIZE,
      height: IMAGE_SIZE,
      channels: 3,
      background: bg,
    },
  }).jpeg();

  // Add 3-6 random colored rectangles as overlays
  const overlayCount = 3 + Math.floor(Math.random() * 4);
  const overlays: sharp.OverlayOptions[] = [];

  for (let i = 0; i < overlayCount; i++) {
    const w = 50 + Math.floor(Math.random() * 200);
    const h = 50 + Math.floor(Math.random() * 200);
    const x = Math.floor(Math.random() * (IMAGE_SIZE - w));
    const y = Math.floor(Math.random() * (IMAGE_SIZE - h));
    const color = randomColor();

    const rectBuffer = await sharp({
      create: {
        width: w,
        height: h,
        channels: 3,
        background: color,
      },
    })
      .jpeg()
      .toBuffer();

    overlays.push({ input: rectBuffer, left: x, top: y });
  }

  // Add image number text overlay as a simple identifier
  // Use a small colored square in a corner with a distinct pattern
  const idSize = 40;
  const idColor = { r: (index * 37) % 256, g: (index * 73) % 256, b: (index * 113) % 256 };
  const idBuffer = await sharp({
    create: {
      width: idSize,
      height: idSize,
      channels: 3,
      background: idColor,
    },
  })
    .jpeg()
    .toBuffer();
  overlays.push({ input: idBuffer, left: 10, top: 10 });

  return sharp({
    create: {
      width: IMAGE_SIZE,
      height: IMAGE_SIZE,
      channels: 3,
      background: bg,
    },
  })
    .composite(overlays)
    .jpeg({ quality: 85 })
    .toBuffer();
}

async function main() {
  console.log(`Generating ${IMAGE_COUNT} test images in ${OUTPUT_DIR}...`);

  if (!fs.existsSync(OUTPUT_DIR)) {
    fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  }

  const coordinates = generateCoordinates(IMAGE_COUNT);

  for (let i = 0; i < IMAGE_COUNT; i++) {
    const coord = coordinates[i];
    const imageBuffer = await createImage(i);

    // Convert buffer to base64 data URI for piexifjs
    const base64 = imageBuffer.toString('base64');
    const dataUri = `data:image/jpeg;base64,${base64}`;

    // Inject GPS EXIF
    const exifBytes = createGpsExif(coord.lat, coord.lng);
    const newDataUri = piexif.insert(exifBytes, dataUri);

    // Convert back to buffer and write
    const newBase64 = newDataUri.replace('data:image/jpeg;base64,', '');
    const finalBuffer = Buffer.from(newBase64, 'base64');

    const filename = `img_${String(i + 1).padStart(3, '0')}.jpg`;
    fs.writeFileSync(path.join(OUTPUT_DIR, filename), finalBuffer);

    if ((i + 1) % 20 === 0) {
      console.log(`  Generated ${i + 1}/${IMAGE_COUNT} images...`);
    }
  }

  console.log(`Done! ${IMAGE_COUNT} images generated in ${OUTPUT_DIR}`);
  console.log(`Sample coordinates: lat=${coordinates[0].lat.toFixed(4)}, lng=${coordinates[0].lng.toFixed(4)}`);
}

main().catch(console.error);
