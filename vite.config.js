import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { localAlbumApiPlugin } from './vite.localApi.js';

export default defineConfig({
  plugins: [react(), localAlbumApiPlugin()],
  server: {
    host: '0.0.0.0',
    port: 5173
  }
});
