import { Router } from 'express';
import path from 'node:path';
import fs from 'node:fs';

export function createThumbnailsRouter(thumbnailDir: string): Router {
  const router = Router();

  router.get('/:hash', (req, res) => {
    const hash = req.params.hash;

    // Reject path traversal
    if (hash.includes('..') || hash.includes('/') || hash.includes('\\')) {
      res.status(400).json({ error: 'Invalid hash' });
      return;
    }

    const thumbPath = path.join(thumbnailDir, `${hash}.jpg`);

    if (!fs.existsSync(thumbPath)) {
      res.status(404).json({ error: 'Thumbnail not found' });
      return;
    }

    res.type('image/jpeg').sendFile(thumbPath);
  });

  return router;
}
