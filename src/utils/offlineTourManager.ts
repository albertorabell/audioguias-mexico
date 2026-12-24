/**
 * Utility for downloading and caching full tour assets (JSONs & Images)
 * into CacheStorage for guaranteed offline navigation inside the museum.
 */

import { getStrings } from '../i18n';
import { getCurrentLanguage } from '../i18n/runtime';

export interface OfflineProgress {
  status: 'idle' | 'downloading' | 'completed' | 'error';
  progressPercent: number;
  cachedCount: number;
  totalCount: number;
  currentLabel: string;
  errorMessage?: string;
}

// OJO: el mismo nombre se usa en vite.config.ts (ruta de los MP3). Si lo cambias aquí, cámbialo allá.
export const CACHE_NAME = 'mna-offline-tour-v1';
// Las descargas de todos los sitios comparten un mismo caché (de ahí lo lee el modo sin conexión de los MP3), pero cada sitio lleva su
// propia marca de «listo»: bajar Teotihuacán no desmarca al Museo de Antropología, ni borrar uno borra los audios de otro.
const LOCAL_STORAGE_OFFLINE_KEY = 'mna_tour_offline_ready';
const claveSitio = (siteId: string) => `${LOCAL_STORAGE_OFFLINE_KEY}:${String(siteId || 'mna').toLowerCase()}`;

/** Huellas ya descargadas de un sitio. La marca de antes (una sola, sin sitio) se lee como del Museo de Antropología. */
export function leerMarcas(siteId: string): string[] {
  try {
    const sitio = String(siteId || 'mna').toLowerCase();
    const raw = localStorage.getItem(claveSitio(sitio));
    const lista: string[] = raw ? JSON.parse(raw) : [];
    const vieja = sitio === 'mna' ? localStorage.getItem(LOCAL_STORAGE_OFFLINE_KEY) : null;
    return vieja && !lista.includes(vieja) ? [...lista, vieja] : lista;
  } catch {
    return [];
  }
}
function guardarMarcas(siteId: string, marcas: string[]) {
  try {
    const sitio = String(siteId || 'mna').toLowerCase();
    if (sitio === 'mna') localStorage.removeItem(LOCAL_STORAGE_OFFLINE_KEY);
    if (marcas.length) localStorage.setItem(claveSitio(sitio), JSON.stringify(marcas.slice(-6)));
    else localStorage.removeItem(claveSitio(sitio));
  } catch {
    /* sin almacenamiento local: no se puede marcar, se vuelve a comprobar archivo por archivo */
  }
}

/** Huella corta de una lista de direcciones (para saber si lo guardado sigue completo). */
export function offlineSignature(urls: string[]): string {
  let h = 5381;
  for (const u of [...urls].sort()) for (let i = 0; i < u.length; i++) h = ((h << 5) + h + u.charCodeAt(i)) | 0;
  return `${urls.length}-${(h >>> 0).toString(36)}`;
}

/**
 * true si ya se guardó esta misma lista (misma huella). Sin huella basta con que haya algo guardado.
 * Con `urls` además se revisa archivo por archivo: el navegador puede borrar parte de lo guardado cuando falta espacio,
 * y entonces no se debe decir «listo para usar sin internet» (al volver a descargar solo se baja lo que falta).
 */
export async function checkIsTourCached(signature?: string, urls?: string[], siteId = 'mna'): Promise<boolean> {
  try {
    const marcas = leerMarcas(siteId);
    if (!marcas.length) return false;
    if (signature && !marcas.includes(signature)) return false;
    if (!('caches' in window)) return false;
    if (!(await caches.has(CACHE_NAME))) return false;
    if (!urls?.length) return true;
    const cache = await caches.open(CACHE_NAME);
    for (const u of new Set(urls.filter(Boolean))) {
      if (!(await cache.match(u))) {
        if (signature) guardarMarcas(siteId, marcas.filter((m) => m !== signature));
        return false;
      }
    }
    return true;
  } catch {
    return false;
  }
}

/**
 * Borra lo descargado de UN sitio: sus archivos (`urls`) y su marca. Los de otros sitios se quedan.
 * Sin `urls` (uso antiguo) se vacía todo el caché.
 */
