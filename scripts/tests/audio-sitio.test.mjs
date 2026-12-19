// Cada llamada a resolvePieceAudio debe decir de qué sitio es la pieza.
// Si no, se asume el MNA y un pase de otro sitio (por ejemplo Teotihuacán) no encuentra su MP3 de pago.
// Se corre con:  node --test scripts/tests/audio-sitio.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SRC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../src');

function archivos(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    return e.isDirectory() ? archivos(p) : /\.(ts|tsx)$/.test(e.name) ? [p] : [];
  });
}

/** Argumentos de cada llamada (separados por comas del primer nivel). */
function llamadas(texto) {
  const salida = [];
  const re = /resolvePieceAudio\(/g;
  let m;
  while ((m = re.exec(texto))) {
    let i = re.lastIndex;
    let nivel = 1;
    let actual = '';
    const args = [];
    for (; i < texto.length && nivel > 0; i++) {
      const c = texto[i];
      if ('([{'.includes(c)) nivel++;
      else if (')]}'.includes(c)) nivel--;
      if (nivel === 0) break;
      if (c === ',' && nivel === 1) {
        args.push(actual.trim());
        actual = '';
      } else actual += c;
    }
    if (actual.trim()) args.push(actual.trim());
    salida.push(args);
  }
  return salida;
}

test('toda llamada a resolvePieceAudio pasa el sitio (4 argumentos)', () => {
  const malas = [];
  for (const f of archivos(SRC)) {
    if (f.endsWith('audioSource.ts')) continue; // aquí está la definición
    for (const args of llamadas(fs.readFileSync(f, 'utf-8'))) {
      if (args.length < 4) malas.push(`${path.relative(SRC, f)}: (${args.join(', ')})`);
    }
  }
  assert.deepEqual(malas, []);
});
