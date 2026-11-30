import { useCallback, useEffect, useState } from 'react';
import {
  chargerVilleIndexedDB,
  exporterVillesEnJson,
  importerVillesDepuisJson,
  obtenirMetadonneesVillesSauvegardees,
  obtenirNomAfficheVille,
  prechargerVillesLocales
} from '../services/cacheVille.js';

// Hook React pour gérer la liste, le préchargement et l'import/export des villes en IndexedDB
export function useCacheVilles(afficherToast) {
  const [villesEnCache, setVillesEnCache] = useState([]);

  // Rafraîchit la liste des villes enregistrées dans IndexedDB
  const rafraichirVillesCache = useCallback(async () => {
    const metas = await obtenirMetadonneesVillesSauvegardees();
    setVillesEnCache(metas || []);
  }, []);

  // Précharge public/villes-locales.json et initialise la liste au montage
  useEffect(() => {
    let actif = true;
    prechargerVillesLocales().then(async nb => {
      if (!actif) return;
      await rafraichirVillesCache();
      if (nb > 0 && afficherToast) {
        afficherToast(`⚡ ${nb} ville(s) locale(s) chargée(s) dans IndexedDB`);
      }
    });
    return () => {
      actif = false;
    };
  }, [afficherToast, rafraichirVillesCache]);

  // Charge une ville par sa clé et retourne ses données normalisées + son libellé
  const chargerVilleCache = useCallback(async cle => {
    const sauvee = await chargerVilleIndexedDB(cle);
    const libelle = obtenirNomAfficheVille(sauvee, cle);
    return { sauvee, libelle };
  }, []);

  // Exporte toutes les villes d'IndexedDB dans un fichier JSON téléchargeable
  const exporterVilles = useCallback(async () => {
    const data = await exporterVillesEnJson();
    const blob = new Blob([JSON.stringify(data)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const lien = document.createElement('a');
    lien.href = url;
    lien.download = 'villes-locales.json';
    lien.click();
    URL.revokeObjectURL(url);
    if (afficherToast) afficherToast(`⬇ ${data.cities.length} ville(s) exportée(s)`);
  }, [afficherToast]);

  // Importe un fichier JSON de villes dans IndexedDB et rafraîchit la liste
  const importerVilles = useCallback(
    async fichier => {
      try {
        const contenu = JSON.parse(await fichier.text());
        const nb = await importerVillesDepuisJson(contenu, false);
        await rafraichirVillesCache();
        if (afficherToast) afficherToast(`⬆ ${nb} ville(s) importée(s) dans IndexedDB`);
      } catch {
        if (afficherToast) afficherToast('⚠️ Fichier JSON invalide');
      }
    },
    [afficherToast, rafraichirVillesCache]
  );

  return {
    villesEnCache,
    rafraichirVillesCache,
    chargerVilleCache,
    exporterVilles,
    importerVilles
  };
}
