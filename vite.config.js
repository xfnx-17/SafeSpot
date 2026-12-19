import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    host: '127.0.0.1',
    port: 4000,
    strictPort: false
  },
  preview: {
    host: '127.0.0.1',
    port: 4173
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
    // The Firebase SDK (~800 kB) is one lazy chunk loaded after first paint; the main bundle stays under 500 kB.
    chunkSizeWarningLimit: 850
  }
});