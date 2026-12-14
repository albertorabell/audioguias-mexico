// Revisa los datos del calendario de eventos y la página que se arma con ellos.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { armarCalendario, REGIONES } from '../calendario-lib.mjs';

const datos = JSON.parse(fs.readFileSync(new URL('../../contenido/calendario/es.json', import.meta.url), 'utf-8'));

test('calendario: fechas válidas, ids sin repetir y regiones conocidas', () => {
  const ids = datos.eventos.map((e) => e.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const e of [...datos.eventos, ...datos.temporadas, ...datos.destacados]) {
    assert.match(e.inicio, /^\d{4}-\d{2}-\d{2}$/);
    assert.ok(e.inicio <= e.fin, e.titulo);
    if (e.region) assert.ok(e.region === 'todo' || REGIONES[e.region], e.titulo);
  }
});

test('calendario: cada fecha destacada muestra al menos un evento', () => {
  for (const d of datos.destacados) assert.ok(datos.eventos.some((e) => e.inicio <= d.fin && e.fin >= d.inicio), d.titulo);
});

test('calendario: la página trae todas las fechas escritas y carga su archivo', () => {
  const { html, url } = armarCalendario(datos, (id) => (id === 'TEOTIHUACAN' ? { nombre: 'Teotihuacán', url: '/guias/x/' } : null));
  assert.equal(url, 'https://xolotli.com/guias/calendario-de-eventos-en-mexico/');
  assert.equal((html.match(/<article class="ev"/g) || []).length, datos.eventos.length + datos.temporadas.length);
  assert.ok(html.includes('<script src="/calendario.js" defer></script>'));
  assert.ok(html.includes('No es Halloween'));
  assert.ok(html.includes('href="/guias/x/"'));
  assert.ok(!html.includes('[V]'));
});
