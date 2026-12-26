// Lo que ve quien llega por PRIMERA vez (sin la app guardada en el teléfono). Estas fallas pasaron inadvertidas un mes porque
// quien ya tiene la app guardada no las ve, y las demás pruebas corren fuera de Cloudflare.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { idiomaDelTelefono } from '../../src/utils/idiomaTelefono.js';
import { codigoDePase } from '../../src/utils/codigoPase.js';
import { direccionSinWww } from '../../src/utils/dominio.js';
import { construirFichas, filasAObjetos } from '../ficha-lib.mjs';

const leer = (ruta) => readFileSync(new URL(`../../${ruta}`, import.meta.url), 'utf8');
const SIETE = ['es', 'en', 'fr', 'pl', 'de', 'pt', 'it'];

test('_redirects: ninguna regla apunta a un .html (Cloudflare lo cambia por una redirección y se pierde el enlace)', () => {
  const reglas = leer('public/_redirects').split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#')).map((l) => l.split(/\s+/));
  assert.ok(reglas.length >= 2);
  for (const [origen, destino, codigo] of reglas) {
    assert.ok(!/\.html$/.test(destino), `${origen} → ${destino}`);
    assert.ok(origen.startsWith('/'), `Cloudflare Pages ignora las reglas con dominio: ${origen}`);
    assert.equal(codigo, '200');
  }
  assert.deepEqual(reglas.map((r) => r[0]), ['/sitio/*', '/h/*', '/con/*']);
});

test('idioma de la primera visita: el del teléfono; si no lo tenemos, inglés; los buscadores ven español', () => {
  assert.equal(idiomaDelTelefono(['en-US', 'es-MX'], 'Mozilla/5.0 (iPhone)', SIETE), 'en');
  assert.equal(idiomaDelTelefono(['es-MX', 'en'], 'Mozilla/5.0 (iPhone)', SIETE), 'es');
  assert.equal(idiomaDelTelefono(['pt-BR'], '', SIETE), 'pt');
  assert.equal(idiomaDelTelefono(['nl-NL', 'de'], '', SIETE), 'de');
  assert.equal(idiomaDelTelefono(['ja-JP'], '', SIETE), 'en');
  assert.equal(idiomaDelTelefono([], '', SIETE), 'es');
  assert.equal(idiomaDelTelefono(['en-US'], 'Mozilla/5.0 (compatible; Googlebot/2.1)', SIETE), 'es');
  assert.match(leer('src/i18n/languages.ts'), /AUTO_DETECT_LANGUAGE = true/);
});

test('?idioma= también vale en la portada, sin sitio en la dirección', () => {
  const app = leer('src/App.tsx');
  assert.ok(app.indexOf("searchParams.get('idioma')") < app.indexOf('if (!pedido) return;'), 'el idioma se lee antes de salir por falta de sitio');
});

test('QR del segundo teléfono: el código con guion (como lo entrega el servidor) se acepta', () => {
  assert.equal(codigoDePase('SM93-89AR'), 'SM93-89AR');
  assert.equal(codigoDePase('sm9389ar'), 'SM93-89AR');
  assert.equal(codigoDePase(' SM93 89AR '), 'SM93-89AR');
  assert.equal(codigoDePase('SM93–89AR'), 'SM93-89AR');
  for (const malo of ['', null, 'SM93-89A', 'SM93-89ARX', '<b>12345</b>']) assert.equal(codigoDePase(malo), null);
});

test('las notas de horarios y entradas usan en la pantalla el mismo nombre con que se publican', () => {
  const { visitas } = construirFichas([{ site_id: 'mna' }], {
    ENTRADAS: filasAObjetos([['site_id', 'tipo', 'precio_mxn', 'nota', 'nota_en', 'verificado_el', 'fuente'], ['mna', 'gratis', '0', 'Menores de 13 años.', 'Children under 13.', '2026-12-01', 'x']]),
  }, new Date('2026-12-20T12:00:00Z'));
  const [p] = visitas.mna.prices;
  assert.equal(p.nota_en, 'Children under 13.');
  const pantalla = leer('src/components/PrepareVisit.tsx');
  assert.equal((pantalla.match(/'nota', lang\)/g) || []).length, 3, 'horarios, entradas y Plan B');
  assert.ok(!/'note', lang\)/.test(pantalla));
});

test('www.xolotli.com pasa a xolotli.com con la misma dirección', () => {
  assert.equal(direccionSinWww('https://www.xolotli.com/sitio/mna?idioma=en#x'), 'https://xolotli.com/sitio/mna?idioma=en#x');
  assert.equal(direccionSinWww('https://xolotli.com/'), null);
  assert.equal(direccionSinWww('https://feature-x.audioguias.pages.dev/'), null);
});

test('la app sabe si alguien viene de una guía propia: la política de origen deja ver solo las visitas del mismo sitio', () => {
  assert.match(leer('public/_headers'), /^ {2}Referrer-Policy: same-origin$/m);
  assert.match(leer('index.html'), /name="referrer" content="same-origin"/);
});
