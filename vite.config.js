import { resolve } from 'path';
import { defineConfig } from 'vite';

const cleanRoutesPlugin = {
  name: 'clean-mpa-routes',
  configureServer(server) {
    server.middlewares.use((req, _res, next) => {
      if (req.url === '/news' || req.url?.startsWith('/news?')) {
        req.url = req.url.replace('/news', '/news.html');
      } else if (req.url === '/honours' || req.url?.startsWith('/honours?')) {
        req.url = req.url.replace('/honours', '/honours.html');
      } else if (req.url === '/dashboard' || req.url?.startsWith('/dashboard?')) {
        req.url = req.url.replace('/dashboard', '/dashboard.html');
      }
      next();
    });
  },
};

export default defineConfig({
  plugins: [cleanRoutesPlugin],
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
        dashboard: resolve(__dirname, 'dashboard.html'),
      },
    },
  },
});
