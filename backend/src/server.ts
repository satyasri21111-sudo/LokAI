import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { corsMiddleware } from './middleware/cors';
import { errorHandler } from './middleware/errorHandler';
import { apiRouter } from './routes/apiRoutes';
import { isGeminiConfigured } from './services/geminiService';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '../..');
const DIST_DIR = path.resolve(ROOT_DIR, 'dist');

export function createApp() {
  const app = express();

  app.disable('x-powered-by');
  app.use(corsMiddleware);
  app.use(express.json({ limit: '100kb' }));

  // Mount REST API endpoints
  app.use('/api', apiRouter);

  // Serve built Vite SPA in production / Docker deployments
  if (fs.existsSync(DIST_DIR)) {
    app.use(express.static(DIST_DIR));
    app.get(/^\/(?!api\/).*/, (_req, res) => {
      res.sendFile(path.join(DIST_DIR, 'index.html'));
    });
  } else {
    app.get('/', (_req, res) => {
      res.json({
        service: 'LokAI API Server',
        health: '/api/health',
        schemes: '/api/schemes',
        note: 'Run "npm run build" to serve the frontend bundle from this server.',
      });
    });
  }

  // Centralized error handler
  app.use(errorHandler);

  return app;
}

const PORT = Number(process.env.PORT || 3000);
const HOST = process.env.HOST || '0.0.0.0';

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename)) {
  const app = createApp();
  app.listen(PORT, HOST, () => {
    const modeLabel = isGeminiConfigured() ? 'Gemini API + Local Rules' : 'Built-in Demo Mode (No API Key)';
    console.log(`LokAI server running at http://${HOST}:${PORT} [${modeLabel}]`);
  });
}
