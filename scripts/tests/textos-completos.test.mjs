// Lo que no está traducido en la pantalla se muestra en español. Esta prueba avisa ANTES de publicar: el 23-dic-2026 el botón
// «Empezar ruta» y 13 textos más salían en español en polaco, alemán, portugués e italiano.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

// Palabras que de verdad se escriben igual que en español en ese idioma
const IGUALES = {
  fr: ['paywall.remaining'],
  pl: ['common.roomWord'],
  de: ['piece.photoBy'],
  // El portugués comparte muchas
  pt: ['common.roomWord', 'common.languageNames.it', 'chrome.bottomNav.prev', 'chrome.bottomNav.stopOf', 'chrome.bottomNav.finish', 'chrome.dock.rooms', 'chrome.dock.map', 'chrome.dock.search', 'chrome.theme.sun', 'home.explore', 'search.view', 'tour.rooms', 'tour.timeSub', 'piece.stopOf', 'piece.photoBy', 'piece.foundCount', 'piece.specLabels.period', 'piece.specLabels.culture', 'media.zoomIn', 'paywall.copy', 'paywall.promo.placeholder', 'paywall.promo.apply', 'paywall.recover.send', 'paywall.verifying', 'ui.tabs.map', 'ui.tabs.search', 'ui.museum.rooms', 'ui.piece.full', 'ui.piece.again', 'ui.piece.prev', 'ui.piece.position', 'ui.piece.stopPosition', 'ui.piece.foundOf', 'ui.piece.specsTitle', 'ui.routes.progress', 'ui.routes.continue', 'ui.routes.end', 'ui.routes.groupTema', 'ui.map.liveTab', 'ui.map.schemeTab', 'ui.map.openStop', 'ui.map.entrance', 'ui.search.rooms', 'intro.back', 'intro.stepOf'],
  ja: [],
  it: ['common.free', 'common.roomWord', 'common.languageNames.it', 'piece.photoBy', 'piece.specLabels.culture', 'wizard.paceFull.label', 'ui.free', 'ui.tabs.museum', 'ui.piece.full', 'ui.piece.pause'],
};

test('ningún texto de la app se queda en español en los otros siete idiomas', async () => {
  const entrada = fileURLToPath(new URL('../../src/i18n/index.ts', import.meta.url));
  const r = await build({ entryPoints: [entrada], bundle: true, write: false, format: 'esm', platform: 'node', define: { 'import.meta.env': '{}' }, logLevel: 'error' });
  const { getStrings } = await import(`data:text/javascript;base64,${Buffer.from(r.outputFiles[0].text).toString('base64')}`);
  const txt = (v) => (typeof v === 'function' ? String(v) : JSON.stringify(v));
  const es = getStrings('es', 'museum');
  const en = getStrings('en', 'museum');
  for (const [lang, permitidas] of Object.entries(IGUALES)) {
    const faltan = [];
    const recorrer = (a, b, c, ruta) => {
      for (const k of Object.keys(a)) {
        if (a[k] && typeof a[k] === 'object' && !Array.isArray(a[k])) recorrer(a[k], b[k], c[k], `${ruta}${k}.`);
        else if (txt(a[k]) === txt(b[k]) && txt(a[k]) !== txt(c[k])) {
          if (!permitidas.includes(ruta + k)) faltan.push(ruta + k);
        }
      }
    };
    recorrer(es, getStrings(lang, 'museum'), en, '');
    assert.deepEqual(faltan, [], `${lang}: textos que saldrían en español`);
  }
});
