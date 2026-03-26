import { Router } from 'express';
import fs from 'node:fs';
import type { Database } from '../db.js';
import { queryByBounds } from '../services/image-query.service.js';

export function createImagesRouter(db: Database): Router {
  const router = Router();

  router.get('/', (req, res) => {
    const boundsParam = req.query.bounds as string | undefined;

    if (!boundsParam) {
      res.status(400).json({ error: 'Missing "bounds" query parameter. Format: south,west,north,east' });
      return;
    }

    const parts = boundsParam.split(',').map(Number);

    if (parts.length !== 4 || parts.some(isNaN)) {
      res.status(400).json({ error: 'Invalid bounds format. Expected: south,west,north,east (numbers)' });
      return;
    }

    const [south, west, north, east] = parts;

    const images = queryByBounds(db, { south, north, west, east });
    res.json(images);
  });

  // Serve full-resolution original image
  router.get('/:id/full', (req, res) => {
    const id = Number(req.params.id);
    if (isNaN(id)) {
      res.status(400).json({ error: 'Invalid id' });
      return;
    }

    const row = db.prepare('SELECT filepath FROM images WHERE id = ?').get(id) as { filepath: string } | undefined;
    if (!row) {
      res.status(404).json({ error: 'Image not found' });
      return;
    }

    if (!fs.existsSync(row.filepath)) {
      res.status(404).json({ error: 'Image file not found on disk' });
      return;
    }

    res.sendFile(row.filepath);
  });

  return router;
}
