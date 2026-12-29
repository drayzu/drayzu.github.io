import { defineConfig } from 'vite';
export default defineConfig({ server: { port: 5320 }, build: { target: 'es2022', chunkSizeWarningLimit: 700 } });
