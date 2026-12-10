import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// The site is served from https://<owner>.github.io/GSIS-GameStats/
export default defineConfig({
  plugins: [react()],
  base: '/GSIS-GameStats/',
});
