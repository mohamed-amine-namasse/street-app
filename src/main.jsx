import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import * as maplibregl from 'maplibre-gl';
import maplibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';
import './index.css';
import App from './App.jsx';

maplibregl.setWorkerUrl(maplibreWorkerUrl);

// Nettoie un éventuel ancien Service Worker (ex. PWA d'un autre projet sur localhost:5173)
if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
  navigator.serviceWorker.getRegistrations().then(enregistrements => {
    enregistrements.forEach(reg => reg.unregister());
  });
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>
);
