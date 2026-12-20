import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import legacy from '@vitejs/plugin-legacy';

export default defineConfig({
  plugins: [
    vue(),
    
    // The service worker is the hand-written public/sw.js (push + offline).
    // vite-plugin-pwa was removed because its generated sw.js replaced ours.

    // Legacy plugin for iOS compatibility
    legacy({
      targets: ['iOS >= 12', 'Safari >= 12', 'not dead'],
      additionalLegacyPolyfills: ['regenerator-runtime/runtime'],
      polyfills: true,
      modernPolyfills: true,
      renderLegacyChunks: true
    })
  ],
  
  build: {
    target: 'es2015', // Ensure compatibility with older browsers
    outDir: 'dist',
    sourcemap: true, // Enable for debugging
    rollupOptions: {
      output: {
        manualChunks: {
          'vue-vendor': ['vue']
        }
      }
    }
  },
  
  server: {
    host: true, // Allow external connections for mobile testing
    port: 3000
  }
});