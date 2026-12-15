import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const leer = (r) => readFileSync(new URL(`../../${r}`, import.meta.url), 'utf8');

test('la parada solo detiene el audio si no se va al mapa', () => {
  const s = leer('src/components/PieceDetail.tsx');
  assert.match(s, /if \(!consumeKeepAudio\(\)\) ttsPlayer\.stop\(\)/);
  assert.match(s, /keepAudioOnLeave\(\);\s*onOpenMap\(\)/);
});

test('el mini reproductor se muestra junto a las pestañas y tiene pausa, volver a la parada y cerrar', () => {
  const app = leer('src/App.tsx');
  assert.match(app, /showTabBar && <MiniReproductor/);
  const m = leer('src/components/MiniReproductor.tsx');
  for (const id of ['btn-mini-play', 'btn-mini-abrir', 'btn-mini-cerrar']) assert.ok(m.includes(id), id);
});

test('textos del mini reproductor en las 7 lenguas', () => {
  const r = leer('src/i18n/reproductor.ts');
  assert.equal((r.match(/mini: '/g) || []).length, 7);
  assert.equal((r.match(/cerrar: '/g) || []).length, 7);
});
