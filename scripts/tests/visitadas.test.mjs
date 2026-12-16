import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const src = readFileSync(new URL('../../src/utils/visitadas.ts', import.meta.url), 'utf8');

test('las paradas visitadas solo se guardan en el teléfono y no se mandan a ningún lado', () => {
  assert.match(src, /localStorage/);
  assert.doesNotMatch(src, /fetch\(|track\(|sendBeacon/);
});

test('hay palomita en las 7 lenguas', () => {
  const p = readFileSync(new URL('../../src/i18n/portada.ts', import.meta.url), 'utf8');
  assert.equal((p.match(/paradaVisitada: "/g) || []).length, 7);
});
