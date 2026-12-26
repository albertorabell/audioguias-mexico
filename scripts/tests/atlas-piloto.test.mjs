// Piloto de mapas (ChatGPT): apagado por defecto, solo 3 sitios, sin tocar acceso ni audio.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const mapa = fs.readFileSync(new URL('../../src/components/MapScreen.tsx', import.meta.url), 'utf8');
const vite = fs.readFileSync(new URL('../../vite.config.ts', import.meta.url), 'utf8');
const util = fs.readFileSync(new URL('../../src/utils/atlasPiloto.ts', import.meta.url), 'utf8');
const museo = fs.readFileSync(new URL('../../src/components/MuseumScreen.tsx', import.meta.url), 'utf8');
test('los mapas están encendidos por defecto, con interruptor ?atlas=0, y solo en sitios con mapas', () => {
  assert.match(util, /get\('atlas'\)/);
  assert.match(util, /xolotli_atlas'\) !== '0'/);
  assert.match(util, /catch \{\n    return true;/);
  assert.match(mapa, /tieneAtlas\(siteId\)/);
  assert.match(mapa, /: vistaActual\}/);
});
test('la descarga sin internet incluye los mapas mientras estén encendidos', () => {
  assert.match(museo, /\.\.\.archivosAtlas\(site\.id\)/);
  assert.match(util, /!atlasEncendido\(\)\) return \[\]/);
  assert.match(vite, /\/atlas\\\/\[\^\/\]\+\\\.\(json\|svg\|webp\)/);
  assert.match(vite, /atlas\/\[\^\/\]\+|cacheName: 'mna-offline-tour-v1',\n\s+matchOptions/);
});
test('el piloto no reproduce audio ni decide accesos', () => {
  for (const f of ['AtlasPiloto.tsx', 'visor.mjs']) {
    const t = fs.readFileSync(new URL('../../src/components/atlas/' + f, import.meta.url), 'utf8');
    assert.doesNotMatch(t, /\.play\(|new Audio|geolocation|eval\(|new Function/);
  }
});
test('los mapas del piloto no entran al guardado sin internet', () => {
  assert.match(vite, /globIgnores: \['panel\.html', 'atlas\/\*\*'/);
});
test('los 16 sitios tienen paquete y su lista de archivos coincide con public/atlas', async () => {
  const ts = fs.readFileSync(new URL('../../src/config/atlasArchivos.ts', import.meta.url), 'utf8');
  const mapaArchivos = JSON.parse(ts.slice(ts.indexOf('= {') + 2, ts.lastIndexOf('}') + 1));
  assert.equal(Object.keys(mapaArchivos).length, 16);
  for (const [s, lista] of Object.entries(mapaArchivos)) {
    const d = JSON.parse(fs.readFileSync(new URL(`../../public/atlas/${s}.json`, import.meta.url), 'utf8'));
    const esperado = new Set([s + '.json', s + '.webp', 'logo.svg', ...Object.values(d.sites[s].layers).map((l) => l[0])]);
    assert.deepEqual(new Set(lista), esperado, s);
    for (const f of lista) assert.ok(fs.existsSync(new URL('../../public/atlas/' + f, import.meta.url)), f);
  }
});
test('la ficha del mapa no enseña datos internos al turista', async () => {
  const visor = fs.readFileSync(new URL('../../src/components/atlas/visor.mjs', import.meta.url), 'utf8');
  assert.doesNotMatch(visor, /Δ|OSM ↗|data-old|9b7a04dc/);
  const { translations } = await import('../../src/components/atlas/visor.mjs');
  for (const [k, v] of Object.entries(translations)) {
    assert.equal(v.split('|').length, 7, `${k}: faltan idiomas`);
    // La mención a OpenStreetMap vive solo en los créditos (la pide su licencia)
    assert.doesNotMatch(v, /\bOSM\b|por confirmar|unverified|ungeprüft/i, k);
  }
  assert.match(visor, /© OpenStreetMap contributors · ODbL/);
});
test('«Siguiente» en el mapa avanza por el recorrido en curso', () => {
  const visor = fs.readFileSync(new URL('../../src/components/atlas/visor.mjs', import.meta.url), 'utf8');
  assert.match(visor, /next=order\[k\+1\]/);
  assert.match(mapa, /routeIds=\{rutaEnCurso\}/);
  assert.match(mapa, /rutaEnCurso = useMemo\(\(\) => \(tour \? routeIds : \[\]\)/);
});