export async function clearOfflineTourCache(siteId = 'mna', urls?: string[], signature?: string): Promise<void> {
  try {
    if ('caches' in window) {
      if (urls?.length) {
        const cache = await caches.open(CACHE_NAME);
        for (const u of new Set(urls.filter(Boolean))) await cache.delete(u, { ignoreSearch: true });
      } else {
        await caches.delete(CACHE_NAME);
      }
    }
    guardarMarcas(siteId, urls?.length && signature ? leerMarcas(siteId).filter((m) => m !== signature) : []);
  } catch (err) {
    console.warn('[OfflineTour] Error clearing cache:', err);
  }
}

export async function downloadTourOffline(
  urlsToCache: string[],
  onProgress?: (p: OfflineProgress) => void,
  signature = 'true',
  refrescarTodo = false,
  siteId = 'mna'
): Promise<boolean> {
  const t = getStrings(getCurrentLanguage()).offline;
  if (!('caches' in window)) {
    onProgress?.({
      status: 'error',
      progressPercent: 0,
      cachedCount: 0,
      totalCount: urlsToCache.length,
      currentLabel: t.unsupportedLabel,
      errorMessage: t.unsupportedMessage,
    });
    return false;
  }

  const uniqueUrls = Array.from(new Set(urlsToCache.filter(Boolean)));
  const total = uniqueUrls.length;
  let cached = 0;
  const failed: string[] = [];

  onProgress?.({
    status: 'downloading',
    progressPercent: 0,
    cachedCount: 0,
    totalCount: total,
    currentLabel: t.starting,
  });

  try {
    const cache = await caches.open(CACHE_NAME);

    for (let i = 0; i < total; i++) {
      const url = uniqueUrls[i];
      const filename = url.split('/').pop()?.split('?')[0] || `item-${i}`;

      onProgress?.({
        status: 'downloading',
        progressPercent: Math.round((i / total) * 100),
        cachedCount: cached,
        totalCount: total,
        currentLabel: t.downloadingFile(filename),
      });

      try {
        // Los archivos que ya están guardados (fotos, audios) no se bajan otra vez al reintentar; los datos (.json) sí, por si cambiaron.
        if (!refrescarTodo && !/\.json(\?|$)/i.test(url) && (await cache.match(url))) {
          cached++;
          continue;
        }
        // Use no-cors fallback if cors fails for external image CDNs
        // Descargar no es escuchar: los audios de pago se piden con d=1 para que el servidor no empiece a contar los días del pase.
        // Se guardan con la dirección de siempre (sin d=1), que es la que usa el reproductor.
        const pedir = /\/audio\/pago\//.test(url) ? `${url}${url.includes('?') ? '&' : '?'}d=1` : url;
        const response = await fetch(pedir, { mode: 'cors' }).catch(async () => {
          return await fetch(pedir, { mode: 'no-cors' });
        });

        if (response && (response.ok || response.type === 'opaque')) {
          await cache.put(url, response);
          cached++;
        } else {
          failed.push(url);
        }
      } catch (e) {
        failed.push(url);
        console.warn(`[OfflineTour] Could not cache asset ${url}:`, e);
      }
    }

    // Solo se marca como completo si TODO quedó guardado; si falta algo, se avisa y el botón vuelve a intentar solo lo que falta.
    if (failed.length > 0) {
      onProgress?.({
        status: 'error',
        progressPercent: Math.round((cached / total) * 100),
        cachedCount: cached,
        totalCount: total,
        currentLabel: t.errorLabel,
        errorMessage: `${t.failed} (${cached}/${total})`,
      });
      return false;
    }

    guardarMarcas(siteId, [...leerMarcas(siteId).filter((m) => m !== signature), signature]);

    onProgress?.({
      status: 'completed',
      progressPercent: 100,
      cachedCount: cached,
      totalCount: total,
      currentLabel: t.done,
    });

    return true;
  } catch (error: any) {
    console.error('[OfflineTour] Download failed:', error);
    onProgress?.({
      status: 'error',
      progressPercent: 0,
      cachedCount: cached,
      totalCount: total,
      currentLabel: t.errorLabel,
      errorMessage: error?.message || t.networkError,
    });
    return false;
  }
}
