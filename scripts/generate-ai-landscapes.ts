import fs from 'node:fs';
import path from 'node:path';
import piexif from 'piexifjs';

// Berlin bounding box (gleich wie generate-test-images.ts)
const BOUNDS = {
  south: 52.4,
  north: 52.58,
  west: 13.25,
  east: 13.55,
};

const IMAGE_COUNT = parseInt(process.argv[2] || '200', 10);
const OUTPUT_DIR = path.resolve(import.meta.dirname, '..', 'test-images', 'ai-landscapes');

// Picsum.photos liefert schoene Fotos von Unsplash — kostenlos, kein API-Key
// IDs von schoenen Landschafts-/Natur-Fotos (handverlesen)
const LANDSCAPE_IDS = [
  10, 11, 15, 16, 17, 20, 22, 24, 27, 28, 29, 36, 37, 39, 40, 41, 42, 43, 47, 48,
  49, 50, 51, 53, 54, 56, 57, 58, 59, 60, 63, 64, 65, 66, 67, 68, 69, 70, 71, 73,
  74, 75, 76, 77, 78, 79, 80, 82, 83, 84, 85, 87, 88, 89, 90, 91, 92, 93, 94, 95,
  96, 98, 99, 100, 101, 102, 103, 104, 106, 107, 108, 109, 110, 111, 112, 113, 114,
  116, 117, 118, 119, 120, 121, 122, 123, 124, 125, 126, 127, 128, 129, 130, 131,
  132, 133, 134, 135, 136, 137, 139, 140, 141, 142, 143, 144, 145, 146, 147, 149,
  150, 151, 152, 153, 154, 155, 156, 157, 158, 159, 160, 161, 162, 163, 164, 165,
  166, 167, 168, 169, 170, 171, 172, 173, 174, 175, 176, 177, 178, 179, 180, 181,
  182, 183, 184, 185, 186, 187, 188, 189, 190, 191, 192, 193, 194, 195, 196, 197,
  198, 199, 200, 201, 202, 203, 204, 205, 206, 208, 209, 210, 211, 212, 213, 214,
  215, 216, 217, 218, 219, 220, 221, 222, 223, 224, 225, 227, 228, 229, 230, 231,
  232, 233, 234, 235, 236, 237, 238, 239, 240, 241, 242, 243, 244, 247, 248, 249,
];

function generateCoordinates(count: number): Array<{ lat: number; lng: number }> {
  const coords: Array<{ lat: number; lng: number }> = [];
  const latRange = BOUNDS.north - BOUNDS.south;
  const lngRange = BOUNDS.east - BOUNDS.west;

  for (let i = 0; i < count; i++) {
    coords.push({
      lat: BOUNDS.south + Math.random() * latRange,
      lng: BOUNDS.west + Math.random() * lngRange,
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

function injectGpsExif(jpegBuffer: Buffer, lat: number, lng: number): Buffer {
  const base64 = jpegBuffer.toString('base64');
  const dataUri = `data:image/jpeg;base64,${base64}`;
  const exifBytes = createGpsExif(lat, lng);
  const newDataUri = piexif.insert(exifBytes, dataUri);
  const newBase64 = newDataUri.replace('data:image/jpeg;base64,', '');
  return Buffer.from(newBase64, 'base64');
}

// Maximale Breite fuer Downloads — Seitenverhaeltnis wird beibehalten
const MAX_WIDTH = 1200;

async function fetchImage(id: number, index: number): Promise<Buffer> {
  // Zuerst Info holen um echtes Seitenverhaeltnis zu bekommen
  const infoRes = await fetch(`https://picsum.photos/id/${id}/info`);
  if (!infoRes.ok) {
    throw new Error(`Picsum Info Fehler: ${infoRes.status} ${infoRes.statusText}`);
  }
  const info = (await infoRes.json()) as { width: number; height: number };

  // Skalieren auf MAX_WIDTH, Seitenverhaeltnis beibehalten
  const scale = Math.min(MAX_WIDTH / info.width, 1);
  const w = Math.round(info.width * scale);
  const h = Math.round(info.height * scale);

  const url = `https://picsum.photos/id/${id}/${w}/${h}`;
  console.log(`  [${index + 1}/${IMAGE_COUNT}] Lade Foto #${id} (${w}x${h})...`);

  const response = await fetch(url, { redirect: 'follow' });
  if (!response.ok) {
    throw new Error(`Picsum Fehler: ${response.status} ${response.statusText}`);
  }

  const arrayBuffer = await response.arrayBuffer();
  return Buffer.from(arrayBuffer);
}

async function main() {
  console.log(`\nLade ${IMAGE_COUNT} Landschaftsfotos von picsum.photos (Unsplash)`);
  console.log(`Ausgabe: ${OUTPUT_DIR}\n`);

  if (!fs.existsSync(OUTPUT_DIR)) {
    fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  }

  const coordinates = generateCoordinates(IMAGE_COUNT);
  let success = 0;
  let failed = 0;

  for (let i = 0; i < IMAGE_COUNT; i++) {
    const photoId = LANDSCAPE_IDS[i % LANDSCAPE_IDS.length];
    try {
      const imageBuffer = await fetchImage(photoId, i);
      const finalBuffer = injectGpsExif(imageBuffer, coordinates[i].lat, coordinates[i].lng);

      const filename = `landscape_${String(i + 1).padStart(3, '0')}.jpg`;
      fs.writeFileSync(path.join(OUTPUT_DIR, filename), finalBuffer);
      success++;

      // Kleine Pause zwischen Requests (kuerzer bei grossen Batches)
      if (i < IMAGE_COUNT - 1) {
        await new Promise((resolve) => setTimeout(resolve, 200));
      }
    } catch (err) {
      console.error(`  FEHLER bei Bild ${i + 1}: ${(err as Error).message}`);
      failed++;
    }
  }

  console.log(`\nFertig!`);
  console.log(`  Erfolgreich: ${success}/${IMAGE_COUNT}`);
  if (failed > 0) console.log(`  Fehlgeschlagen: ${failed}`);
  console.log(`  Verzeichnis: ${OUTPUT_DIR}`);
  console.log(`  GPS-Bereich: Berlin (${BOUNDS.south}-${BOUNDS.north}N, ${BOUNDS.west}-${BOUNDS.east}E)`);
}

main().catch(console.error);
