import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  optimizeDeps: {
    exclude: [
      'maplibre-gl',
      '@bitruvius/sdk-maplibre',
      '@bitruvius/tiles3d',
      '@bitruvius/tiles3d-mesh',
      '@bitruvius/draco',
      '@bitruvius/ktx2',
      '@bitruvius/mesh'
    ]
  }
});
