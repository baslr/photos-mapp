import express from 'express';
import cors from 'cors';
import type { Database } from './db.js';
import { createImagesRouter } from './routes/images.routes.js';
import { createThumbnailsRouter } from './routes/thumbnails.routes.js';
import { createSettingsRouter } from './routes/settings.routes.js';
import { createIndexRouter } from './routes/index.routes.js';

export function createApp(db: Database, thumbnailDir: string) {
  const app = express();

  app.use(cors());
  app.use(express.json());

  app.use('/api/images', createImagesRouter(db));
  app.use('/api/thumbnails', createThumbnailsRouter(thumbnailDir));
  app.use('/api/settings', createSettingsRouter(db));
  app.use('/api/index', createIndexRouter(db, thumbnailDir));

  return app;
}
