// Piloto de mapas (ChatGPT): apagado por defecto, solo 3 sitios, sin tocar acceso ni audio.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const mapa = fs.readFileSync(new URL('../../src/components/MapScreen.tsx', import.meta.url), 'utf8');
const vite = fs.readFileSync(new URL('../../vite.config.ts', import.meta.url), 'utf8');
test('el piloto está apagado salvo con ?atlas=1 y solo en 3 sitios', () => {
  assert.match(mapa, /get\('atlas'\)/);
  assert.match(mapa, /SITIOS_PILOTO_ATLAS = \['mna', 'chalcatzingo', 'uxmal'\]/);
  assert.match(mapa, /: vistaActual\}/);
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
test('cada paquete del piloto trae sus planos', () => {
  for (const s of ['mna', 'chalcatzingo', 'uxmal']) {
    const d = JSON.parse(fs.readFileSync(new URL(`../../public/atlas/${s}.json`, import.meta.url), 'utf8'));
    for (const [file] of Object.values(d.sites[s].layers)) assert.ok(fs.existsSync(new URL('../../public/atlas/' + file, import.meta.url)), file);
    assert.ok(fs.existsSync(new URL(`../../public/atlas/${s}.webp`, import.meta.url)));
  }
});
