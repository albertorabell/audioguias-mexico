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

const en = JSON.parse(fs.readFileSync(new URL('../../contenido/calendario/en.json', import.meta.url), 'utf-8'));
const versiones = { es: datos, en };

test('calendario: el inglés tiene las mismas fechas que el español', () => {
  for (const lista of ['eventos', 'temporadas', 'destacados']) {
    const fechas = (v) => v[lista].map((e) => [e.id, e.inicio, e.fin, e.region, e.confirmado, e.etiquetas]);
    assert.deepEqual(fechas(en), fechas(datos));
  }
});

test('calendario: cada página trae todas las fechas escritas, carga su archivo y enlaza el otro idioma', () => {
  for (const [lang, ruta, nota] of [['es', '/guias/calendario-de-eventos-en-mexico/', 'No es Halloween'], ['en', '/en/guides/mexico-events-calendar/', 'Not Halloween']]) {
    const { html, url } = armarCalendario(versiones, lang, (id) => (id === 'TEOTIHUACAN' ? { nombre: 'Teotihuacán', url: '/guias/x/' } : null));
    assert.equal(url, `https://xolotli.com${ruta}`);
    assert.equal((html.match(/<article class="ev"/g) || []).length, datos.eventos.length + datos.temporadas.length);
    assert.ok(html.includes('<script src="/calendario.js" defer></script>'));
    assert.ok(html.includes(nota));
    assert.ok(html.includes('href="/guias/x/"'));
    assert.ok(html.includes(`hreflang="${lang === 'es' ? 'en' : 'es'}"`));
    assert.ok(!html.includes('[V]'));
  }
});
