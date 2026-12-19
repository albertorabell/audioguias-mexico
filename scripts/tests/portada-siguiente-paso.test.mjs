// Portada: al terminar la muestra de 30 s se ofrece el siguiente paso, los sitios siempre gratis lo dicen y el regalo del camino va arriba.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const leer = (f) => readFileSync(new URL(`../../${f}`, import.meta.url), 'utf8');
const home = leer('src/components/Home.tsx');
const muestra = leer('src/components/MuestraBoton.tsx');
const portada = leer('src/i18n/portada.ts');

test('al terminar la muestra salen «Continuar con la Piedra del Sol» y «Explorar el museo»', () => {
  assert.match(muestra, /addEventListener\('ended', \(\) => \{\s*setSonando\(false\);\s*setTermino\(true\);/);
  assert.match(muestra, /termino && \(onContinuar \|\| onExplorar\)/);
  assert.match(muestra, /t\.muestraContinuar/);
  assert.match(muestra, /t\.muestraExplorar/);
  // Nada suena solo: volver a oír la muestra exige otro toque
  assert.doesNotMatch(muestra, /autoplay|\.play\(\)\s*;\s*\n\s*setTermino/);
  assert.match(home, /onSelectPiece\(mnaSite, 'mna_s06_piedra_sol'\)/);
  assert.match(home, /onSelectSite\(mnaSite\)/);
});

test('los sitios gratis llevan la insignia «Gratis» en su tarjeta', () => {
  assert.match(home, /rawSite\.access === 'free'[^\n]*t\.gratisSolo/);
});

test('el audio de regalo para el camino a Teotihuacán va antes de la lista de sitios, una sola vez', () => {
  const regalo = home.indexOf("onSelectPiece(teo, 'teo_de_camino')");
  assert.ok(regalo > 0 && regalo === home.lastIndexOf("onSelectPiece(teo, 'teo_de_camino')"));
  assert.ok(regalo < home.indexOf('{grupos.map((g) =>'));
});

test('las tres etiquetas nuevas existen en las 7 lenguas', () => {
  for (const k of ['gratisSolo', 'muestraContinuar', 'muestraExplorar']) assert.equal((portada.match(new RegExp(`  ${k}: '`, 'g')) || []).length, 7, k);
});
