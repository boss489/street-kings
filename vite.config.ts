import { defineConfig } from 'vite';
export default defineConfig({base:'./',server:{port:5178},build:{rollupOptions:{output:{manualChunks:{phaser:['phaser']}}}}});
