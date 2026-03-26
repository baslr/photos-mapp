import sharp from 'sharp';
import exifReader from 'exif-reader';

export interface GpsCoordinates {
  lat: number;
  lng: number;
}

function dmsToDecimal(dms: number[]): number {
  if (!dms || dms.length < 3) return 0;
  return dms[0] + dms[1] / 60 + dms[2] / 3600;
}

export async function extractGps(filepath: string): Promise<GpsCoordinates | null> {
  try {
    const metadata = await sharp(filepath).metadata();

    if (!metadata.exif) {
      return null;
    }

    const exif = exifReader(metadata.exif);
    const gps = exif.GPSInfo || exif.gps;

    if (!gps) {
      return null;
    }

    const latDms = gps.GPSLatitude;
    const lngDms = gps.GPSLongitude;
    const latRef = gps.GPSLatitudeRef;
    const lngRef = gps.GPSLongitudeRef;

    if (!latDms || !lngDms) {
      return null;
    }

    let lat = dmsToDecimal(latDms as number[]);
    let lng = dmsToDecimal(lngDms as number[]);

    if (latRef === 'S') lat = -lat;
    if (lngRef === 'W') lng = -lng;

    if (lat === 0 && lng === 0) {
      return null;
    }

    return { lat, lng };
  } catch {
    return null;
  }
}
