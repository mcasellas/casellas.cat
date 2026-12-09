import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { defineConfig } from 'vite';
import { photoKeywords } from './scripts/photo-keywords';
import { recentPhotos } from './scripts/recent-photos';

export default defineConfig({
  plugins: [react(), tailwindcss(), photoKeywords(), recentPhotos()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    port: 3000,
    host: '0.0.0.0',
  },
});
