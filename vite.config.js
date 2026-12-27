import { resolve } from 'path';
import { defineConfig, loadEnv } from 'vite';

function attachApiHelpers(res) {
  res.status = (code) => {
    res.statusCode = code;
    return res;
  };
  res.json = (data) => {
    if (!res.getHeader('Content-Type')) {
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
    }
    res.end(JSON.stringify(data));
    return res;
  };
  return res;
}

function readJsonBody(req) {
  return new Promise((resolveBody, rejectBody) => {
    const chunks = [];
    req.on('data', (chunk) => chunks.push(chunk));
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8');
      if (!raw) return resolveBody({});
      try {
        resolveBody(JSON.parse(raw));
      } catch {
        resolveBody(raw);
      }
    });
    req.on('error', rejectBody);
  });
}

const cleanRoutesAndLocalApiPlugin = {
  name: 'clean-mpa-routes-and-local-api',
  configureServer(server) {
    // Load .env / .env.local into process.env for local /api/* serverless handlers
    const loadedEnv = loadEnv(server.config.mode, process.cwd(), '');
    for (const [key, value] of Object.entries(loadedEnv)) {
      if (process.env[key] === undefined) {
        process.env[key] = value;
      }
    }

    const apiRoutes = {
      '/api/auth': () => import('./api/auth.js'),
      '/api/content': () => import('./api/content.js'),
      '/api/publish': () => import('./api/publish.js'),
      '/api/translate': () => import('./api/translate.js'),
      '/api/share': () => import('./api/share.js'),
      '/api/cron-match-alerts': () => import('./api/cron-match-alerts.js'),
    };

    server.middlewares.use(async (req, res, next) => {
      const pathname = (req.url || '').split('?')[0];

      if (pathname.startsWith('/share/')) {
        try {
          const id = decodeURIComponent(pathname.slice('/share/'.length));
          const parsed = new URL(req.url || '/', 'http://localhost');
          req.query = {
            id,
            lang: parsed.searchParams.get('lang') || 'en',
          };
          attachApiHelpers(res);
          const mod = await import('./api/share.js');
          await mod.default(req, res);
          return;
        } catch (err) {
          res.statusCode = 500;
          res.end(err?.message || 'Share preview error');
          return;
        }
      }

      if (apiRoutes[pathname]) {
        try {
          if (req.method === 'POST' || req.method === 'PUT' || req.method === 'PATCH') {
            req.body = await readJsonBody(req);
          }
          attachApiHelpers(res);
          const mod = await apiRoutes[pathname]();
          await mod.default(req, res);
          return;
        } catch (err) {
          res.statusCode = 500;
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.end(JSON.stringify({ error: err?.message || 'Local API handler error' }));
          return;
        }
      }

      if (req.url === '/news' || req.url?.startsWith('/news?')) {
        req.url = req.url.replace('/news', '/news.html');
      } else if (req.url === '/honours' || req.url?.startsWith('/honours?')) {
        req.url = req.url.replace('/honours', '/honours.html');
      } else if (req.url === '/about' || req.url?.startsWith('/about?')) {
        req.url = req.url.replace('/about', '/about.html');
      } else if (req.url === '/install' || req.url?.startsWith('/install?')) {
        req.url = req.url.replace('/install', '/install.html');
      } else if (req.url === '/matchday' || req.url?.startsWith('/matchday?')) {
        req.url = req.url.replace('/matchday', '/matchday.html');
      } else if (req.url === '/dashboard' || req.url?.startsWith('/dashboard?')) {
        req.url = req.url.replace('/dashboard', '/dashboard.html');
      }
      next();
    });
  },
};

export default defineConfig({
  plugins: [cleanRoutesAndLocalApiPlugin],
  server: {
    watch: {
      usePolling: true,
      interval: 350,
    },
  },
  build: {
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        news: resolve(__dirname, 'news.html'),
        honours: resolve(__dirname, 'honours.html'),
        about: resolve(__dirname, 'about.html'),
        install: resolve(__dirname, 'install.html'),
        matchday: resolve(__dirname, 'matchday.html'),
        dashboard: resolve(__dirname, 'dashboard.html'),
      },
    },
  },
});
