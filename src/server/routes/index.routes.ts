import { Router } from 'express';
import type { Database } from '../db.js';
import { indexDirectory } from '../services/indexer.service.js';

export function createIndexRouter(db: Database, thumbnailDir: string): Router {
  const router = Router();

  router.post('/', async (req, res) => {
    const paths = db.prepare('SELECT path FROM settings ORDER BY id').all() as Array<{ path: string }>;

    const results = [];
    for (const { path: dirPath } of paths) {
      const result = await indexDirectory(dirPath, db, thumbnailDir);
      results.push({ path: dirPath, ...result });
    }

    res.json({ results });
  });

  return router;
}
