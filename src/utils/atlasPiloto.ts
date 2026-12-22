import { ATLAS_ARCHIVOS } from '../config/atlasArchivos';

/**
 * Mapas nuevos: encendidos por defecto. Interruptor de emergencia: ?atlas=0 los apaga en ese teléfono
 * (y ?atlas=1 los vuelve a encender). Si el navegador no guarda nada, quedan encendidos.
 */
export function atlasEncendido(): boolean {
  try {
    const q = new URLSearchParams(window.location.search).get('atlas');
    if (q === '0') window.sessionStorage.setItem('xolotli_atlas', '0');
    if (q === '1') window.sessionStorage.removeItem('xolotli_atlas');
    return window.sessionStorage.getItem('xolotli_atlas') !== '0';
  } catch {
    return true;
  }
}

/** ¿Este sitio tiene mapas del piloto? */
export function tieneAtlas(siteId?: string | null): boolean {
  return !!siteId && Object.prototype.hasOwnProperty.call(ATLAS_ARCHIVOS, siteId.toLowerCase());
}

/** Archivos de mapas de un sitio para la descarga sin internet (vacío si están apagados o el sitio no tiene). */
export function archivosAtlas(siteId?: string | null): string[] {
  if (!tieneAtlas(siteId) || !atlasEncendido()) return [];
  return ATLAS_ARCHIVOS[(siteId as string).toLowerCase()].map((f) => `atlas/${f}`);
}
