import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// https://vitejs.dev/config/
export default defineConfig({
  base: '/react-portfolio/',
  plugins: [react()],
  server: {
    host: true,
    port: 8000,
  },
  build: {
    chunkSizeWarningLimit: 900,
    rollupOptions: {
      output: {
        manualChunks: {
          // three + r3f only load with the lazy hero scene
          three: ['three', '@react-three/fiber', '@react-three/drei'],
        },
      },
    },
  },
});
