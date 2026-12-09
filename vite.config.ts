import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const buildId = new Date().toISOString();

export default defineConfig({
  base: './',
  define: {
    __APP_BUILD_ID__: JSON.stringify(buildId),
  },
  plugins: [
    react(),
    {
      name: 'emit-version-json',
      generateBundle() {
        this.emitFile({
          type: 'asset',
          fileName: 'version.json',
          source: JSON.stringify({ buildId }, null, 2),
        });
      },
    },
  ],
  server: {
    port: 5180,
    // `npm run dev:avis`: the app calls /local-api, forwarded to an instance on this machine
    // (for example an ssh tunnel on port 8097). Set LOCAL_API to point elsewhere.
    proxy: {
      '/local-api': {
        target: process.env.LOCAL_API || 'http://localhost:8097',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/local-api/, ''),
      },
    },
  },
  build: {
    target: 'esnext',
  },
});
