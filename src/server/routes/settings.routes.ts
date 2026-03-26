import { Router } from 'express';
import type { Database } from '../db.js';

export function createSettingsRouter(db: Database): Router {
  const router = Router();

  router.get('/paths', (_req, res) => {
    const rows = db.prepare('SELECT id, path FROM settings ORDER BY id').all();
    res.json(rows);
  });

  router.post('/paths', (req, res) => {
    const { path: dirPath } = req.body;

    if (!dirPath || typeof dirPath !== 'string') {
      res.status(400).json({ error: 'Missing "path" in request body' });
      return;
    }

    try {
      const result = db.prepare('INSERT INTO settings (path) VALUES (?)').run(dirPath);
      res.status(201).json({ id: result.lastInsertRowid, path: dirPath });
    } catch (err: unknown) {
      if (err instanceof Error && err.message.includes('UNIQUE')) {
        res.status(409).json({ error: 'Path already exists' });
      } else {
        throw err;
      }
    }
  });

  router.delete('/paths/:id', (req, res) => {
    const id = Number(req.params.id);

    if (isNaN(id)) {
      res.status(400).json({ error: 'Invalid id' });
      return;
    }

    const result = db.prepare('DELETE FROM settings WHERE id = ?').run(id);

    if (result.changes === 0) {
      res.status(404).json({ error: 'Path not found' });
      return;
    }

    res.status(204).send();
  });

  return router;
}
