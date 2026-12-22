import { ATLAS_ARCHIVOS } from '../config/atlasArchivos';

/** Piloto de mapas: apagado por defecto. Se enciende con ?atlas=1 (y se apaga con ?atlas=0). */
export function atlasEncendido(): boolean {
  try {
    const q = new URLSearchParams(window.location.search).get('atlas');
    if (q === '1') window.sessionStorage.setItem('xolotli_atlas', '1');
    if (q === '0') window.sessionStorage.removeItem('xolotli_atlas');
    return window.sessionStorage.getItem('xolotli_atlas') === '1';
  } catch {
    return false;
  }
}

/** ¿Este sitio tiene mapas del piloto? */
export function tieneAtlas(siteId?: string | null): boolean {
  return !!siteId && Object.prototype.hasOwnProperty.call(ATLAS_ARCHIVOS, siteId.toLowerCase());
}

/** Archivos de mapas de un sitio para la descarga sin internet (vacío si el piloto está apagado o el sitio no tiene). */
export function archivosAtlas(siteId?: string | null): string[] {
  if (!tieneAtlas(siteId) || !atlasEncendido()) return [];
  return ATLAS_ARCHIVOS[(siteId as string).toLowerCase()].map((f) => `atlas/${f}`);
}
