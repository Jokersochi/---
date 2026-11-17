import path from 'path';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { handleApi } from './server/ai-api.mjs';

// Server-only local middleware; Vercel uses the matching api/*.js functions.
const API_ROUTES = new Set(['/api/session', '/api/parse-menu', '/api/generate-image']);
const localApi = {
  name: 'private-server-ai-api',
  configureServer(server) {
    server.middlewares.use((req, res, next) => {
      const route = new URL(req.url || '/', 'http://localhost').pathname;
      if (!API_ROUTES.has(route)) return next();
      void handleApi(req, res, route);
    });
  },
};

export default defineConfig(({ command, mode }) => {
  // loadEnv reads local secrets on the Node side ONLY; never use Vite define
  // to place them into browser JavaScript. No VITE_* secret variables allowed.
  if (command === 'serve') {
    const local = loadEnv(mode, process.cwd(), '');
    for (const key of ['GEMINI_API_KEY', 'APP_ACCESS_PASSWORD', 'SESSION_SIGNING_SECRET']) {
      if (!process.env[key] && local[key]) process.env[key] = local[key];
    }
  }
  return {
    server: {
      port: 3000,
      host: '127.0.0.1',
    },
    plugins: [react(), localApi],
    resolve: { alias: { '@': path.resolve(__dirname, '.') } },
  };
});
