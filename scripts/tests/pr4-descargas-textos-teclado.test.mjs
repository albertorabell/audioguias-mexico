// Descargas separadas por sitio, textos sin cifras que se desactualicen y ventanas de compra manejables con teclado.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const leer = (f) => readFileSync(new URL(`../../${f}`, import.meta.url), 'utf8');
const manager = leer('src/utils/offlineTourManager.ts');
const banner = leer('src/components/OfflineTourBanner.tsx');
const sites = JSON.parse(leer('public/data/sites.json'));

test('la marca de «descargado» es por sitio y no se pisan entre sí', () => {
  assert.match(manager, /const claveSitio = \(siteId: string\) => `\$\{LOCAL_STORAGE_OFFLINE_KEY\}:/);
  assert.match(manager, /checkIsTourCached\(signature\?: string, urls\?: string\[\], siteId = 'mna'\)/);
  assert.match(manager, /guardarMarcas\(siteId, \[\.\.\.leerMarcas\(siteId\)\.filter\(\(m\) => m !== signature\), signature\]\)/);
  // La marca de antes (sin sitio) se sigue leyendo como del Museo de Antropología
  assert.match(manager, /sitio === 'mna' \? localStorage\.getItem\(LOCAL_STORAGE_OFFLINE_KEY\)/);
});

test('borrar la descarga de un sitio solo borra sus archivos, no el caché de todos', () => {
  assert.match(manager, /for \(const u of new Set\(urls\.filter\(Boolean\)\)\) await cache\.delete\(u, \{ ignoreSearch: true \}\)/);
  assert.match(banner, /clearOfflineTourCache\(siteId, urls, signature\)/);
  assert.match(banner, /checkIsTourCached\(signature, urls, siteId\)/);
  assert.match(banner, /\}, signature, isCached, siteId\)/);
});

test('el nombre del caché no cambia (el modo sin conexión de los MP3 lo lee con ese nombre)', () => {
  assert.match(manager, /CACHE_NAME = 'mna-offline-tour-v1'/);
  assert.match(leer('vite.config.ts'), /cacheName: 'mna-offline-tour-v1'/);
});

test('ningún texto de Teotihuacán fija cuántas rutas hay', () => {
  const teo = sites.find((s) => s.id === 'TEOTIHUACAN');
  for (const [k, v] of Object.entries(teo)) {
    if (typeof v === 'string') assert.doesNotMatch(v, /dos rutas|two routes|deux parcours|dwie trasy|zwei Routen|duas rotas|due itinerari/i, k);
  }
});

test('el museo ya no presume «Top 10» sin fuente: su insignia cita al INAH', () => {
  const mna = sites.find((s) => s.id === 'MNA');
  for (const k of ['badge', 'badge_en', 'badge_fr', 'badge_pl', 'badge_de', 'badge_pt', 'badge_it']) {
    assert.doesNotMatch(mna[k], /top 10|10 mejores|10 best|10 najlepszych|10 besten|10 melhores|10 migliori|10 meilleurs/i, k);
    assert.match(mna[k], /INAH/, k);
  }
});

test('las ventanas de compra y de ruta atrapan el foco y se cierran con Escape', () => {
  const hook = leer('src/utils/useDialogA11y.ts');
  assert.match(hook, /e\.key === 'Escape'/);
  assert.match(hook, /e\.key !== 'Tab'/);
  assert.match(hook, /focusin/);
  assert.match(leer('src/components/PaywallModal.tsx'), /useDialogA11y\(dialogRef, isOpen, onClose\)/);
  assert.match(leer('src/components/RoutePreviewSheet.tsx'), /useDialogA11y\(dialogRef, true, onClose\)/);
});
