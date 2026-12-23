import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const html = fs.readFileSync('public/operadores/globos/index.html', 'utf8');
const js = fs.readFileSync('public/operadores/globos/demo.js', 'utf8');
const manifiesto = JSON.parse(fs.readFileSync('public/audio/manifest.json', 'utf8')).items;

test('demo de globos: no sale en Google ni reemplaza a la app sin internet', () => {
  assert.match(html, /<meta name="robots" content="noindex, nofollow">/);
  const vite = fs.readFileSync('vite.config.ts', 'utf8');
  assert.match(vite, /\^\\\/operadores\\\//);
  assert.match(vite, /'operadores\/\*\*'/);
});

test('demo de globos: cada audio que ofrece existe en los 7 idiomas', () => {
  const piezas = [...new Set([...html.matchAll(/data-audio="([^"]+)"/g)].map((m) => m[1]))];
  assert.deepEqual(piezas.sort(), ['teo_00_vistazo', 'teo_de_camino']);
  for (const idioma of ['es', 'en', 'fr', 'de', 'it', 'pt', 'pl']) {
    assert.match(js, new RegExp(`^    ${idioma}: \\[`, 'm'), `faltan textos en ${idioma}`);
    for (const p of piezas) assert.ok(manifiesto[idioma][p]?.corto, `${p} sin audio corto en ${idioma}`);
  }
});

test('demo de globos: nada suena solo, no manda datos y no trae precio sin aprobar', () => {
  assert.doesNotMatch(html, /autoplay/i);
  assert.doesNotMatch(js, /fetch\(|sendBeacon|localStorage|XMLHttpRequest/);
  assert.doesNotMatch(html, /\$\s?\d|MXN|USD/);
  assert.match(html, /nombre inventado/);
});
