import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';

// Single-file build: dist/index.html opens by double-click (file://), like the original dashboard.
export default defineConfig({
  plugins: [react(), viteSingleFile()],
  base: './',
});
