import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { leerGuiaDestino, mdEnHtml, armarGuiaDestino, direccionDestino, armarHub, HUBS, IDIOMAS } from '../seo-lib.mjs';

const md = `---
slug: guia-prueba
titulo: Guía de prueba
descripcion: Una descripción corta.
h1: Guía práctica de prueba
lead: Lo que necesitas saber.
revisado: Revisado en diciembre de 2026.
---

## Lo esencial

1. Uno con **negritas**.
2. Dos con <script>.

### Subtítulo

Un párrafo
en dos líneas con [un enlace](https://ejemplo.com) y \\*765.

## Barrios

| Barrio | Guía |
|---|---|
| Centro | {{guia:CENTRO_HISTORICO}} |
| Roma | |

## Otra sección

- a
- b
`;

test('guía de destino: lee la cabecera y exige los campos básicos', () => {
  const g = leerGuiaDestino(md);
  assert.equal(g.meta.slug, 'guia-prueba');
  assert.equal(g.meta.h1, 'Guía práctica de prueba');
  assert.ok(g.cuerpo.startsWith('## Lo esencial'));
  assert.throws(() => leerGuiaDestino('sin cabecera'));
  assert.throws(() => leerGuiaDestino('---\nslug: x\n---\nhola'));
});

test('guía de destino: Markdown sencillo a HTML, escapado y con índice', () => {
  const enlaceGuia = (id) => (id === 'CENTRO_HISTORICO' ? { nombre: 'Centro Histórico', url: '/guias/centro/' } : null);
  const { html, indice } = mdEnHtml(leerGuiaDestino(md).cuerpo, { enlaceGuia });
  assert.deepEqual(indice.map((h) => h.id), ['lo-esencial', 'barrios', 'otra-seccion']);
  assert.match(html, /<h2 id="lo-esencial">Lo esencial<\/h2>/);
  assert.match(html, /<ol>\n<li>Uno con <strong>negritas<\/strong>.<\/li>/);
  assert.match(html, /&lt;script&gt;/);
  assert.doesNotMatch(html, /<script>/);
  assert.match(html, /<h3>Subtítulo<\/h3>/);
  assert.match(html, /<p>Un párrafo en dos líneas con <a href="https:\/\/ejemplo.com">un enlace<\/a> y &#42;765.<\/p>/);
  assert.match(html, /<th scope="col">Barrio<\/th>/);
  assert.match(html, /<td><a href="\/guias\/centro\/">Centro Histórico<\/a><\/td>/);
  assert.match(html, /<tr><td>Roma<\/td><td><\/td><\/tr>/);
  assert.doesNotMatch(html, /---/);
  assert.match(html, /<ul>\n<li>a<\/li>\n<li>b<\/li>\n<\/ul>/);
});

test('guía de destino: página con canónica, hreflang de las versiones, índice y datos estructurados', () => {
  const es = leerGuiaDestino(md);
  const en = leerGuiaDestino(md.replace('slug: guia-prueba', 'slug: test-guide').replace('h1: Guía práctica de prueba', 'h1: Practical test guide'));
  const r = armarGuiaDestino({ lang: 'en', versiones: { es, en }, enlaceGuia: () => null, hub: { nombre: 'What to see', url: '/en/guides/what-to-see/' } });
  assert.equal(r.url, 'https://xolotli.com/en/guides/test-guide/');
  assert.equal(direccionDestino(es.meta, 'es'), '/guias/guia-prueba/');
  assert.match(r.html, /<html lang="en">/);
  assert.match(r.html, /<link rel="canonical" href="https:\/\/xolotli.com\/en\/guides\/test-guide\/">/);
  assert.match(r.html, /hreflang="es" href="https:\/\/xolotli.com\/guias\/guia-prueba\/"/);
  assert.match(r.html, /hreflang="x-default" href="https:\/\/xolotli.com\/guias\/guia-prueba\/"/);
  assert.match(r.html, /<nav class="indice"[^>]*><strong>In this guide<\/strong>/);
  assert.match(r.html, /"@type":"Article"/);
  assert.match(r.html, /"@type":"BreadcrumbList"/);
  assert.match(r.html, /href="\/en\/guides\/what-to-see\/"/);
  // Sin enlace de audioguía: la celda queda vacía, no con la marca
  assert.doesNotMatch(r.html, /\{\{guia:/);
});

test('página agrupada: enlaza la guía de destino si existe', () => {
  const entradas = [{ nombre: 'A', url: '/guias/a/', lead: '' }, { nombre: 'B', url: '/guias/b/', lead: '' }];
  const r = armarHub({ hub: HUBS.cdmx, lang: 'es', entradas, guia: { nombre: 'Guía práctica', url: '/guias/guia/' } });
  assert.match(r.html, /<a href="\/guias\/guia\/"><strong>Guía práctica<\/strong><\/a>: aeropuerto/);
  const sin = armarHub({ hub: HUBS.cdmx, lang: 'es', entradas });
  assert.doesNotMatch(sin.html, /\/guias\/guia\//);
});

test('guías de destino reales: cada idioma tiene cabecera completa, título corto y las mismas secciones', () => {
  const dir = path.resolve('contenido/destinos');
  for (const d of fs.readdirSync(dir)) {
    const versiones = {};
    for (const l of IDIOMAS) {
      const f = path.join(dir, d, `${l}.md`);
      if (fs.existsSync(f)) versiones[l] = leerGuiaDestino(fs.readFileSync(f, 'utf-8'));
    }
    assert.ok(versiones.es, `${d}: falta es.md`);
    const nEs = mdEnHtml(versiones.es.cuerpo).indice.length;
    const slugs = new Set();
    for (const [l, v] of Object.entries(versiones)) {
      assert.ok(v.meta.titulo.length <= 60, `${d}/${l}: título de ${v.meta.titulo.length} caracteres`);
      assert.ok(!slugs.has(v.meta.slug), `${d}/${l}: slug repetido`);
      slugs.add(v.meta.slug);
      assert.equal(mdEnHtml(v.cuerpo).indice.length, nEs, `${d}/${l}: número de secciones distinto del español`);
      assert.doesNotMatch(v.cuerpo, /\[V\]|\[ALBERTO\]/, `${d}/${l}: quedan marcas de revisión`);
      const guias = [...v.cuerpo.matchAll(/\{\{guia:([A-Z_]+)\}\}/g)].map((m) => m[1]).join(',');
      const guiasEs = [...versiones.es.cuerpo.matchAll(/\{\{guia:([A-Z_]+)\}\}/g)].map((m) => m[1]).join(',');
      assert.equal(guias, guiasEs, `${d}/${l}: enlaces a audioguías distintos del español`);
      const r = mdEnHtml(v.cuerpo);
      const rEs = mdEnHtml(versiones.es.cuerpo);
      assert.equal(r.glosario.size, rEs.glosario.size, `${d}/${l}: el glosario no tiene los mismos términos que el español`);
      assert.deepEqual([...r.glosario.keys()].filter((k) => !r.usados.has(k)), [], `${d}/${l}: términos del glosario que no se usan`);
    }
  }
});

test('glosario: [[término]] se vuelve una ventanita con su definición y el glosario no se muestra', () => {
  const texto = `## Desayuno

Un [[atole]] con [[Tamales|tamal]] y un [[Atole]] más.

| Plato | Qué es |
|---|---|
| Uno | [[atole]] |

## @glosario

- atole: Bebida caliente de maíz.
- tamal = Tamal verde: Masa de maíz cocida al vapor.
`;
  const { html, indice, usados } = mdEnHtml(texto);
  assert.deepEqual(indice.map((h) => h.id), ['desayuno']);
  assert.doesNotMatch(html, /glosario/);
  assert.equal((html.match(/class="term"/g) || []).length, 4);
  assert.match(html, /<button type="button" class="term-btn" aria-expanded="false" aria-describedby="def-1">atole<\/button><span class="term-def" role="tooltip" id="def-1"><strong>Atole<\/strong>Bebida caliente de maíz.<\/span>/);
  assert.match(html, />Tamales<\/button><span class="term-def" role="tooltip" id="def-2"><strong>Tamal verde<\/strong>/);
  assert.deepEqual([...usados].sort(), ['atole', 'tamal']);
  assert.throws(() => mdEnHtml('Un [[pulque]].\n\n## @glosario\n\n- atole: Bebida.'), /pulque/);
  assert.throws(() => mdEnHtml('Hola.\n\n## @glosario\n\n- atole: Uno.\n- Atole: Dos.'), /repetido/);
  // En los títulos el término queda como texto
  const t = mdEnHtml('## El [[atole]]\n\nHola.\n\n## @glosario\n\n- atole: Bebida.');
  assert.match(t.html, /<h2 id="el-atole">El atole<\/h2>/);
});

test('glosario: la página carga el script de las ventanitas solo si hay términos', () => {
  const base = '---\nslug: g\ntitulo: T\ndescripcion: D\nh1: H\n---\n';
  const con = armarGuiaDestino({ lang: 'es', versiones: { es: leerGuiaDestino(`${base}Un [[atole]].\n\n## @glosario\n\n- atole: Bebida.`) }, enlaceGuia: () => null });
  const sin = armarGuiaDestino({ lang: 'es', versiones: { es: leerGuiaDestino(`${base}Sin términos.`) }, enlaceGuia: () => null });
  assert.match(con.html, /<script src="\/guias-terminos.js" defer><\/script>/);
  assert.doesNotMatch(sin.html, /guias-terminos/);
});

test('página agrupada: enlaza varias guías del mismo destino, cada una con su resumen', () => {
  const entradas = [{ nombre: 'A', url: '/guias/a/', lead: '' }, { nombre: 'B', url: '/guias/b/', lead: '' }];
  const r = armarHub({ hub: HUBS.cdmx, lang: 'es', entradas, guias: [{ nombre: 'Práctica', url: '/guias/p/' }, { nombre: 'Comer', url: '/guias/c/', resumen: 'qué se come.' }] });
  assert.match(r.html, /<strong>Práctica<\/strong><\/a>: aeropuerto/);
  assert.match(r.html, /<strong>Comer<\/strong><\/a>: qué se come\./);
});
