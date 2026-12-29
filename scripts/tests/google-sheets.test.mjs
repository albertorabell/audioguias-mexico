// Pruebas de escritura en Google Sheets (sin red): la hoja se agranda antes de borrarla.
import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { asegurarFilas, reemplazarPestana } from '../google-sheets-lib.mjs';

const { privateKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048, privateKeyEncoding: { type: 'pkcs8', format: 'pem' }, publicKeyEncoding: { type: 'spki', format: 'pem' } });
process.env.GOOGLE_SERVICE_ACCOUNT_JSON = JSON.stringify({ client_email: 'robot@prueba.test', private_key: privateKey });
const fetchReal = globalThis.fetch;
afterEach(() => { globalThis.fetch = fetchReal; });

/** Hoja simulada con `rowCount` filas: como la de Google, rechaza escribir más allá de su tamaño. */
function conHoja(rowCount, columnCount = 6) {
  const hoja = { rowCount, columnCount, pasos: [], escritas: 0 };
  globalThis.fetch = async (url, init = {}) => {
    const u = decodeURIComponent(String(url));
    const ok = (o) => new Response(JSON.stringify(o), { status: 200 });
    if (u.startsWith('https://oauth2.googleapis.com/')) return ok({ access_token: 'x', expires_in: 3600 });
    if (u.includes('?fields=')) return ok({ sheets: [{ properties: { sheetId: 7, title: 'TEXTOS', gridProperties: { rowCount: hoja.rowCount, columnCount: hoja.columnCount } } }] });
    const cuerpo = JSON.parse(init.body);
    if (u.endsWith(':batchUpdate')) {
      const p = cuerpo.requests[0].updateSheetProperties.properties;
      assert.equal(p.sheetId, 7);
      Object.assign(hoja, p.gridProperties);
      hoja.pasos.push('agrandar');
      return ok({});
    }
    if (u.endsWith(':clear')) { hoja.pasos.push('borrar'); return ok({}); }
    const desde = Number(u.match(/!A(\d+)/)[1]);
    if (desde + cuerpo.values.length - 1 > hoja.rowCount) return new Response('exceeds grid limits', { status: 400 });
    hoja.escritas += cuerpo.values.length;
    hoja.pasos.push('escribir');
    return ok({});
  };
  return hoja;
}
const filas = (n) => Array.from({ length: n }, (_, i) => ['mna', 'pieza', `p${i}`, 'titulo', 'es', 'x']);

test('hoja llena: se agranda antes de borrar, con lugar de sobra, y se escribe todo', async () => {
  const hoja = conHoja(3000);
  await reemplazarPestana('id', 'TEXTOS', filas(4000));
  assert.deepEqual(hoja.pasos, ['agrandar', 'borrar', 'escribir', 'escribir', 'escribir']);
  assert.equal(hoja.escritas, 4000);
  assert.equal(hoja.rowCount, 9000);
});

test('hoja con lugar: no se toca su tamaño', async () => {
  const hoja = conHoja(50000);
  await reemplazarPestana('id', 'TEXTOS', filas(4000));
  assert.deepEqual(hoja.pasos, ['borrar', 'escribir', 'escribir', 'escribir']);
  assert.equal(hoja.rowCount, 50000);
});

test('si no existe la pestaña, avisa y no borra nada', async () => {
  const hoja = conHoja(50000);
  await assert.rejects(() => asegurarFilas('id', 'OTRA', 10), /No existe la pestaña «OTRA»/);
  assert.deepEqual(hoja.pasos, []);
});
