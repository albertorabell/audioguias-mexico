// Cobrar solo algunos sitios: el servidor, la app y las guías deben decir lo mismo.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { soloCobrar } from '../../pagos/src/precios.js';

const leer = (r) => fs.readFileSync(new URL(`../../${r}`, import.meta.url), 'utf8');
const deLaApp = JSON.parse(leer('src/config/cobro.json')).sitiosDePago;
const real = leer('pagos/wrangler.toml').split('[env.pruebas]')[0];
const valor = (k) => real.match(new RegExp(`^${k} = "([^"]*)"`, 'm'))?.[1];

test('el servidor y las guías están de acuerdo en qué se cobra', () => {
  const libre = valor('ACCESO_LIBRE') === '1';
  const delServidor = valor('SITIOS_DE_PAGO').split(',').map((x) => x.trim()).filter(Boolean);
  if (libre) assert.deepEqual(deLaApp, [], 'con todo gratis, las guías no deben enseñar precios');
  else assert.deepEqual([...deLaApp].sort(), [...delServidor].sort());
  const sitios = JSON.parse(leer('public/data/sites.json')).map((s) => s.id.toLowerCase());
  for (const s of deLaApp) assert.ok(sitios.includes(s), `${s} no existe`);
});

const TABLA = { sites: { mna: { acceso: 'pago', mxn: 199 }, teotihuacan: { acceso: 'pago', mxn: 199 }, tacos: { acceso: 'gratis' }, hotel: { acceso: 'codigo' } }, combos: { todo: { sitios: 'todos', mxn: 699 }, dupla: { sitios: ['mna', 'teotihuacan'], mxn: 300 }, solo: { sitios: ['teotihuacan'], mxn: 199 } } };

test('soloCobrar: solo se vende lo que se cobra, y los pases combinados con algo gratis no se venden', () => {
  const t = soloCobrar(TABLA, ['teotihuacan']);
  assert.deepEqual(Object.entries(t.sites).map(([k, v]) => [k, v.acceso]), [['mna', 'gratis'], ['teotihuacan', 'pago'], ['tacos', 'gratis'], ['hotel', 'codigo']]);
  assert.deepEqual(Object.entries(t.combos).map(([k, v]) => [k, v.acceso || 'pago']), [['todo', 'gratis'], ['dupla', 'gratis'], ['solo', 'pago']]);
  assert.equal(TABLA.sites.mna.acceso, 'pago', 'no modifica la tabla original');
  assert.equal(soloCobrar(TABLA, []), TABLA);
  assert.equal(soloCobrar(null, ['teotihuacan']), null);
});

test('las guías públicas: cada sitio dice su propio precio', () => {
  const codigo = `
    const { armarPagina, armarLlms, armarPortadaEstatica, PROMO_GRATIS } = await import('./scripts/seo-lib.mjs');
    const cfg = { slugs: { es: 'x', en: 'x' }, nombres: { en: 'X' }, articulo: 'el' };
    const hacer = (id, lang) => armarPagina({ sitio: { id, name: id, name_en: id, description: 'D.', description_en: 'D.', pass_price_mxn: 199, pass_price_usd: 14.99 }, piezas: [{ piece_id: 'a', titulo: 'A', is_free: true }], cfg, lang, idiomas: ['es', 'en'] }).html;
    const sitios = [{ id: 'TEOTIHUACAN', nombre: 'Teotihuacán', nombres: {}, mxn: 199, usd: 14.99, urls: { es: '/t/' } }, { id: 'MNA', nombre: 'Museo', nombres: {}, mxn: 199, usd: 14.99, urls: { es: '/m/' } }];
    console.log(JSON.stringify({ PROMO_GRATIS, teo: hacer('TEOTIHUACAN', 'es'), teoEn: hacer('TEOTIHUACAN', 'en'), mna: hacer('MNA', 'es'), portada: armarPortadaEstatica({ sitios, hubs: [] }).cuerpo,
      llms: armarLlms([{ id: 'TEOTIHUACAN', nombre: 'Teotihuacán', precio: 'MX$199', paginas: { es: '/t/' } }, { id: 'MNA', nombre: 'Museo', precio: 'MX$199', paginas: { es: '/m/' } }]) }));`;
  const r = JSON.parse(execFileSync(process.execPath, ['--input-type=module', '-e', codigo], { cwd: new URL('../../', import.meta.url), env: { ...process.env, COBRO_ENSAYO: 'teotihuacan' }, encoding: 'utf8' }));
  assert.equal(r.PROMO_GRATIS, false);
  assert.match(r.teo, /Acceso completo de 30 días por \$199 MXN/);
  assert.doesNotMatch(r.teo, /Por tiempo limitado/);
  assert.match(r.teoEn, /30-day full access for US\$14\.99/);
  assert.match(r.mna, /Por tiempo limitado, esta audioguía es gratis\./);
  assert.doesNotMatch(r.mna, /\$199 MXN|"price":199/);
  assert.match(r.portada, /casi todos los recorridos son gratis/);
  assert.equal((r.portada.match(/MX\$199/g) || []).length, 1, 'solo Teotihuacán enseña precio');
  assert.match(r.llms, /Teotihuacán\]\(\/t\/\) Acceso completo de 30 días: MX\$199\./);
  assert.match(r.llms, /salvo en Teotihuacán, que se paga/);
  assert.doesNotMatch(r.llms, /todos los recorridos de todos los sitios|Museo\]\(\/m\/\) Acceso/);
});
