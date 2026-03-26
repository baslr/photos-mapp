import { createApp } from './app.js';
import { createDb } from './db.js';
import path from 'node:path';
import fs from 'node:fs';

const DATA_DIR = path.resolve(import.meta.dirname, '..', '..', 'data');
const THUMB_DIR = path.resolve(import.meta.dirname, '..', '..', 'thumbnails');

fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(THUMB_DIR, { recursive: true });

const db = createDb(path.join(DATA_DIR, 'photos.db'));
const app = createApp(db, THUMB_DIR);

const PORT = process.env.PORT ? Number(process.env.PORT) : 3000;

app.listen(PORT, () => {
  console.log(`Photo Map server running on http://localhost:${PORT}`);
});
