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

export interface SettingsPath {
  id: number;
  path: string;
}

export interface IndexResult {
  path: string;
  total: number;
  indexed: number;
  skipped: number;
  errors: string[];
}

export interface Bounds {
  south: number;
  north: number;
  west: number;
  east: number;
}

export async function fetchImages(bounds: Bounds): Promise<ImageRecord[]> {
  const params = `${bounds.south},${bounds.west},${bounds.north},${bounds.east}`;
  const res = await fetch(`/api/images?bounds=${params}`);
  if (!res.ok) throw new Error(`Failed to fetch images: ${res.status}`);
  return res.json();
}

export async function fetchPaths(): Promise<SettingsPath[]> {
  const res = await fetch('/api/settings/paths');
  if (!res.ok) throw new Error(`Failed to fetch paths: ${res.status}`);
  return res.json();
}

export async function addPath(path: string): Promise<SettingsPath> {
  const res = await fetch('/api/settings/paths', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ path }),
  });
  if (!res.ok) throw new Error(`Failed to add path: ${res.status}`);
  return res.json();
}

export async function deletePath(id: number): Promise<void> {
  const res = await fetch(`/api/settings/paths/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(`Failed to delete path: ${res.status}`);
}

export async function triggerIndex(): Promise<{ results: IndexResult[] }> {
  const res = await fetch('/api/index', { method: 'POST' });
  if (!res.ok) throw new Error(`Failed to trigger index: ${res.status}`);
  return res.json();
}

export function thumbnailUrl(hash: string): string {
  return `/api/thumbnails/${hash}`;
}
