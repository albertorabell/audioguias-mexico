// Un MP3 que se pausó antes de empezar no es un MP3 que falló.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { esInterrupcion, motivoDelFallo } from '../../src/utils/audioFallos.js';

test('pausar antes de que suene, o que el teléfono no deje arrancar, no cuenta como fallo', () => {
  assert.equal(esInterrupcion({ name: 'AbortError' }), true);
  assert.equal(esInterrupcion({ name: 'NotAllowedError' }), true);
  assert.equal(esInterrupcion({ name: 'NotSupportedError' }), false);
  assert.equal(esInterrupcion(undefined), false);
});

test('el motivo del fallo cabe en el contador del servidor', () => {
  for (const m of [motivoDelFallo({ enLinea: false }), motivoDelFallo({ enLinea: true }), motivoDelFallo({ enLinea: true, codigo: 2 }), motivoDelFallo({ enLinea: true, codigo: 4 })]) assert.match(m, /^[a-z0-9_-]{1,20}$/i);
  assert.equal(motivoDelFallo({ enLinea: false, codigo: 2 }), 'voz_sin_internet');
  assert.equal(motivoDelFallo({ enLinea: true, codigo: 4 }), 'voz_error_4');
});
