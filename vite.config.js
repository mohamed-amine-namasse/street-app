import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const dossierRacine = path.dirname(fileURLToPath(import.meta.url));

/** Émet le fichier géoïde EGM96 attendu par @bitruvius/geoid dans dist/assets/. */
function pluginGeoidBitruvius() {
  return {
    name: 'copier-geoid-bitruvius',
    generateBundle() {
      const cheminGeoid = path.resolve(
        dossierRacine,
        'node_modules/@bitruvius/geoid/dist/egm96-0.5deg.bin'
      );
      if (fs.existsSync(cheminGeoid)) {
        this.emitFile({
          type: 'asset',
          fileName: 'assets/egm96-0.5deg.bin',
          source: fs.readFileSync(cheminGeoid)
        });
      }
    }
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), pluginGeoidBitruvius()],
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
