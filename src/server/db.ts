import { DatabaseSync } from 'node:sqlite';

export type Database = DatabaseSync;

export function createDb(filepath: string): Database {
  const db = new DatabaseSync(filepath, {
    enableForeignKeyConstraints: true,
  });

  db.exec("PRAGMA journal_mode = WAL");

  db.exec(`
    CREATE TABLE IF NOT EXISTS images (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      filepath TEXT NOT NULL UNIQUE,
      filename TEXT NOT NULL,
      lat REAL,
      lng REAL,
      thumbnail_hash TEXT,
      width INTEGER,
      height INTEGER,
      indexed_at TEXT DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_images_coords ON images(lat, lng);

    CREATE TABLE IF NOT EXISTS settings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      path TEXT NOT NULL UNIQUE
    );
  `);

  // Migration: add width/height columns to existing databases
  try {
    db.exec('ALTER TABLE images ADD COLUMN width INTEGER');
    db.exec('ALTER TABLE images ADD COLUMN height INTEGER');
  } catch {
    // Columns already exist — ignore
  }

  return db;
}
