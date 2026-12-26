import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { slugOperador, leerOperador, codigoDeEmpresa } from '../../src/utils/operador.js';
import { slugDeRuta } from '../../src/utils/aliado.js';

const DIR = 'public/operadores';
const empresas = fs.readdirSync(DIR).filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5));

test('slugOperador: solo /con/<empresa> válido', () => {
  assert.equal(slugOperador('/con/we-fly'), 'we-fly');
  assert.equal(slugOperador('/con/We-Fly/'), 'we-fly');
  for (const mala of ['/con/', '/con/a', '/con/x/y', '/con/ñandú', '/h/we-fly', '/sitio/teotihuacan', '/con/../panel']) assert.equal(slugOperador(mala), '');
  assert.equal(slugDeRuta('/con/we-fly'), '');
});

test('cada empresa tiene datos completos, su logo existe y abre un sitio publicado', () => {
  const sitios = JSON.parse(fs.readFileSync('public/data/sites.json', 'utf8')).map((s) => s.id.toLowerCase());
  assert.ok(empresas.length >= 1);
  for (const slug of empresas) {
    const crudo = JSON.parse(fs.readFileSync(`${DIR}/${slug}.json`, 'utf8'));
    const op = leerOperador(slug, crudo);
    assert.ok(op, `${slug}: datos incompletos`);
    assert.equal(slugOperador(`/con/${slug}`), slug);
    assert.ok(sitios.includes(op.sitio), `${slug}: el sitio ${op.sitio} no existe`);
    if (crudo.logo) {
      assert.equal(op.logo, crudo.logo, `${slug}: logo mal escrito`);
      assert.ok(fs.statSync(`public${op.logo}`).size < 80_000, `${slug}: logo muy pesado`);
    }
    // Archivos públicos: nada de correos ni teléfonos de la empresa
    assert.deepEqual(Object.keys(crudo).filter((k) => !['nombre', 'sitio', 'muestra', 'logo', 'ancho', 'alto', 'fondo'].includes(k)), []);
  }
});

test('las páginas de empresas no salen en Google y avisan que son una muestra', () => {
  const headers = fs.readFileSync('public/_headers', 'utf8');
  assert.match(headers, /\/con\/\*\n  X-Robots-Tag: noindex, nofollow/);
  assert.equal(leerOperador('x1', { nombre: 'X', sitio: 'teotihuacan' }).muestra, true, 'sin decir nada, es muestra');
});

test('leerOperador rechaza datos raros', () => {
  assert.equal(leerOperador('x1', null), null);
  assert.equal(leerOperador('x1', { nombre: '', sitio: 'mna' }), null);
  assert.equal(leerOperador('x1', { nombre: 'X', sitio: 'mna', logo: 'https://otro.com/a.png', ancho: 1, alto: 1 }).logo, '');
  assert.equal(leerOperador('x1', { nombre: 'X', sitio: 'mna', fondo: 'red;x' }).fondo, '#ffffff');
});

test('codigoDeEmpresa: lee el código del enlace, con o sin guiones, y descarta lo raro', () => {
  assert.equal(codigoDeEmpresa('?pase=WEFLY-AB12-CD34'), 'WEFLYAB12CD34');
  assert.equal(codigoDeEmpresa('?idioma=es&pase=wefly ab12cd34'), 'WEFLYAB12CD34');
  for (const mala of ['', '?pase=', '?pase=abc', '?pase=<script>', '?pase=' + 'A'.repeat(25)]) assert.equal(codigoDeEmpresa(mala), '');
});

test('los textos del regalo están en los 7 idiomas y sin español de más', () => {
  const ts = fs.readFileSync('src/i18n/operador.ts', 'utf8');
  for (const l of ['es', 'en', 'fr', 'pl', 'de', 'pt', 'it']) assert.match(ts, new RegExp(`^  ${l}: \\{`, 'm'), l);
  for (const k of ['cortesia', 'muestra', 'regalo', 'regaloTexto', 'activar', 'activando', 'activado', 'agotado', 'vencido']) assert.equal((ts.match(new RegExp(`\\b${k}: [('\\u0060]`, 'g')) || []).length >= 7, true, k);
});
