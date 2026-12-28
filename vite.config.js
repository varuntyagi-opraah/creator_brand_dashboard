import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';
import { workbookPlugin } from './server/workbook-data.mjs';
import { outreachPlugin } from './server/outreach-api.mjs';
import { postCoversPlugin } from './server/post-covers.mjs';

// Single-file build: dist/index.html opens by double-click (file://), like the original dashboard.
export default defineConfig({
  plugins: [workbookPlugin(), react(), viteSingleFile(), outreachPlugin(), postCoversPlugin()],
  server: { fs: { deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/*.xlsx', '**/.workbook-cache/**'] } },
  base: './',
});
