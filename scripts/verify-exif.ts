import sharp from 'sharp';
import exifReader from 'exif-reader';

async function check(file: string) {
  const meta = await sharp(file).metadata();
  if (!meta.exif) { console.log(file + ': NO EXIF'); return; }
  const exif = exifReader(meta.exif);
  const gps = exif.GPSInfo || exif.gps;
  console.log(file + ':', JSON.stringify(gps, null, 2));
}

async function main() {
  await check('test-images/img_001.jpg');
  await check('test-images/img_100.jpg');
  await check('test-images/img_200.jpg');
}

main().catch(console.error);
