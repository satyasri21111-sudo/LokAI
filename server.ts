import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { corsMiddleware } from './backend/src/middleware/cors';
import { errorHandler } from './backend/src/middleware/errorHandler';
import { apiRouter } from './backend/src/routes/apiRoutes';
import { isGeminiConfigured } from './backend/src/services/geminiService';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DIST_DIR = path.resolve(__dirname, 'dist');

const PORT = Number(process.env.PORT || 3000);
const HOST = process.env.HOST || '0.0.0.0';
const IS_PROD = process.env.NODE_ENV === 'production';

async function startServer() {
  const app = express();

  app.disable('x-powered-by');
  app.use(corsMiddleware);
  app.use(express.json({ limit: '120kb' }));

  // Mount REST API endpoints (health, schemes, eligibility, chat, multilingual TTS)
  app.use('/api', apiRouter);

  if (!IS_PROD) {
    // Development & AI Studio Preview: mount Vite as middleware after /api
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else if (fs.existsSync(DIST_DIR)) {
    // Production / Docker: serve pre-built React SPA bundle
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
        note: 'Run "npm run build" to serve the frontend bundle.',
      });
    });
  }

  app.use(errorHandler);

  app.listen(PORT, HOST, () => {
    const modeLabel = isGeminiConfigured()
      ? 'Gemini API + Multilingual TTS + Local Rules'
      : 'Built-in Demo Mode (No API Key)';
    console.log(
      `LokAI full-stack server running at http://${HOST}:${PORT} [${IS_PROD ? 'prod' : 'dev'} | ${modeLabel}]`
    );
  });
}

startServer().catch((err) => {
  console.error('Failed to start LokAI server:', err);
  process.exit(1);
});
