// Pruebas del servidor de pagos con Stripe, KV y R2 simulados.  Correr:  node --test test/worker.test.mjs
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import worker, { Contador } from '../src/index.js';
import { signToken, verifyToken } from '../src/token.js';

const ORIGIN = 'https://albertorabell.github.io';
const API = 'https://pagos.example.workers.dev';
const SECRET = 'secreto-de-prueba-muy-largo-1234567890';

// ---- KV simulado ----
class FakeKV {
  constructor() { this.m = new Map(); }
  async get(k) { return this.m.has(k) ? this.m.get(k) : null; }
  async put(k, v, opts) { this.m.set(k, v); this.lastTtl = opts?.expirationTtl; }
  async delete(k) { this.m.delete(k); }
  async list({ prefix = '' } = {}) { return { keys: [...this.m.keys()].filter((k) => k.startsWith(prefix)).map((name) => ({ name })), list_complete: true }; }
}

// ---- R2 simulado (con soporte de Range) ----
class FakeR2 {
  constructor(files) { this.files = files; }
  async head(key) { const b = this.files[key]; return b ? { size: b.length, httpEtag: '"e1"' } : null; }
  async get(key, opts) {
    const b = this.files[key];
    if (!b) return null;
    let offset = 0, length = b.length;
    if (opts?.range) {
      if (!Number.isInteger(opts.range.offset) || !Number.isInteger(opts.range.length)) throw new Error('R2 simulado: el tramo debe ser { offset, length }');
      offset = opts.range.offset;
      length = opts.range.length;
      if (offset < 0 || length < 1 || offset + length > b.length) throw new Error('R2 simulado: tramo fuera del archivo');
    }
    const slice = b.subarray(offset, offset + length);
    return { size: b.length, httpEtag: '"e1"', body: new ReadableStream({ start(c) { c.enqueue(slice); c.close(); } }) };
  }
}

let env, stripeCalls, stripeSessions, realFetch;

beforeEach(() => {
  env = {
    ALLOWED_ORIGINS: ORIGIN,
    SITE_IDS: 'mna',
    PASS_DAYS: '30',
    MAX_DEVICES: '2',
    STRIPE_PRICE_ID_MXN: 'price_mxn_1',
    STRIPE_PRICE_ID_USD: 'price_usd_1',
    STRIPE_SECRET_KEY: 'sk_test_x',
    TOKEN_SECRET: SECRET,
    PASES: new FakeKV(),
    AUDIO: new FakeR2({ 'pago/es/p01_corto.mp3': Buffer.from('0123456789ABCDEFGHIJ'), 'libre/es/p00_corto.mp3': Buffer.from('LIBRE-LIBRE') }),
  };
  stripeCalls = [];
  const now = Math.floor(Date.now() / 1000);
  stripeSessions = {
    cs_test_PAGADA123456: { id: 'cs_test_PAGADA123456', payment_status: 'paid', created: now, metadata: { site_id: 'mna' } },
    cs_test_SINPAGAR12345: { id: 'cs_test_SINPAGAR12345', payment_status: 'unpaid', created: now, metadata: { site_id: 'mna' } },
    cs_test_OTROSITIO1234: { id: 'cs_test_OTROSITIO1234', payment_status: 'paid', created: now, metadata: { site_id: 'otro' } },
    cs_test_VIEJA12345678: { id: 'cs_test_VIEJA12345678', payment_status: 'paid', created: now - 40 * 86400, metadata: { site_id: 'mna' } },
  };
  realFetch = globalThis.fetch;
  globalThis.fetch = async (url, init = {}) => {
    const u = String(url);
    stripeCalls.push({ url: u, method: init.method || 'GET', body: init.body ? String(init.body) : '', auth: init.headers?.Authorization });
    const ok = (b) => new Response(JSON.stringify(b), { status: 200 });
    if (u.endsWith('/v1/checkout/sessions') && init.method === 'POST') return ok({ id: 'cs_test_NUEVA1234567', url: 'https://checkout.stripe.com/c/pay/cs_test_NUEVA1234567' });
    const m = u.match(/\/v1\/checkout\/sessions\/(.+)$/);
    if (m) return stripeSessions[m[1]] ? ok(stripeSessions[m[1]]) : new Response(JSON.stringify({ error: { code: 'resource_missing', message: 'No such session' } }), { status: 404 });
    if (u.includes('/v1/promotion_codes?')) {
      const code = new URL(u).searchParams.get('code').toLowerCase();
      const PROMOS = {
        'hotel-demo': { id: 'promo_1', code: 'HOTEL-DEMO', active: true, metadata: {}, coupon: { valid: true, percent_off: 10 } },
        'solo-otro': { id: 'promo_2', code: 'SOLO-OTRO', active: true, metadata: { sitios: 'otro,mas' }, coupon: { valid: true, percent_off: 15 } },
        'solo-mna': { id: 'promo_3', code: 'SOLO-MNA', active: true, metadata: { sitios: 'MNA' }, coupon: { valid: true, percent_off: 15 } },
        'fijo': { id: 'promo_4', code: 'FIJO', active: true, metadata: {}, coupon: { valid: true, amount_off: 5000, percent_off: null } },
      };
      return ok({ data: PROMOS[code] ? [PROMOS[code]] : [] });
    }
    if (u.endsWith('/v1/coupons') && init.method === 'POST') return ok({ id: 'coupon_aliado_1' });
    const p = u.match(/\/v1\/prices\/(.+)$/);
    if (p) return ok(p[1] === 'price_mxn_1' ? { unit_amount: 7900, currency: 'mxn' } : { unit_amount: 499, currency: 'usd' });
    throw new Error('llamada inesperada: ' + u);
  };
});

const call = (path, { method = 'POST', body, origin = ORIGIN, headers = {} } = {}) =>
  worker.fetch(
    new Request(API + path, { method, headers: { ...(origin ? { Origin: origin } : {}), ...(body ? { 'Content-Type': 'application/json' } : {}), ...headers }, body: body ? JSON.stringify(body) : undefined }),
    env
  );

const DEV1 = 'dev_aaaaaa111';
const DEV2 = 'dev_bbbbbb222';
const DEV3 = 'dev_cccccc333';

test('token: firma válida, manipulada y vencida', async () => {
  const t = await signToken({ site: 'mna', dev: 'x', exp: Date.now() + 1000 }, SECRET);
  assert.equal((await verifyToken(t, SECRET)).site, 'mna');
  assert.equal(await verifyToken(t, 'otro-secreto'), null);
  const [body, sig] = t.split('.');
  const forged = Buffer.from(JSON.stringify({ site: 'mna', dev: 'x', exp: Date.now() + 9e9 })).toString('base64url');
  assert.equal(await verifyToken(`${forged}.${sig}`, SECRET), null);
  assert.equal(await verifyToken(`${body}.`, SECRET), null);
  const old = await signToken({ site: 'mna', dev: 'x', exp: Date.now() - 1 }, SECRET);
  assert.equal(await verifyToken(old, SECRET), null);
  assert.equal(await verifyToken('basura', SECRET), null);
});

test('/checkout crea la sesión de Stripe con los datos correctos (español → pesos)', async () => {
  const r = await call('/checkout', { body: { siteId: 'mna', lang: 'es', deviceId: DEV1, returnUrl: `${ORIGIN}/audioguias-mexico/#/algo` } });
  assert.equal(r.status, 200);
  const data = await r.json();
  assert.match(data.url, /^https:\/\/checkout\.stripe\.com\//);
  const call0 = stripeCalls[0];
  assert.equal(call0.auth, 'Bearer sk_test_x');
  const p = new URLSearchParams(call0.body);
  assert.equal(p.get('mode'), 'payment');
  assert.equal(p.get('line_items[0][price]'), 'price_mxn_1');
  assert.equal(p.get('success_url'), `${ORIGIN}/audioguias-mexico/?pago=ok&session_id={CHECKOUT_SESSION_ID}`);
  assert.equal(p.get('cancel_url'), `${ORIGIN}/audioguias-mexico/?pago=cancelado`);
  assert.equal(p.get('locale'), 'es-419');
  assert.equal(p.get('metadata[site_id]'), 'mna');
  assert.equal(r.headers.get('Access-Control-Allow-Origin'), ORIGIN);
});

test('/checkout: el origen y la primera página quedan en la sesión y en el pago de Stripe; lo raro se descarta', async () => {
  const pedir = async (extra) => {
    stripeCalls.length = 0;
    const r = await call('/checkout', { body: { siteId: 'mna', lang: 'es', deviceId: DEV1, returnUrl: `${ORIGIN}/audioguias-mexico/`, ...extra } });
    assert.equal(r.status, 200);
    return new URLSearchParams(stripeCalls.find((c) => c.url.endsWith('/v1/checkout/sessions')).body);
  };
  let p = await pedir({ origen: 'reddit', entrada: '/fr/guides/zone-archeologique-de-teotihuacan/' });
  assert.equal(p.get('metadata[origen]'), 'reddit');
  assert.equal(p.get('metadata[entrada]'), '/fr/guides/zone-archeologique-de-teotihuacan/');
  assert.equal(p.get('payment_intent_data[metadata][origen]'), 'reddit');
  assert.equal(p.get('payment_intent_data[metadata][entrada]'), '/fr/guides/zone-archeologique-de-teotihuacan/');
  // El nombre del sitio viaja en el pago: sale en el correo de Stripe por cada venta
  assert.match(p.get('payment_intent_data[metadata][sitio]'), /\S/);
  assert.equal(p.get('payment_intent_data[description]'), `Xolotli · ${p.get('payment_intent_data[metadata][sitio]')}`);
  // App sin actualizar o datos con otra forma: la compra sigue igual, sin dato
  p = await pedir({});
  assert.equal(p.get('metadata[origen]'), 'sin-dato');
  assert.equal(p.get('metadata[entrada]'), null);
  p = await pedir({ origen: '<b>x</b>', entrada: 'https://malo.example/?correo=a@b.com' });
  assert.equal(p.get('metadata[origen]'), 'sin-dato');
  assert.equal(p.get('metadata[entrada]'), null);
});

test('compra_origen: cada compra suma una vez al medio que la trajo; la app no puede inventarla', async () => {
  env.STATS_KEY = 'k';
  env.STRIPE_WEBHOOK_SECRET = WH;
  const aviso = (id, metadata) => ({ type: 'checkout.session.completed', data: { object: { id, payment_status: 'paid', created: Math.floor(Date.now() / 1000), metadata: { site_id: 'mna', ...metadata }, customer_details: { email: 'a@b.com' }, currency: 'mxn' } } });
  await enviarWebhook(aviso('cs_test_ORIGEN1234567', { origen: 'blogdeviajes.com' }));
  await enviarWebhook(aviso('cs_test_ORIGEN1234567', { origen: 'blogdeviajes.com' }));
  await enviarWebhook(aviso('cs_test_ORIGEN7654321', {}));
  assert.equal((await call('/evento', { body: { e: 'compra_origen', s: 'mna', k: 'reddit' } })).status, 400);
  const { conteos } = await (await call('/estadisticas', { method: 'GET', origin: null, headers: { Authorization: 'Bearer k' } })).json();
  const filas = Object.fromEntries(Object.entries(Object.values(conteos)[0]).filter(([k]) => k.startsWith('compra_origen')));
  assert.deepEqual(filas, { 'compra_origen|mna||||blogdeviajes-com': 1, 'compra_origen|mna||||sin-dato': 1 });
});

test('/checkout: alemán, portugués e italiano llegan a un pago en su idioma (antes salía en español)', async () => {
  for (const [lang, locale] of [['de', 'de'], ['pt', 'pt-BR'], ['it', 'it'], ['fr', 'fr'], ['pl', 'pl']]) {
    stripeCalls.length = 0;
    await call('/checkout', { body: { siteId: 'mna', lang, deviceId: DEV1, returnUrl: `${ORIGIN}/audioguias-mexico/` } });
    const p = new URLSearchParams(stripeCalls[0].body);
    assert.equal(p.get('locale'), locale);
    assert.equal(p.get('line_items[0][price]'), 'price_usd_1');
  }
});

test('/checkout: inglés usa el precio en dólares; sin precio en dólares usa pesos', async () => {
  await call('/checkout', { body: { siteId: 'mna', lang: 'en', deviceId: DEV1, returnUrl: `${ORIGIN}/audioguias-mexico/` } });
  assert.equal(new URLSearchParams(stripeCalls[0].body).get('line_items[0][price]'), 'price_usd_1');
  assert.equal(new URLSearchParams(stripeCalls[0].body).get('locale'), 'en');
  env.STRIPE_PRICE_ID_USD = '';
  stripeCalls.length = 0;
  await call('/checkout', { body: { siteId: 'mna', lang: 'en', deviceId: DEV1, returnUrl: `${ORIGIN}/audioguias-mexico/` } });
  assert.equal(new URLSearchParams(stripeCalls[0].body).get('line_items[0][price]'), 'price_mxn_1');
});

test('/checkout: la moneda elegida manda sobre el idioma (español en dólares, inglés en pesos)', async () => {
  await call('/checkout', { body: { siteId: 'mna', lang: 'es', currency: 'usd', deviceId: DEV1, returnUrl: `${ORIGIN}/audioguias-mexico/` } });
  assert.equal(new URLSearchParams(stripeCalls[0].body).get('line_items[0][price]'), 'price_usd_1');
  stripeCalls.length = 0;
  await call('/checkout', { body: { siteId: 'mna', lang: 'en', currency: 'mxn', deviceId: DEV1, returnUrl: `${ORIGIN}/audioguias-mexico/` } });
  assert.equal(new URLSearchParams(stripeCalls[0].body).get('line_items[0][price]'), 'price_mxn_1');
  stripeCalls.length = 0;
  await call('/checkout', { body: { siteId: 'mna', lang: 'es', currency: 'eur', deviceId: DEV1, returnUrl: `${ORIGIN}/audioguias-mexico/` } });
  assert.equal(new URLSearchParams(stripeCalls[0].body).get('line_items[0][price]'), 'price_mxn_1');
});

test('el id del sitio llega como en sites.json ("MNA") y se acepta igual que "mna"', async () => {
  const r = await call('/checkout', { body: { siteId: 'MNA', lang: 'es', deviceId: DEV1, returnUrl: `${ORIGIN}/audioguias-mexico/` } });
  assert.equal(r.status, 200);
  assert.equal(new URLSearchParams(stripeCalls[stripeCalls.length - 1].body).get('metadata[site_id]'), 'mna');
  const red = await call('/redeem', { body: { sessionId: 'cs_test_PAGADA123456', deviceId: DEV1, siteId: 'MNA' } });
  assert.equal(red.status, 200);
  const a = await red.json();
  assert.equal(a.site, 'mna');
  assert.equal((await call('/code', { body: { code: a.code, deviceId: DEV2, siteId: 'MNA' } })).status, 200);
});

test('/checkout rechaza datos inválidos, sitios desconocidos y direcciones de regreso ajenas', async () => {
  const good = { siteId: 'mna', lang: 'es', deviceId: DEV1, returnUrl: `${ORIGIN}/x/` };
  assert.equal((await call('/checkout', { body: { ...good, siteId: 'otro' } })).status, 400);
  assert.equal((await call('/checkout', { body: { ...good, deviceId: 'a b' } })).status, 400);
  assert.equal((await call('/checkout', { body: { ...good, returnUrl: 'https://malo.example/x' } })).status, 400);
  assert.equal((await call('/checkout', { body: { ...good, returnUrl: 'no es url' } })).status, 400);
  assert.equal(stripeCalls.length, 0, 'no debe llamar a Stripe con datos inválidos');
});

test('/checkout sin precio configurado responde 503', async () => {
  env.STRIPE_PRICE_ID_MXN = 'REEMPLAZA_CON_TU_PRICE_ID_EN_PESOS';
  const r = await call('/checkout', { body: { siteId: 'mna', lang: 'es', deviceId: DEV1, returnUrl: `${ORIGIN}/x/` } });
  assert.equal(r.status, 503);
});

test('origen no permitido: POST bloqueado y preflight rechazado', async () => {
  const r = await call('/checkout', { origin: 'https://malo.example', body: { siteId: 'mna', deviceId: DEV1, returnUrl: `${ORIGIN}/x/` } });
  assert.equal(r.status, 403);
  const pre = await call('/redeem', { method: 'OPTIONS', origin: 'https://malo.example' });
  assert.equal(pre.status, 403);
  const ok = await call('/redeem', { method: 'OPTIONS' });
  assert.equal(ok.status, 204);
  assert.equal(ok.headers.get('Access-Control-Allow-Origin'), ORIGIN);
});

test('/redeem: pago confirmado entrega clave y código; el pase de 30 días aún no empieza', async () => {
  const before = Date.now();
  const r = await call('/redeem', { body: { sessionId: 'cs_test_PAGADA123456', deviceId: DEV1 } });
  assert.equal(r.status, 200);
  const d = await r.json();
  assert.match(d.code, /^[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}$/);
  assert.equal(d.activated, false);
  assert.equal(d.days, 30);
  // Se puede empezar hasta 30 días después de comprar; la clave llega como máximo hasta ese plazo + 30 días
  assert.ok(Math.abs(d.startBy - (before + 30 * 86400_000)) < 5000);
  assert.ok(Math.abs(d.expiresAt - (before + 60 * 86400_000)) < 5000);
  assert.equal(d.devices, 1);
  assert.equal(d.maxDevices, 2);
  assert.equal(d.site, 'mna');
  const payload = await verifyToken(d.token, SECRET);
  assert.equal(payload.site, 'mna');
  assert.equal(payload.dev, DEV1);
  assert.equal(payload.exp, d.expiresAt);
  assert.equal(payload.act, 0);
});

test('/redeem: no pagado, sesión inexistente, otro sitio o formato inválido', async () => {
  assert.equal((await call('/redeem', { body: { sessionId: 'cs_test_SINPAGAR12345', deviceId: DEV1 } })).status, 402);
  assert.equal((await call('/redeem', { body: { sessionId: 'cs_test_NOEXISTE12345', deviceId: DEV1 } })).status, 404);
  assert.equal((await call('/redeem', { body: { sessionId: 'cs_test_OTROSITIO1234', deviceId: DEV1 } })).status, 403);
  assert.equal((await call('/redeem', { body: { sessionId: '../../etc', deviceId: DEV1 } })).status, 400);
});

test('/redeem: canjear de nuevo en el mismo dispositivo no cambia el vencimiento ni gasta un lugar', async () => {
  const a = await (await call('/redeem', { body: { sessionId: 'cs_test_PAGADA123456', deviceId: DEV1 } })).json();
  const b = await (await call('/redeem', { body: { sessionId: 'cs_test_PAGADA123456', deviceId: DEV1 } })).json();
  assert.equal(a.expiresAt, b.expiresAt);
  assert.equal(a.code, b.code);
  assert.equal(b.devices, 1);
});

test('límite de 2 dispositivos: el segundo entra con el código, el tercero no', async () => {
  const a = await (await call('/redeem', { body: { sessionId: 'cs_test_PAGADA123456', deviceId: DEV1 } })).json();
  const second = await call('/code', { body: { code: a.code.toLowerCase().replace('-', ' '), deviceId: DEV2 } });
  assert.equal(second.status, 200);
  const s = await second.json();
  assert.equal(s.devices, 2);
  assert.equal(s.expiresAt, a.expiresAt);
  const third = await call('/code', { body: { code: a.code, deviceId: DEV3 } });
  assert.equal(third.status, 403);
  assert.equal((await third.json()).error, 'device_limit');
  // y el tercero tampoco puede canjear el id de sesión
  assert.equal((await call('/redeem', { body: { sessionId: 'cs_test_PAGADA123456', deviceId: DEV3 } })).status, 403);
  // pero el segundo dispositivo puede volver a entrar
  assert.equal((await call('/code', { body: { code: a.code, deviceId: DEV2 } })).status, 200);
});

test('si el cliente pide un sitio distinto al del pago, se rechaza', async () => {
  env.SITE_IDS = 'mna,otro';
  assert.equal((await call('/redeem', { body: { sessionId: 'cs_test_PAGADA123456', deviceId: DEV1, siteId: 'otro' } })).status, 403);
  const a = await (await call('/redeem', { body: { sessionId: 'cs_test_PAGADA123456', deviceId: DEV1, siteId: 'mna' } })).json();
  assert.equal((await call('/code', { body: { code: a.code, deviceId: DEV2, siteId: 'otro' } })).status, 404);
  assert.equal((await call('/code', { body: { code: a.code, deviceId: DEV2, siteId: 'mna' } })).status, 200);
});

test('token: sin clave secreta configurada nada es válido (ni siquiera uno firmado con "undefined")', async () => {
  const t = await signToken({ site: 'mna', dev: 'x', exp: Date.now() + 1000 }, 'undefined');
  assert.equal(await verifyToken(t, undefined), null);
  assert.equal(await verifyToken(t, ''), null);
});

test('/code: tras 15 intentos fallidos desde la misma conexión responde 429', async () => {
  for (let i = 0; i < 15; i++) assert.equal((await call('/code', { body: { code: 'ZZZZ' + (1000 + i), deviceId: DEV1 } })).status, 404);
  assert.equal((await call('/code', { body: { code: 'ZZZZ9999', deviceId: DEV1 } })).status, 429);
});

test('/admin/codigos: un código con vencimiento se guarda con TTL y uno sin fecha no lo lleva', async () => {
  env.CODES_KEY = 'clave-admin-de-prueba';
  const auth = { Authorization: 'Bearer clave-admin-de-prueba' };
  const futuro = new Date(Date.now() + 10 * 86400000).toISOString().slice(0, 10);
  let r = await call('/admin/codigos', { headers: auth, body: { codes: [{ code: 'HOTEL1234', site: 'mna', expires: futuro }] } });
  assert.equal((await r.json()).saved, 1);
  assert.ok(env.PASES.lastTtl > 7 * 86400, 'lleva TTL de al menos una semana');
  env.PASES.lastTtl = undefined;
  r = await call('/admin/codigos', { headers: auth, body: { codes: [{ code: 'SINFECHA99', site: 'mna' }] } });
  assert.equal((await r.json()).saved, 1);
  assert.equal(env.PASES.lastTtl, undefined);
});

test('/code: código inexistente o mal formado', async () => {
  assert.equal((await call('/code', { body: { code: 'AAAA-BBBB', deviceId: DEV1 } })).status, 404);
  assert.equal((await call('/code', { body: { code: '123', deviceId: DEV1 } })).status, 400);
});

test('pase vencido: no se puede entrar con el código', async () => {
  const a = await (await call('/redeem', { body: { sessionId: 'cs_test_PAGADA123456', deviceId: DEV1 } })).json();
  const key = 's:cs_test_PAGADA123456';
  const pass = JSON.parse(await env.PASES.get(key));
  pass.activatedAt = Date.now() - 31 * 86400_000; // empezó hace 31 días: 30 días de pase ya pasaron
  await env.PASES.put(key, JSON.stringify(pass));
  const r = await call('/code', { body: { code: a.code, deviceId: DEV2 } });
  assert.equal(r.status, 410);
});

test('/status confirma claves vigentes y rechaza falsas', async () => {
  const a = await (await call('/redeem', { body: { sessionId: 'cs_test_PAGADA123456', deviceId: DEV1 } })).json();
  assert.equal((await (await call('/status', { body: { token: a.token } })).json()).valid, true);
  assert.equal((await (await call('/status', { body: { token: a.token + 'x' } })).json()).valid, false);
});

test('/config lee los precios reales de Stripe', async () => {
  const r = await call('/config', { method: 'GET' });
  const d = await r.json();
  assert.deepEqual(d.prices.mxn, { amount: 79, currency: 'mxn' });
  assert.deepEqual(d.prices.usd, { amount: 4.99, currency: 'usd' });
  assert.equal(d.passHours, 720);
  assert.equal(d.passDays, 30);
  assert.equal(d.startWindowDays, 30);
  assert.equal(d.maxDevices, 2);
});

test('/audio/libre: público (sin clave), con Range, caché pública; no sirve nada de pago/ ni de otra carpeta', async () => {
  const ok = await call('/audio/libre/es/p00_corto.mp3', { method: 'GET', origin: ORIGIN });
  assert.equal(ok.status, 200);
  assert.equal(ok.headers.get('Content-Type'), 'audio/mpeg');
  assert.equal(ok.headers.get('Cache-Control'), 'public, max-age=86400');
  assert.equal(ok.headers.get('Access-Control-Allow-Origin'), ORIGIN);
  assert.equal(Buffer.from(await ok.arrayBuffer()).toString(), 'LIBRE-LIBRE');
  const part = await call('/audio/libre/es/p00_corto.mp3', { method: 'GET', origin: null, headers: { Range: 'bytes=0-4' } });
  assert.equal(part.status, 206);
  assert.equal(Buffer.from(await part.arrayBuffer()).toString(), 'LIBRE');
  // un audio de pago NO se puede pedir por la ruta libre (no existe en libre/), ni la ruta vieja sin carpeta
  assert.equal((await call('/audio/libre/es/p01_corto.mp3', { method: 'GET', origin: null })).status, 404);
  assert.equal((await call('/audio/es/p00_corto.mp3', { method: 'GET', origin: null })).status, 404);
  assert.equal((await call('/audio/libre/es/..%2Fpago%2Fes%2Fp01_corto.mp3', { method: 'GET', origin: null })).status, 404);
  assert.equal((await call('/audio/libre/xx/p00_corto.mp3', { method: 'GET', origin: null })).status, 404);
});

test('/audio/pago: sin clave o con clave falsa → 401; con clave → MP3', async () => {
  const none = await call('/audio/pago/es/p01_corto.mp3', { method: 'GET', origin: null });
  assert.equal(none.status, 401);
  assert.equal(none.headers.get('Cache-Control') === 'public, max-age=86400', false);
  const fake = await call('/audio/pago/es/p01_corto.mp3?t=basura', { method: 'GET', origin: null });
  assert.equal(fake.status, 401);

  const a = await (await call('/redeem', { body: { sessionId: 'cs_test_PAGADA123456', deviceId: DEV1 } })).json();
  const ok = await call(`/audio/pago/es/p01_corto.mp3?t=${encodeURIComponent(a.token)}`, { method: 'GET', origin: null });
  assert.equal(ok.status, 200);
  assert.equal(ok.headers.get('Content-Type'), 'audio/mpeg');
  assert.equal(ok.headers.get('Accept-Ranges'), 'bytes');
  assert.equal(Buffer.from(await ok.arrayBuffer()).toString(), '0123456789ABCDEFGHIJ');
});

test('/audio: soporta Range (adelantar/retroceder) y archivos que no existen', async () => {
  const a = await (await call('/redeem', { body: { sessionId: 'cs_test_PAGADA123456', deviceId: DEV1 } })).json();
  const t = encodeURIComponent(a.token);
  const part = await call(`/audio/pago/es/p01_corto.mp3?t=${t}`, { method: 'GET', origin: ORIGIN, headers: { Range: 'bytes=5-9' } });
  assert.equal(part.status, 206);
  assert.equal(part.headers.get('Content-Range'), 'bytes 5-9/20');
  assert.equal(Buffer.from(await part.arrayBuffer()).toString(), '56789');
  assert.equal(part.headers.get('Access-Control-Allow-Origin'), ORIGIN);
  const missing = await call(`/audio/pago/es/p99_corto.mp3?t=${t}`, { method: 'GET', origin: null });
  assert.equal(missing.status, 404);
  const traversal = await call(`/audio/pago/es/..%2Fx_corto.mp3?t=${t}`, { method: 'GET', origin: null });
  assert.equal(traversal.status, 404);
});

test('/audio: una clave vencida no sirve', async () => {
  const old = await signToken({ site: 'mna', dev: DEV1, exp: Date.now() - 1000 }, SECRET);
  assert.equal((await call(`/audio/pago/es/p01_corto.mp3?t=${encodeURIComponent(old)}`, { method: 'GET', origin: null })).status, 401);
});

test('sin secretos configurados, los pagos responden 503 (no se rompe nada)', async () => {
  delete env.STRIPE_SECRET_KEY;
  assert.equal((await call('/redeem', { body: { sessionId: 'cs_test_PAGADA123456', deviceId: DEV1 } })).status, 503);
});


test('una sesión pagada hace más de 30 días ya no se puede canjear por primera vez', async () => {
  const r = await call('/redeem', { body: { sessionId: 'cs_test_VIEJA12345678', deviceId: DEV1 } });
  assert.equal(r.status, 410);
  assert.equal((await r.json()).error, 'expired');
});

test('el registro del pase vive más que la ventana de canje (no se puede repetir el canje con el mismo enlace)', async () => {
  const r = await call('/redeem', { body: { sessionId: 'cs_test_PAGADA123456', deviceId: DEV1 } });
  assert.equal(r.status, 200);
  const minimo = 30 * 86400 + 30 * 86400; // ventana para empezar + duración del pase
  assert.ok(env.PASES.lastTtl >= minimo, `TTL ${env.PASES.lastTtl} < ${minimo}`);
  // Un segundo dispositivo al agregarse vuelve a guardar el registro con la misma vida larga
  const code = (await r.json()).code;
  await call('/code', { body: { code, deviceId: DEV2 } });
  assert.ok(env.PASES.lastTtl >= minimo);
});

test('un pase ya canjeado sigue sirviendo a otro dispositivo aunque la sesión sea vieja (la edad solo limita el primer canje)', async () => {
  const first = await call('/redeem', { body: { sessionId: 'cs_test_PAGADA123456', deviceId: DEV1 } });
  stripeSessions.cs_test_PAGADA123456.created -= 40 * 86400;
  const again = await call('/redeem', { body: { sessionId: 'cs_test_PAGADA123456', deviceId: DEV2 } });
  assert.equal(first.status, 200);
  assert.equal(again.status, 200);
});

test('/checkout: el idioma se normaliza (ES, es-MX, valores raros → pesos; EN → dólares)', async () => {
  const price = async (lang) => {
    stripeCalls.length = 0;
    const r = await call('/checkout', { body: { siteId: 'mna', lang, deviceId: DEV1, returnUrl: `${ORIGIN}/x/` } });
    assert.equal(r.status, 200, `lang=${lang}`);
    return new URLSearchParams(stripeCalls[0].body).get('line_items[0][price]');
  };
  for (const l of ['ES', 'es-MX', 'constructor', '__proto__', null, 42, '']) assert.equal(await price(l), 'price_mxn_1', String(l));
  for (const l of ['en', 'EN', 'en-US']) assert.equal(await price(l), 'price_usd_1', String(l));
});

test('SITE_IDS acepta mayúsculas en la configuración', async () => {
  env.SITE_IDS = 'MNA';
  const r = await call('/checkout', { body: { siteId: 'mna', lang: 'es', deviceId: DEV1, returnUrl: `${ORIGIN}/x/` } });
  assert.equal(r.status, 200);
});

test('/config: si Stripe falla responde 502 sin guardar en caché', async () => {
  const bueno = globalThis.fetch;
  env.STRIPE_PRICE_ID_MXN = 'price_nuevo_sin_cache'; // otro identificador → no hay precio en caché
  globalThis.fetch = async () => new Response(JSON.stringify({ error: { message: 'boom' } }), { status: 500 });
  const r = await call('/config', { method: 'GET' });
  globalThis.fetch = bueno;
  assert.equal(r.status, 502);
  assert.equal(r.headers.get('Cache-Control'), 'no-store');
});

test('/audio: todos los tipos de Range (final abierto, últimos N bytes, recortado, inválido, fuera del archivo, HEAD)', async () => {
  const a = await (await call('/redeem', { body: { sessionId: 'cs_test_PAGADA123456', deviceId: DEV1 } })).json();
  const url = `/audio/pago/es/p01_corto.mp3?t=${encodeURIComponent(a.token)}`;
  const get = (range, method = 'GET') => call(url, { method, origin: null, headers: range ? { Range: range } : {} });
  const body = async (r) => Buffer.from(await r.arrayBuffer()).toString();

  let r = await get('bytes=15-');
  assert.equal(r.status, 206);
  assert.equal(r.headers.get('Content-Range'), 'bytes 15-19/20');
  assert.equal(r.headers.get('Content-Length'), '5');
  assert.equal(await body(r), 'FGHIJ');

  r = await get('bytes=-5');
  assert.equal(r.status, 206);
  assert.equal(r.headers.get('Content-Range'), 'bytes 15-19/20');
  assert.equal(await body(r), 'FGHIJ');

  r = await get('bytes=15-999');
  assert.equal(r.headers.get('Content-Range'), 'bytes 15-19/20');

  r = await get('bytes=0-0');
  assert.equal(r.headers.get('Content-Range'), 'bytes 0-0/20');
  assert.equal(await body(r), '0');

  for (const bad of ['bytes=100-', 'bytes=25-30', 'bytes=-0', 'bytes=9-3']) {
    r = await get(bad);
    assert.equal(r.status, 416, bad);
    assert.equal(r.headers.get('Content-Range'), 'bytes */20');
  }
  for (const ignorado of ['bytes=0-1,5-6', 'items=1-2', 'basura', 'bytes=-']) {
    r = await get(ignorado);
    assert.equal(r.status, 200, ignorado);
    assert.equal(await body(r), '0123456789ABCDEFGHIJ');
  }

  r = await get(null, 'HEAD');
  assert.equal(r.status, 200);
  assert.equal(r.headers.get('Content-Length'), '20');
  assert.equal(r.headers.get('Accept-Ranges'), 'bytes');
});

test.after(() => { if (realFetch) globalThis.fetch = realFetch; });

// ---------------------------------------------------------------------------
// Reembolsos, disputas y conteo de uso
// ---------------------------------------------------------------------------
import { verifyStripeSignature } from '../src/index.js';
import { createHmac } from 'node:crypto';

const WH = 'whsec_prueba_123';
const firmar = (cuerpo, t = Math.floor(Date.now() / 1000), secreto = WH) =>
  `t=${t},v1=${createHmac('sha256', secreto).update(`${t}.${cuerpo}`).digest('hex')}`;

function conSesionPorPago(pi, sessionId) {
  const previa = globalThis.fetch;
  globalThis.fetch = async (url, init = {}) => {
    const u = String(url);
    if (u.includes('/v1/checkout/sessions?payment_intent=')) {
      stripeCalls.push({ url: u, method: 'GET', body: '' });
      const ok = u.includes(`payment_intent=${pi}`) && stripeSessions[sessionId];
      return new Response(JSON.stringify({ data: ok ? [stripeSessions[sessionId]] : [] }), { status: 200 });
    }
    return previa(url, init);
  };
}

const enviarWebhook = (event, firma) => {
  const cuerpo = JSON.stringify(event);
  return worker.fetch(
    new Request(API + '/stripe-webhook', { method: 'POST', headers: { 'Stripe-Signature': firma ?? firmar(cuerpo), 'Content-Type': 'application/json' }, body: cuerpo }),
    env
  );
};

test('firma de Stripe: válida, alterada, vieja y sin secreto', async () => {
  const cuerpo = '{"a":1}';
  assert.equal(await verifyStripeSignature(cuerpo, firmar(cuerpo), WH), true);
  assert.equal(await verifyStripeSignature(cuerpo + ' ', firmar(cuerpo), WH), false);
  assert.equal(await verifyStripeSignature(cuerpo, firmar(cuerpo, Math.floor(Date.now() / 1000) - 3600), WH), false);
  assert.equal(await verifyStripeSignature(cuerpo, firmar(cuerpo, undefined, 'otro'), WH), false);
  assert.equal(await verifyStripeSignature(cuerpo, 'basura', WH), false);
  assert.equal(await verifyStripeSignature(cuerpo, firmar(cuerpo), ''), false);
});

test('reembolso total: el pase deja de servir (audio, /status, código y nuevo canje)', async () => {
  env.STRIPE_WEBHOOK_SECRET = WH;
  const red = await (await call('/redeem', { body: { sessionId: 'cs_test_PAGADA123456', deviceId: DEV1, siteId: 'mna' } })).json();
  const antes = await call(`/audio/pago/es/p01_corto.mp3?t=${encodeURIComponent(red.token)}`, { method: 'GET', origin: null });
  assert.equal(antes.status, 200);

  conSesionPorPago('pi_ABC123', 'cs_test_PAGADA123456');
  const r = await enviarWebhook({ type: 'charge.refunded', data: { object: { refunded: true, payment_intent: 'pi_ABC123' } } });
  assert.equal(r.status, 200);
  assert.equal((await r.json()).revoked, true);

  assert.equal((await call(`/audio/pago/es/p01_corto.mp3?t=${encodeURIComponent(red.token)}`, { method: 'GET', origin: null })).status, 401);
  assert.deepEqual(await (await call('/status', { body: { token: red.token } })).json(), { valid: false, revoked: true });
  assert.equal((await call('/code', { body: { code: red.code, deviceId: DEV2, siteId: 'mna' } })).status, 403);
  assert.equal((await call('/redeem', { body: { sessionId: 'cs_test_PAGADA123456', deviceId: DEV3, siteId: 'mna' } })).status, 403);
});

test('reembolso antes de canjear: la sesión pagada ya no se puede canjear', async () => {
  env.STRIPE_WEBHOOK_SECRET = WH;
  conSesionPorPago('pi_XYZ', 'cs_test_PAGADA123456');
  await enviarWebhook({ type: 'charge.dispute.created', data: { object: { payment_intent: 'pi_XYZ' } } });
  const r = await call('/redeem', { body: { sessionId: 'cs_test_PAGADA123456', deviceId: DEV1, siteId: 'mna' } });
  assert.equal(r.status, 403);
  assert.equal((await r.json()).error, 'revoked');
});

test('reembolso parcial, otros eventos y pagos de otro sitio no cancelan nada', async () => {
  env.STRIPE_WEBHOOK_SECRET = WH;
  const red = await (await call('/redeem', { body: { sessionId: 'cs_test_PAGADA123456', deviceId: DEV1, siteId: 'mna' } })).json();
  conSesionPorPago('pi_ABC123', 'cs_test_PAGADA123456');
  const parcial = await enviarWebhook({ type: 'charge.refunded', data: { object: { refunded: false, payment_intent: 'pi_ABC123' } } });
  assert.equal((await parcial.json()).ignored, true);
  const otro = await enviarWebhook({ type: 'payment_intent.succeeded', data: { object: { payment_intent: 'pi_ABC123' } } });
  assert.equal((await otro.json()).ignored, true);
  assert.equal((await (await call('/status', { body: { token: red.token } })).json()).valid, true);

  conSesionPorPago('pi_OTRO', 'cs_test_OTROSITIO1234');
  const ajeno = await enviarWebhook({ type: 'charge.refunded', data: { object: { refunded: true, payment_intent: 'pi_OTRO' } } });
  assert.equal((await ajeno.json()).ignored, true);
});

test('webhook: firma falsa → 400; sin secreto configurado → 503; Stripe caído → 502 (para que reintente)', async () => {
  const ev = { type: 'charge.refunded', data: { object: { refunded: true, payment_intent: 'pi_ABC123' } } };
  assert.equal((await enviarWebhook(ev)).status, 503);
  env.STRIPE_WEBHOOK_SECRET = WH;
  assert.equal((await enviarWebhook(ev, 't=1,v1=00')).status, 400);
  globalThis.fetch = async () => new Response(JSON.stringify({ error: { message: 'caído' } }), { status: 500 });
  assert.equal((await enviarWebhook(ev)).status, 502);
});

test('P02 webhook: una compra pagada crea el pase aunque la persona nunca regrese; al regresar recibe ese mismo pase', async () => {
  env.STRIPE_WEBHOOK_SECRET = WH;
  const sesion = (id, extra = {}) => ({ type: 'checkout.session.completed', data: { object: { id, payment_status: 'paid', created: Math.floor(Date.now() / 1000), metadata: { site_id: 'mna' }, customer_details: { email: 'A@B.COM' }, currency: 'mxn', ...extra } } });
  assert.equal(await env.PASES.get('s:cs_test_PAGADA123456'), null);
  const r = await enviarWebhook(sesion('cs_test_PAGADA123456'));
  assert.equal(r.status, 200);
  assert.equal((await r.json()).pass, true);
  const guardado = JSON.parse(await env.PASES.get('s:cs_test_PAGADA123456'));
  assert.equal(guardado.activatedAt, 0, 'comprado, sin empezar');
  assert.equal(guardado.email, 'a@b.com');
  // Aviso repetido (Stripe reintenta): no crea otro pase ni cambia el código
  await enviarWebhook(sesion('cs_test_PAGADA123456'));
  assert.equal(JSON.parse(await env.PASES.get('s:cs_test_PAGADA123456')).code, guardado.code);
  // Al regresar a la app, canjea ese mismo pase
  const a = await (await call('/redeem', { body: { sessionId: 'cs_test_PAGADA123456', deviceId: DEV1 } })).json();
  assert.equal(a.code, guardado.code);
  assert.equal(a.activated, false);
});

test('P02 webhook: no paga, otro sitio, sesión vieja, cancelada o aporte → no crean pase', async () => {
  env.STRIPE_WEBHOOK_SECRET = WH;
  const ahora = Math.floor(Date.now() / 1000);
  const ev = (id, obj) => ({ type: 'checkout.session.completed', data: { object: { id, payment_status: 'paid', created: ahora, metadata: { site_id: 'mna' }, ...obj } } });
  await enviarWebhook(ev('cs_test_SINPAGAR12345', { payment_status: 'unpaid' }));
  await enviarWebhook(ev('cs_test_OTROSITIO1234', { metadata: { site_id: 'otro' } }));
  await enviarWebhook(ev('cs_test_VIEJA12345678', { created: ahora - 40 * 86400 }));
  await enviarWebhook(ev('cs_test_APORTE1234567', { metadata: { tipo: 'aporte', site_id: 'mna' } }));
  await env.PASES.put(`r:${'cs_test_CANCELADA1'.slice(-12)}`, '1');
  await enviarWebhook(ev('cs_test_CANCELADA1', {}));
  for (const id of ['cs_test_SINPAGAR12345', 'cs_test_OTROSITIO1234', 'cs_test_VIEJA12345678', 'cs_test_APORTE1234567', 'cs_test_CANCELADA1']) {
    assert.equal(await env.PASES.get(`s:${id}`), null, id);
  }
});

test('P03: descargar un audio de pago (d=1) lo entrega pero no empieza los días del pase; escucharlo sí', async () => {
  const a = await (await call('/redeem', { body: { sessionId: 'cs_test_PAGADA123456', deviceId: DEV1 } })).json();
  const t = encodeURIComponent(a.token);
  const baja = await call(`/audio/pago/es/p01_corto.mp3?t=${t}&d=1`, { method: 'GET', origin: null });
  assert.equal(baja.status, 200);
  assert.equal(JSON.parse(await env.PASES.get('s:cs_test_PAGADA123456')).activatedAt, 0, 'descargar no empieza el pase');
  const escucha = await call(`/audio/pago/es/p01_corto.mp3?t=${t}`, { method: 'GET', origin: null });
  assert.equal(escucha.status, 200);
  assert.ok(JSON.parse(await env.PASES.get('s:cs_test_PAGADA123456')).activatedAt > 0, 'escuchar sí lo empieza');
});

test('/evento: cuenta lo permitido, rechaza lo raro y /estadisticas pide la clave', async () => {
  env.STATS_KEY = 'clave-de-estadisticas';
  const ev = (body, origin = ORIGIN) => call('/evento', { body, origin });
  assert.equal((await ev({ e: 'piece_view', p: 'mna_s06_piedra_sol', l: 'es', s: 'MNA' })).status, 204);
  assert.equal((await ev({ e: 'piece_view', p: 'mna_s06_piedra_sol', l: 'es' })).status, 204);
  assert.equal((await ev({ e: 'audio_play', p: 'mna_s06_piedra_sol', l: 'fr', m: 'largo', k: 'mp3' })).status, 204);
  assert.equal((await ev({ e: 'guide_sample', s: 'mna', p: 'mna_s06_piedra_sol', l: 'es' })).status, 204); // toque del botón «Escuchar 30 s» de las guías
  assert.equal((await ev({ e: 'purchase' })).status, 400); // las compras las cuenta el servidor, no la app
  assert.equal((await ev({ e: 'inventado' })).status, 400);
  assert.equal((await ev({ e: 'app_open', s: 'otro' })).status, 400);
  assert.equal((await ev({ e: 'app_open' }, 'https://malo.example')).status, 403);
  assert.equal((await call('/evento', { body: { e: 'app_open' }, origin: null })).status, 403);

  assert.equal((await call('/estadisticas', { method: 'GET', origin: null })).status, 401);
  assert.equal((await call('/estadisticas', { method: 'GET', origin: null, headers: { Authorization: 'Bearer mala' } })).status, 401);
  const r = await call('/estadisticas?dias=7', { method: 'GET', origin: null, headers: { Authorization: 'Bearer clave-de-estadisticas' } });
  const { conteos } = await r.json();
  const hoy = Object.values(conteos)[0];
  assert.equal(hoy['piece_view|mna|mna_s06_piedra_sol|es||'], 1);
  assert.equal(hoy['piece_view||mna_s06_piedra_sol|es||'], 1); // sin sitio: se cuenta sin sitio, no en el primero de la lista
  assert.equal(hoy['audio_play||mna_s06_piedra_sol|fr|largo|mp3'], 1);
  assert.equal(hoy['guide_sample|mna|mna_s06_piedra_sol|es||'], 1);
  // sin dato personal alguno: solo contadores
  assert.ok(!JSON.stringify(conteos).includes('dev_'));
});

// ---- Durable Object simulado: atiende las peticiones de una en una, como el real ----
class FakeContadorNS {
  constructor() {
    this.datos = new Map();
    this.cola = Promise.resolve();
    this.falla = false;
    const storage = {
      get: async (k) => (this.datos.has(k) ? structuredClone(this.datos.get(k)) : undefined),
      put: async (k, v) => { await Promise.resolve(); this.datos.set(k, structuredClone(v)); },
      list: async ({ prefix = '' } = {}) => new Map([...this.datos].filter(([k]) => k.startsWith(prefix)).map(([k, v]) => [k, structuredClone(v)])),
    };
    this.obj = new Contador({ storage });
  }
  idFromName(n) { return n; }
  get() {
    return {
      fetch: (url, init) => {
        if (this.falla) return Promise.reject(new Error('DO caído'));
        const run = this.cola.then(() => this.obj.fetch(new Request(url, init)));
        this.cola = run.catch(() => {});
        return run;
      },
    };
  }
}
const statsGet = (dias = 7) => call(`/estadisticas?dias=${dias}`, { method: 'GET', origin: null, headers: { Authorization: 'Bearer k-stats' } });
const hoy = () => new Date().toISOString().slice(0, 10);

test('contadores exactos: 60 aperturas simultáneas con el Durable Object se cuentan las 60', async () => {
  env.STATS_KEY = 'k-stats';
  env.CONTADOR = new FakeContadorNS();
  await Promise.all(Array.from({ length: 60 }, () => call('/evento', { body: { e: 'app_open', l: 'es', k: 'directo' }, origin: ORIGIN })));
  const r = await (await statsGet()).json();
  assert.equal(r.exacto, true);
  assert.equal(r.conteos[hoy()]['app_open|||es||directo'], 60);
  assert.equal(env.PASES.m.has(`ev:${hoy()}`), false, 'no se escribió el respaldo en KV');
});

test('contadores exactos: los días contados antes con KV se suman, también el día del cambio', async () => {
  env.STATS_KEY = 'k-stats';
  const ayer = new Date(Date.now() - 86400_000).toISOString().slice(0, 10);
  await env.PASES.put(`ev:${ayer}`, JSON.stringify({ c: { 'app_open|||||': 7 } }));
  await env.PASES.put(`ev:${hoy()}`, JSON.stringify({ c: { 'app_open|||||': 5 } }));
  env.CONTADOR = new FakeContadorNS();
  await call('/evento', { body: { e: 'app_open' }, origin: ORIGIN });
  await call('/evento', { body: { e: 'app_open' }, origin: ORIGIN });
  const c = (await (await statsGet()).json()).conteos;
  assert.equal(c[ayer]['app_open|||||'], 7);
  assert.equal(c[hoy()]['app_open|||||'], 7); // 5 de KV + 2 del Durable Object
});

test('contadores exactos: si el Durable Object falla, se cuenta en KV y no se pierde el evento', async () => {
  env.STATS_KEY = 'k-stats';
  env.CONTADOR = new FakeContadorNS();
  env.CONTADOR.falla = true;
  assert.equal((await call('/evento', { body: { e: 'app_open' }, origin: ORIGIN })).status, 204);
  assert.equal(JSON.parse(env.PASES.m.get(`ev:${hoy()}`)).c['app_open|||||'], 1);
});

test('/estadisticas: acepta hasta 400 días y el evento visitor_new se cuenta', async () => {
  env.STATS_KEY = 'k-stats';
  assert.equal((await call('/evento', { body: { e: 'visitor_new', l: 'es' }, origin: ORIGIN })).status, 204);
  const r = await (await statsGet(400)).json();
  assert.equal(r.dias, 400);
  assert.equal(r.exacto, false);
  assert.equal(r.conteos[hoy()]['visitor_new|||es||'], 1);
});

test('/evento: cuenta pantallas, origen y país (el país lo pone el servidor, no la app)', async () => {
  env.STATS_KEY = 'k';
  const ev = (body, headers = {}) => call('/evento', { body, origin: ORIGIN, headers });
  assert.equal((await ev({ e: 'screen_view', k: 'mapa', s: 'MNA' })).status, 204);
  assert.equal((await ev({ e: 'app_open', l: 'es', k: 'buscador' }, { 'CF-IPCountry': 'jp' })).status, 204);
  assert.equal((await ev({ e: 'app_open', l: 'en', k: 'qr' })).status, 204); // sin país: no cuenta país
  assert.equal((await ev({ e: 'visit_country', k: 'MX' })).status, 400); // la app no puede poner el país
  const { conteos } = await (await call('/estadisticas', { method: 'GET', origin: null, headers: { Authorization: 'Bearer k' } })).json();
  const hoy = Object.values(conteos)[0];
  assert.equal(hoy['screen_view|mna||||mapa'], 1);
  assert.equal(hoy['app_open|||es||buscador'], 1);
  assert.equal(hoy['app_open|||en||qr'], 1);
  assert.equal(hoy['visit_country|||||JP'], 1);
  assert.equal(Object.keys(hoy).filter((k) => k.startsWith('visit_country')).length, 1);
  assert.ok(!JSON.stringify(conteos).includes('127.0.0.1'));
});

test('/recorrido: suma el resumen anónimo de una visita, caduca a los 60 días y no admite basura', async () => {
  env.STATS_KEY = 'k';
  const rc = (body) => call('/recorrido', { body, origin: ORIGIN });
  assert.equal((await rc({ p: ['inicio', 'sala', 'ficha'], n: 3, a: 2, c: 80, d: 400, s: ['MNA', 'inventado'], w: true })).status, 204);
  assert.equal((await rc({ p: ['inicio'], n: 1, a: 0, d: 20 })).status, 204);
  assert.equal((await rc({ p: ['inicio', 'cualquier_cosa'] })).status, 400); // solo pantallas conocidas
  assert.equal((await rc({ p: [] })).status, 400);
  assert.equal((await call('/recorrido', { body: { p: ['inicio'] }, origin: 'https://otro.example' })).status, 403);
  assert.equal(env.PASES.lastTtl, 60 * 86400);
  const r = await call('/recorridos', { method: 'GET', origin: null, headers: { Authorization: 'Bearer k' } });
  const { conteos } = await r.json();
  assert.equal(conteos.visitas, 2);
  assert.equal(conteos['ruta|inicio>sala>ficha'], 1);
  assert.equal(conteos['salida|ficha'], 1);
  assert.equal(conteos['audios|0'], 1);
  assert.equal(conteos['audios|2'], 1);
  assert.equal(conteos['minutos|10'], 1);
  assert.equal(conteos['escucha|100'], 1);
  assert.equal(conteos['sitio|mna'], 1);
  assert.equal(conteos.vio_pase, 1);
  assert.equal(Object.keys(conteos).some((k) => k.startsWith('sitio|inventado')), false);
  assert.equal((await call('/recorridos', { method: 'GET', origin: null })).status, 401);
});

test('/contacto: guarda el mensaje 90 días, no admite basura ni bots y lo lee solo quien tiene la clave', async () => {
  env.STATS_KEY = 'k';
  const ct = (body, origin = ORIGIN) => call('/contacto', { body, origin });
  assert.equal((await ct({ t: 'error', m: 'La parada suena cortada', p: 'mna_001', s: 'MNA', l: 'fr', c: 'ana@example.com' })).status, 204);
  assert.equal(env.PASES.lastTtl, 90 * 86400);
  assert.equal((await ct({ m: 'Hola, ¿hay descuento para grupos?' })).status, 204);
  assert.equal((await ct({ m: 'x' })).status, 400); // muy corto
  assert.equal((await ct({ m: 'hola mundo', c: 'no-es-correo' })).status, 400);
  assert.equal((await ct({ m: 'compra ya', web: 'http://spam' })).status, 204); // campo trampa: se ignora
  assert.equal((await ct({ m: 'hola' }, 'https://otro.example')).status, 403);
  const r = await call('/mensajes', { method: 'GET', origin: null, headers: { Authorization: 'Bearer k' } });
  const { total, mensajes } = await r.json();
  assert.equal(total, 2);
  const err = mensajes.find((x) => x.t === 'error');
  assert.equal(err.p, 'mna_001');
  assert.equal(err.s, 'mna');
  assert.equal(err.l, 'fr');
  assert.equal(err.c, 'ana@example.com');
  assert.ok(![...env.PASES.m.keys()].some((k) => k.startsWith('ct:m:') && !env.PASES.m.get(k).includes('"at"')));
  assert.equal((await call('/mensajes', { method: 'GET', origin: null })).status, 401);
  // tope por día
  for (let i = 0; i < 70; i++) await ct({ m: `mensaje número ${i}` });
  assert.equal((await ct({ m: 'uno más' })).status, 429);
});

test('/contacto: la reseña lleva calificación de 1 a 5, frase opcional y permiso de publicación', async () => {
  env.STATS_KEY = 'k';
  const ct = (body) => call('/contacto', { body, origin: ORIGIN });
  assert.equal((await ct({ t: 'resena', r: 5, m: 'Me encantó la ruta', ok: true, s: 'MNA', l: 'es' })).status, 204);
  assert.equal((await ct({ t: 'resena', r: 3 })).status, 204); // solo estrellas
  assert.equal((await ct({ t: 'resena', m: 'sin estrellas' })).status, 400);
  assert.equal((await ct({ t: 'resena', r: 9 })).status, 400);
  assert.equal((await ct({ t: 'resena', r: 0 })).status, 400);
  const { mensajes } = await (await call('/mensajes', { method: 'GET', origin: null, headers: { Authorization: 'Bearer k' } })).json();
  const con = mensajes.find((x) => x.t === 'resena' && x.r === 5);
  assert.equal(con.ok, true);
  assert.equal(con.s, 'mna');
  assert.equal(mensajes.find((x) => x.t === 'resena' && x.r === 3).ok, false);
});

test('/audio y /texto aceptan alemán, portugués e italiano', async () => {
  env.AUDIO = new FakeR2({ 'libre/de/p00_corto.mp3': Buffer.from('DE'), 'libre/pt/p00_corto.mp3': Buffer.from('PT'), 'libre/it/p00_corto.mp3': Buffer.from('IT') });
  for (const l of ['de', 'pt', 'it']) {
    const r = await call(`/audio/libre/${l}/p00_corto.mp3`, { method: 'GET', origin: ORIGIN });
    assert.equal(r.status, 200, l);
    assert.equal(await r.text(), l.toUpperCase());
  }
});

test('una compra nueva se cuenta una sola vez (aunque se canjee otra vez)', async () => {
  env.STATS_KEY = 'k';
  await call('/redeem', { body: { sessionId: 'cs_test_PAGADA123456', deviceId: DEV1, siteId: 'mna' } });
  await call('/redeem', { body: { sessionId: 'cs_test_PAGADA123456', deviceId: DEV2, siteId: 'mna' } });
  const { conteos } = await (await call('/estadisticas', { method: 'GET', origin: null, headers: { Authorization: 'Bearer k' } })).json();
  const claves = Object.entries(Object.values(conteos)[0]).filter(([k]) => k.startsWith('purchase'));
  assert.equal(claves.length, 1);
  assert.equal(claves[0][1], 1);
});

// ---------------------------------------------------------------------------
// Textos de pago
// ---------------------------------------------------------------------------
test('/texto: sin clave, con clave falsa, vencida o cancelada → 401; con clave vigente → el archivo; 404 si no existe', async () => {
  env.AUDIO = new FakeR2({ 'texto/es.json': Buffer.from('{"v":1,"lang":"es","pieces":{}}'), 'texto/en.json': Buffer.from('{"v":1,"lang":"en","pieces":{}}') });
  const red = await (await call('/redeem', { body: { sessionId: 'cs_test_PAGADA123456', deviceId: DEV1, siteId: 'mna' } })).json();
  const pedir = (t, lang = 'es') => call(`/texto/${lang}.json${t === null ? '' : `?t=${encodeURIComponent(t)}`}`, { method: 'GET', origin: ORIGIN });
  assert.equal((await pedir(null)).status, 401);
  assert.equal((await pedir('basura.firma')).status, 401);
  const vencida = await signToken({ site: 'mna', dev: 'x', sid: 'x', exp: Date.now() - 1 }, SECRET);
  assert.equal((await pedir(vencida)).status, 401);
  const ok = await pedir(red.token);
  assert.equal(ok.status, 200);
  assert.match(ok.headers.get('Content-Type'), /application\/json/);
  assert.match(ok.headers.get('Cache-Control'), /private/);
  assert.equal((await ok.json()).lang, 'es');
  assert.equal((await (await pedir(red.token, 'en')).json()).lang, 'en');
  assert.equal((await pedir(red.token, 'fr')).status, 404);
  // la ruta no deja pedir cualquier otro archivo del bucket
  assert.equal((await call(`/texto/..%2Fpago%2Fes%2Fp01_corto.mp3?t=${encodeURIComponent(red.token)}`, { method: 'GET' })).status, 404);
  // cancelado por reembolso: ya no
  env.STRIPE_WEBHOOK_SECRET = WH;
  conSesionPorPago('pi_TXT', 'cs_test_PAGADA123456');
  await enviarWebhook({ type: 'charge.refunded', data: { object: { refunded: true, payment_intent: 'pi_TXT' } } });
  assert.equal((await pedir(red.token)).status, 401);
});

// ---- Códigos de descuento ----
const GOOD = { siteId: 'mna', lang: 'es', deviceId: DEV1, returnUrl: `${ORIGIN}/audioguias-mexico/` };

test('/promo: un código válido devuelve su porcentaje (sin importar mayúsculas)', async () => {
  const r = await call('/promo', { body: { siteId: 'mna', code: 'hotel-demo' } });
  assert.equal(r.status, 200);
  assert.deepEqual(await r.json(), { code: 'HOTEL-DEMO', percentOff: 10 });
});

test('/promo: código que no existe, mal escrito o de monto fijo → promo_invalid', async () => {
  for (const code of ['NOEXISTE', 'a b', '', 'FIJO']) {
    const r = await call('/promo', { body: { siteId: 'mna', code } });
    assert.equal(r.status, 404, code);
    assert.equal((await r.json()).error, 'promo_invalid');
  }
});

test('/promo: un código limitado a otros sitios no sirve en este; uno limitado a este sí', async () => {
  const no = await call('/promo', { body: { siteId: 'mna', code: 'SOLO-OTRO' } });
  assert.equal(no.status, 404);
  assert.equal((await no.json()).error, 'promo_not_for_site');
  const si = await call('/promo', { body: { siteId: 'mna', code: 'SOLO-MNA' } });
  assert.equal(si.status, 200);
});

test('/checkout con código: agrega el descuento a la sesión de Stripe y lo anota', async () => {
  const r = await call('/checkout', { body: { ...GOOD, promo: 'hotel-demo' } });
  assert.equal(r.status, 200);
  const p = new URLSearchParams(stripeCalls[stripeCalls.length - 1].body);
  assert.equal(p.get('discounts[0][promotion_code]'), 'promo_1');
  assert.equal(p.get('metadata[promo]'), 'HOTEL-DEMO');
});

test('/checkout con un código que no sirve: se rechaza y NO se crea el cobro', async () => {
  const r = await call('/checkout', { body: { ...GOOD, promo: 'NOEXISTE' } });
  assert.equal(r.status, 404);
  assert.equal((await r.json()).error, 'promo_invalid');
  assert.equal(stripeCalls.some((c) => c.url.endsWith('/v1/checkout/sessions')), false);
});

test('/checkout sin código no manda descuentos', async () => {
  await call('/checkout', { body: GOOD });
  assert.equal(new URLSearchParams(stripeCalls[stripeCalls.length - 1].body).has('discounts[0][promotion_code]'), false);
});

// ---- Modo de pruebas (ACCESO_LIBRE) ----
test('ACCESO_LIBRE=1: /config avisa free sin llamar a Stripe; textos y audios de pago salen sin pase', async () => {
  env.ACCESO_LIBRE = '1';
  env.AUDIO = new FakeR2({ 'texto/es.json': Buffer.from('{"v":1,"lang":"es","pieces":{}}'), 'pago/es/p01_corto.mp3': Buffer.from('0123456789') });
  const cfgRes = await call('/config', { method: 'GET', origin: ORIGIN });
  assert.equal(cfgRes.status, 200);
  assert.equal((await cfgRes.json()).free, true);
  assert.equal(stripeCalls.length, 0);
  assert.equal((await call('/texto/es.json', { method: 'GET', origin: ORIGIN })).status, 200);
  assert.equal((await call('/audio/pago/es/p01_corto.mp3', { method: 'GET', origin: ORIGIN })).status, 200);
});

test('Sin ACCESO_LIBRE (o en "0"): todo sigue pidiendo pase', async () => {
  env.ACCESO_LIBRE = '0';
  env.AUDIO = new FakeR2({ 'texto/es.json': Buffer.from('{}'), 'pago/es/p01_corto.mp3': Buffer.from('0123456789') });
  assert.equal((await call('/texto/es.json', { method: 'GET', origin: ORIGIN })).status, 401);
  assert.equal((await call('/audio/pago/es/p01_corto.mp3', { method: 'GET', origin: ORIGIN })).status, 401);
});


// ---------------------------------------------------------------------------
// El pase empieza con el primer audio de pago
// ---------------------------------------------------------------------------
const audioGet = (token, method = 'GET') => call(`/audio/pago/es/p01_corto.mp3?t=${encodeURIComponent(token)}`, { method, origin: null });

test('pase nuevo: comprar y bajar el texto NO lo empieza; el primer audio de pago sí', async () => {
  const d = await (await call('/redeem', { body: { sessionId: 'cs_test_PAGADA123456', deviceId: DEV1 } })).json();
  const key = 's:cs_test_PAGADA123456';
  assert.equal(JSON.parse(await env.PASES.get(key)).activatedAt, 0);
  // La comprobación de tamaño (HEAD) no lo empieza
  assert.equal((await audioGet(d.token, 'HEAD')).status, 200);
  assert.equal(JSON.parse(await env.PASES.get(key)).activatedAt, 0);
  const before = Date.now();
  assert.equal((await audioGet(d.token)).status, 200);
  const pass = JSON.parse(await env.PASES.get(key));
  assert.ok(pass.activatedAt >= before && pass.activatedAt <= Date.now());
  // Vence 30 días después de ese primer audio
  const s = await (await call('/status', { body: { token: d.token } })).json();
  assert.equal(s.activated, true);
  assert.ok(Math.abs(s.expiresAt - (pass.activatedAt + 30 * 86400_000)) < 1000);
  // Y la clave nueva que llega ya lleva el vencimiento real
  const fresh = await verifyToken(s.token, SECRET);
  assert.equal(fresh.act, pass.activatedAt);
  assert.equal(fresh.exp, pass.activatedAt + 30 * 86400_000);
});

test('pase nuevo: abrir a leer una parada de pago (/status con start) lo empieza; preguntar el estado sin start no', async () => {
  const d = await (await call('/redeem', { body: { sessionId: 'cs_test_PAGADA123456', deviceId: DEV1 } })).json();
  const key = 's:cs_test_PAGADA123456';
  // Preguntar cómo va el pase, o bajar el texto, no cuenta como uso
  const sin = await (await call('/status', { body: { token: d.token } })).json();
  assert.equal(sin.activated, false);
  assert.notEqual((await call(`/texto/es.json?t=${encodeURIComponent(d.token)}`, { method: 'GET', origin: null })).status, 401); // se entrega (o no existe en la prueba), pero no se niega ni empieza el pase
  assert.equal(JSON.parse(await env.PASES.get(key)).activatedAt, 0);
  // Abrir a leer sí: empieza y la respuesta ya trae la clave con el vencimiento real
  const before = Date.now();
  const con = await (await call('/status', { body: { token: d.token, start: true } })).json();
  const pass = JSON.parse(await env.PASES.get(key));
  assert.ok(pass.activatedAt >= before && pass.activatedAt <= Date.now());
  assert.equal(con.activated, true);
  assert.ok(Math.abs(con.expiresAt - (pass.activatedAt + 30 * 86400_000)) < 1000);
  assert.equal((await verifyToken(con.token, SECRET)).act, pass.activatedAt);
  // Repetirlo no mueve la fecha de inicio
  await call('/status', { body: { token: d.token, start: true } });
  assert.equal(JSON.parse(await env.PASES.get(key)).activatedAt, pass.activatedAt);
});

test('pase empezado: pasados sus 30 días el audio y el texto se niegan aunque la clave vieja siga firmada', async () => {
  const d = await (await call('/redeem', { body: { sessionId: 'cs_test_PAGADA123456', deviceId: DEV1 } })).json();
  assert.equal((await audioGet(d.token)).status, 200);
  const key = 's:cs_test_PAGADA123456';
  const pass = JSON.parse(await env.PASES.get(key));
  pass.activatedAt = Date.now() - 31 * 86400_000;
  await env.PASES.put(key, JSON.stringify(pass));
  assert.equal((await audioGet(d.token)).status, 401);
  assert.equal((await call(`/texto/es.json?t=${encodeURIComponent(d.token)}`, { method: 'GET', origin: null })).status, 401);
});

test('pase sin empezar: pasados 30 días de la compra ya no se puede empezar', async () => {
  const d = await (await call('/redeem', { body: { sessionId: 'cs_test_PAGADA123456', deviceId: DEV1 } })).json();
  const key = 's:cs_test_PAGADA123456';
  const pass = JSON.parse(await env.PASES.get(key));
  pass.boughtAt = Date.now() - 31 * 86400_000;
  await env.PASES.put(key, JSON.stringify(pass));
  assert.equal((await audioGet(d.token)).status, 401);
  assert.equal(JSON.parse(await env.PASES.get(key)).activatedAt, 0);
  const s = await (await call('/status', { body: { token: d.token } })).json();
  assert.equal(s.valid, false);
});

test('segundo teléfono: si el pase ya empezó en el primero, comparte el mismo vencimiento', async () => {
  const a = await (await call('/redeem', { body: { sessionId: 'cs_test_PAGADA123456', deviceId: DEV1 } })).json();
  const b = await (await call('/code', { body: { code: a.code, deviceId: DEV2 } })).json();
  assert.equal(b.activated, false);
  assert.equal((await audioGet(a.token)).status, 200); // empieza en el teléfono 1
  const key = 's:cs_test_PAGADA123456';
  const act = JSON.parse(await env.PASES.get(key)).activatedAt;
  // El teléfono 2 todavía tiene la clave sin fecha, pero el servidor lo reconoce
  assert.equal((await audioGet(b.token)).status, 200);
  assert.equal(JSON.parse(await env.PASES.get(key)).activatedAt, act);
  const c = await (await call('/code', { body: { code: a.code, deviceId: DEV2 } })).json();
  assert.equal(c.activated, true);
  assert.equal(c.expiresAt, act + 30 * 86400_000);
});

test('reembolso: el pase cancelado deja de abrir audios aunque no hubiera empezado', async () => {
  const d = await (await call('/redeem', { body: { sessionId: 'cs_test_PAGADA123456', deviceId: DEV1 } })).json();
  await env.PASES.put('r:' + 'cs_test_PAGADA123456'.slice(-12), '1');
  assert.equal((await audioGet(d.token)).status, 401);
});

test('/recuperar: sin servicio de correo no se ofrece; con él, responde igual haya o no compras', async () => {
  assert.equal((await call('/recuperar', { body: { email: 'a@b.mx' } })).status, 503);
  assert.equal((await (await call('/config', { method: 'GET' })).json()).recovery, undefined);
  env.RESEND_API_KEY = 're_x';
  env.RECOVERY_FROM = 'Xolo <pases@xolotli.com>';
  assert.equal((await (await call('/config', { method: 'GET' })).json()).recovery, true);
  assert.equal((await call('/recuperar', { body: { email: 'mal' } })).status, 400);
});

test('/recuperar: manda el código al correo de la compra, libera los teléfonos y no lo muestra en la respuesta', async () => {
  env.RESEND_API_KEY = 're_x';
  env.RECOVERY_FROM = 'Xolo <pases@xolotli.com>';
  stripeSessions.cs_test_PAGADA123456.customer_details = { email: 'ana@correo.mx' };
  const d = await (await call('/redeem', { body: { sessionId: 'cs_test_PAGADA123456', deviceId: DEV1 } })).json();
  const sent = [];
  const prev = globalThis.fetch;
  globalThis.fetch = async (url, init = {}) => {
    const u = String(url);
    if (u.includes('/v1/checkout/sessions?customer_details')) return new Response(JSON.stringify({ data: [stripeSessions.cs_test_PAGADA123456] }), { status: 200 });
    if (u === 'https://api.resend.com/emails') { sent.push(JSON.parse(init.body)); return new Response('{}', { status: 200 }); }
    return prev(url, init);
  };
  const r = await call('/recuperar', { body: { email: 'ANA@correo.mx', lang: 'en' } });
  assert.equal(r.status, 200);
  const body = await r.json();
  assert.deepEqual(body, { ok: true });
  assert.equal(sent.length, 1);
  assert.deepEqual(sent[0].to, ['ana@correo.mx']);
  assert.ok(sent[0].text.includes(d.code));
  assert.equal(sent[0].subject, 'Your Xolotli pass');
  // Los lugares del pase se liberaron: un teléfono nuevo entra con el código
  assert.equal(JSON.parse(await env.PASES.get('s:cs_test_PAGADA123456')).devices.length, 0);
  // Otro correo: misma respuesta, ningún envío
  const other = await call('/recuperar', { body: { email: 'otro@correo.mx' } });
  assert.deepEqual(await other.json(), { ok: true });
  assert.equal(sent.length, 1);
});

test('aliados: se publican, /aliado no muestra la comisión y el checkout aplica el descuento del hotel', async () => {
  env.CODES_KEY = 'clave-de-codigos';
  env.STATS_KEY = 'clave-de-stats';
  const auth = { Authorization: 'Bearer clave-de-codigos' };
  let r = await call('/admin/aliados', { headers: { Authorization: 'Bearer mala' }, body: { aliados: [] } });
  assert.equal(r.status, 401);
  r = await call('/admin/aliados', { headers: auth, body: { aliados: [{ slug: 'presidente', nombre: 'Hotel Presidente', off: 15, com: 10 }, { slug: 'Mal Slug', off: 10, com: 10 }, { slug: 'apagado', nombre: 'X', off: 5, com: 5, active: false }] } });
  assert.deepEqual(await r.json(), { saved: 2, removed: 0, rejected: ['mal slug'] });
  r = await call('/aliado?slug=presidente', { method: 'GET' });
  assert.deepEqual(await r.json(), { slug: 'presidente', nombre: 'Hotel Presidente', percentOff: 15 });
  assert.equal((await call('/aliado?slug=apagado', { method: 'GET' })).status, 404);
  assert.equal((await call('/aliado?slug=nadie', { method: 'GET' })).status, 404);
  stripeCalls.length = 0;
  r = await call('/checkout', { body: { siteId: 'mna', lang: 'es', deviceId: DEV1, aliado: 'presidente', returnUrl: `${ORIGIN}/audioguias-mexico/` } });
  assert.equal(r.status, 200);
  const coupon = stripeCalls.find((c) => c.url.endsWith('/v1/coupons'));
  assert.equal(new URLSearchParams(coupon.body).get('percent_off'), '15');
  const sess = new URLSearchParams(stripeCalls.find((c) => c.url.endsWith('/v1/checkout/sessions')).body);
  assert.equal(sess.get('discounts[0][coupon]'), 'coupon_aliado_1');
  assert.equal(sess.get('metadata[aliado]'), 'presidente');
  // aliado apagado o inexistente: se avisa, no se cobra completo en silencio
  r = await call('/checkout', { body: { siteId: 'mna', lang: 'es', deviceId: DEV1, aliado: 'apagado', returnUrl: `${ORIGIN}/audioguias-mexico/` } });
  assert.equal(r.status, 404);
  // al republicar sin el aliado, se borra
  r = await call('/admin/aliados', { headers: auth, body: { aliados: [{ slug: 'presidente', nombre: 'Hotel Presidente', off: 20, com: 12 }] } });
  assert.deepEqual(await r.json(), { saved: 1, removed: 1, rejected: [] });
});

test('aliados: la compra con enlace de hotel suma ventas y comisión en el reporte', async () => {
  env.CODES_KEY = 'clave-de-codigos';
  env.STATS_KEY = 'clave-de-stats';
  await call('/admin/aliados', { headers: { Authorization: 'Bearer clave-de-codigos' }, body: { aliados: [{ slug: 'presidente', nombre: 'Hotel Presidente', off: 15, com: 10 }] } });
  stripeSessions.cs_test_ALIADO1234567 = { id: 'cs_test_ALIADO1234567', payment_status: 'paid', created: Math.floor(Date.now() / 1000), currency: 'mxn', amount_total: 8500, metadata: { site_id: 'mna', aliado: 'presidente' } };
  assert.equal((await call('/redeem', { body: { sessionId: 'cs_test_ALIADO1234567', deviceId: DEV1 } })).status, 200);
  await call('/evento', { body: { e: 'ally_visit', k: 'presidente' } });
  await call('/evento', { body: { e: 'ally_visit', k: 'presidente' } });
  assert.equal((await call('/aliados/reporte', { method: 'GET', headers: { Authorization: 'Bearer mala' } })).status, 401);
  const rep = await (await call('/aliados/reporte?dias=30', { method: 'GET', headers: { Authorization: 'Bearer clave-de-stats' } })).json();
  const a = rep.aliados.find((x) => x.slug === 'presidente');
  assert.equal(a.compras, 1);
  assert.equal(a.visitas, 2);
  assert.equal(a.ventas.mxn, 8500);
  assert.equal(a.comision.mxn, 850);
  assert.equal(a.com, 10);
});

test('/analitica: pide la clave, avisa si no está configurada y resume lo que devuelve Cloudflare (cada bloque por separado)', async () => {
  env.STATS_KEY = 'k-stats';
  const get = () => call('/analitica?dias=7', { method: 'GET', origin: null, headers: { Authorization: 'Bearer k-stats' } });
  assert.equal((await call('/analitica', { method: 'GET', origin: null })).status, 401);
  assert.equal((await call('/analitica', { method: 'GET', origin: null, headers: { Authorization: 'Bearer mala' } })).status, 401);
  // Sin token ni cuenta: responde, pero sin configurar
  const sin = await get();
  assert.equal(sin.status, 200);
  assert.deepEqual(await sin.json(), { configurado: false });

  env.CF_ANALYTICS_TOKEN = 'token-de-lectura';
  env.CF_ACCOUNT_ID = 'cuenta123';
  const previo = globalThis.fetch;
  const consultas = [];
  globalThis.fetch = async (url, init = {}) => {
    if (!String(url).startsWith('https://api.cloudflare.com/client/v4/graphql')) return previo(url, init);
    const b = JSON.parse(init.body);
    consultas.push({ auth: init.headers.Authorization, q: b.query, v: b.variables });
    const ok = (acc) => new Response(JSON.stringify({ data: { viewer: { accounts: [acc] } }, errors: null }), { status: 200 });
    if (b.query.includes('rumWebVitalsEventsAdaptiveGroups')) return ok({ rumWebVitalsEventsAdaptiveGroups: [{ count: 40, quantiles: { largestContentfulPaintP75: 1800000, interactionToNextPaintP75: 120000, cumulativeLayoutShiftP75: 0.01 } }] });
    if (b.query.includes('userAgentBrowser')) return new Response(JSON.stringify({ data: null, errors: [{ message: 'unknown field' }] }), { status: 200 });
    if (b.query.includes('requestPath')) return ok({ rumPageloadEventsAdaptiveGroups: [{ count: 30, sum: { visits: 20 }, dimensions: { requestPath: '/guias/museo-frida-kahlo-casa-azul/' } }, { count: 5, sum: { visits: 4 }, dimensions: { requestPath: '/' } }] });
    if (b.query.includes('refererHost')) return ok({ rumPageloadEventsAdaptiveGroups: [{ count: 12, sum: { visits: 9 }, dimensions: { refererHost: 'www.google.com' } }, { count: 3, sum: { visits: 3 }, dimensions: { refererHost: '' } }] });
    return ok({ rumPageloadEventsAdaptiveGroups: [{ count: 9, sum: { visits: 7 }, dimensions: { countryName: 'MX', deviceType: 'mobile' } }] });
  };
  try {
    const r = await get();
    assert.equal(r.status, 200);
    const d = await r.json();
    assert.equal(d.configurado, true);
    assert.equal(d.dias, 7);
    assert.equal(d.paginas[0].clave, '/guias/museo-frida-kahlo-casa-azul/');
    assert.equal(d.paginas[0].cargas, 30);
    assert.equal(d.paginas[0].visitas, 20);
    assert.equal(d.origenes[0].clave, 'www.google.com');
    assert.equal(d.origenes[1].clave, '(vacío)');
    assert.deepEqual(d.vitales, { muestras: 40, lcp_ms: 1800, inp_ms: 120, cls: 0.01 });
    // Un bloque que falla no tira a los demás: navegadores queda vacío y se avisa
    assert.deepEqual(d.navegadores, []);
    assert.ok(d.avisos.some((a) => a.startsWith('navegadores:')));
    assert.ok(consultas.every((c) => c.auth === 'Bearer token-de-lectura' && c.v.cuenta === 'cuenta123'));
    // El token no sale nunca en la respuesta
    assert.ok(!JSON.stringify(d).includes('token-de-lectura'));
  } finally {
    globalThis.fetch = previo;
  }
});

test('dispositivo anónimo: solo listas cerradas, solo en los eventos permitidos y desglose de la visita', async () => {
  env.STATS_KEY = 'k';
  const ev = (body) => call('/evento', { body, origin: ORIGIN });
  assert.equal((await ev({ e: 'app_open', l: 'es', k: 'directo', d: 'ios-safari' })).status, 204);
  assert.equal((await ev({ e: 'app_open', l: 'es', k: 'directo', d: 'ios-safari' })).status, 204);
  assert.equal((await ev({ e: 'app_open', l: 'es', k: 'directo', d: 'Mozilla/5.0 (iPhone)' })).status, 204); // texto libre: se ignora
  assert.equal((await ev({ e: 'app_error', k: 'red', d: 'android-chrome' })).status, 204);
  assert.equal((await ev({ e: 'piece_view', p: 'mna_s06_piedra_sol', l: 'es', d: 'ios-safari' })).status, 204); // este evento no lleva dispositivo
  const rc = (body) => call('/recorrido', { body, origin: ORIGIN });
  assert.equal((await rc({ p: ['inicio', 'ficha'], n: 2, a: 1, c: 80, d: 400, w: true, o: 'ios-safari', x: false, i: 'en' })).status, 204);
  assert.equal((await rc({ p: ['inicio'], n: 1, a: 0, d: 20, o: 'android-chrome', x: true, i: 'es' })).status, 204);
  assert.equal((await rc({ p: ['inicio'], n: 1, a: 0, d: 20, o: 'raro-raro', i: 'xx1' })).status, 204); // sin dispositivo válido: cuenta la visita, no el desglose

  const est = await (await call('/estadisticas?dias=7', { method: 'GET', origin: null, headers: { Authorization: 'Bearer k' } })).json();
  const hoy = Object.values(est.conteos)[0];
  assert.equal(hoy['app_open|||es||directo|ios-safari'], 2);
  assert.equal(hoy['app_open|||es||directo'], 1);
  assert.equal(hoy['app_error|||||red|android-chrome'], 1);
  assert.equal(hoy['piece_view||mna_s06_piedra_sol|es||'], 1);
  assert.equal(Object.keys(hoy).some((k) => k.startsWith('piece_view') && k.includes('ios')), false);

  const { conteos: c } = await (await call('/recorridos', { method: 'GET', origin: null, headers: { Authorization: 'Bearer k' } })).json();
  assert.equal(c.visitas, 3);
  assert.equal(c['so|ios'], 1);
  assert.equal(c['so|android'], 1);
  assert.equal(c['nav|safari'], 1);
  assert.equal(c['dispositivo|ios-safari'], 1);
  assert.equal(c['modo|instalada'], 1);
  assert.equal(c['modo|navegador'], 1);
  assert.equal(c['so_audios|ios|1'], 1);
  assert.equal(c['so_audios|android|0'], 1);
  assert.equal(c['so_minutos|ios|10'], 1);
  assert.equal(c['so_escucha|ios|100'], 1);
  assert.equal(c['so_pase|ios'], 1);
  assert.equal(c['so_instalada|android'], 1);
  assert.equal(c['so_salida|ios|ficha'], 1);
  assert.equal(c['idioma_tel|en'], 1);
  assert.equal(c['idioma_tel|es'], 1);
  assert.equal(Object.keys(c).some((k) => k.includes('raro') || k.includes('xx1')), false);
  assert.equal(c['audios|0'], 2); // los desgloses de siempre no cambian
});

// ---- «Paga lo que valió» (pago voluntario) ----
const aporte = (body) => call('/aporte', { body: { siteId: 'mna', lang: 'es', monto: 100, moneda: 'mxn', returnUrl: `${ORIGIN}/sitio/mna`, ...body } });

test('/aporte: apagado no cobra ni se anuncia; encendido ofrece solo los montos de la lista', async () => {
  assert.equal((await aporte()).status, 503);
  assert.equal('aportes' in (await (await call('/config', { method: 'GET' })).json()), false);
  env.APORTES = '1';
  env.ACCESO_LIBRE = '1';
  assert.deepEqual((await (await call('/config', { method: 'GET' })).json()).aportes, { mxn: [50, 100, 200], usd: [3, 5, 10] });
  for (const malo of [{ monto: 1 }, { monto: 100.5 }, { monto: '100' }, { moneda: 'eur' }, { siteId: 'nada' }, { returnUrl: 'https://malo.example/' }]) assert.equal((await aporte(malo)).status, 400);
  assert.equal(stripeCalls.length, 0);
});

test('/aporte: manda a Stripe el monto elegido, en su idioma, y nunca lleva site_id (no se puede canjear como pase)', async () => {
  env.APORTES = '1';
  const r = await aporte({ lang: 'de', monto: 5, moneda: 'usd' });
  assert.match((await r.json()).url, /^https:\/\/checkout\.stripe\.com\//);
  const p = new URLSearchParams(stripeCalls[0].body);
  assert.equal(p.get('line_items[0][price_data][unit_amount]'), '500');
  assert.equal(p.get('line_items[0][price_data][currency]'), 'usd');
  assert.equal(p.get('locale'), 'de');
  assert.equal(p.get('metadata[tipo]'), 'aporte');
  assert.equal(p.get('metadata[site_id]'), null);
  assert.equal(p.get('success_url'), `${ORIGIN}/sitio/mna?aporte=ok&session_id={CHECKOUT_SESSION_ID}`);
});

test('un aporte pagado se cuenta una sola vez y no sirve como pase; uno sin pagar no cuenta', async () => {
  env.APORTES = '1';
  const now = Math.floor(Date.now() / 1000);
  stripeSessions.cs_test_APORTE1234567 = { id: 'cs_test_APORTE1234567', payment_status: 'paid', created: now, amount_total: 10000, currency: 'mxn', metadata: { tipo: 'aporte', aporte_sitio: 'mna' } };
  stripeSessions.cs_test_APORTENO12345 = { ...stripeSessions.cs_test_APORTE1234567, id: 'cs_test_APORTENO12345', payment_status: 'unpaid' };
  assert.equal((await call('/aporte/confirmar', { body: { sessionId: 'cs_test_APORTE1234567' } })).status, 200);
  assert.equal((await call('/aporte/confirmar', { body: { sessionId: 'cs_test_APORTE1234567' } })).status, 200);
  assert.equal((await call('/aporte/confirmar', { body: { sessionId: 'cs_test_APORTENO12345' } })).status, 402);
  assert.equal((await call('/aporte/confirmar', { body: { sessionId: 'cs_test_PAGADA123456' } })).status, 402);
  const dia = JSON.parse(await env.PASES.get(`ev:${new Date().toISOString().slice(0, 10)}`)).c;
  assert.deepEqual(Object.entries(dia).filter(([k]) => k.startsWith('aporte_ok')), [['aporte_ok|mna||||mxn100', 1]]);
  assert.equal((await call('/redeem', { body: { sessionId: 'cs_test_APORTE1234567', deviceId: DEV1 } })).status, 403);
  assert.equal((await call('/evento', { body: { e: 'aporte_ok', s: 'mna', k: 'mxn100' } })).status, 400);
});

// ---------------------------------------------------------------------------
// Correo con el pase al terminar la compra
// ---------------------------------------------------------------------------
import { IDIOMAS_CORREO, correoDeCompra, enlaceDelPase } from '../src/correoCompra.js';

/** Servicio de correo simulado: guarda lo que se manda y contesta con `estado` (0 = sin conexión). */
function conCorreo(estado = 200) {
  env.STRIPE_WEBHOOK_SECRET = WH;
  env.RESEND_API_KEY = 're_x';
  env.RECOVERY_FROM = 'Xolotli <pases@xolotli.com>';
  const buzon = { estado, enviados: [] };
  const previa = globalThis.fetch;
  globalThis.fetch = async (url, init = {}) => {
    if (String(url) !== 'https://api.resend.com/emails') return previa(url, init);
    if (!buzon.estado) throw new Error('sin conexión');
    const cuerpo = JSON.parse(init.body);
    if (buzon.sinImagenes && cuerpo.attachments) return new Response('{}', { status: 422 });
    buzon.enviados.push({ ...cuerpo, unico: init.headers['Idempotency-Key'] });
    return new Response('{}', { status: buzon.estado });
  };
  return buzon;
}
const compra = (extra = {}, type = 'checkout.session.completed') => ({
  type,
  data: { object: { id: 'cs_test_PAGADA123456', payment_status: 'paid', created: Math.floor(Date.now() / 1000), metadata: { site_id: 'mna' }, customer_details: { email: 'Ana@Correo.mx' }, locale: 'es-419', currency: 'mxn', ...extra } },
});

test('compra: el pase llega al correo con su enlace y su código, y ese código abre el pase en un teléfono que nunca volvió de Stripe', async () => {
  const buzon = conCorreo();
  const r = await enviarWebhook(compra());
  assert.equal(r.status, 200);
  const respuesta = await r.json();
  assert.deepEqual(respuesta, { received: true, pass: true, correo: 'enviado' });
  const { code } = JSON.parse(await env.PASES.get('s:cs_test_PAGADA123456'));
  assert.equal(buzon.enviados.length, 1);
  const m = buzon.enviados[0];
  assert.deepEqual(m.to, ['ana@correo.mx']);
  assert.equal(m.reply_to, 'contacto@xolotli.com');
  assert.equal(m.unico, 'compra/cs_test_PAGADA123456');
  assert.match(m.subject, /^Tu pase de Xolotli/);
  for (const parte of [m.text, m.html]) assert.ok(parte.includes(code));
  const enlace = m.text.match(/https:\/\/\S+/)[0];
  assert.equal(new URL(enlace).searchParams.get('pase'), code);
  assert.equal(new URL(enlace).searchParams.get('idioma'), 'es');
  // Segundo teléfono: enlace sin idioma (cada quien el suyo) y el QR como imagen dentro del correo
  assert.ok(m.text.includes(`?pase=${code}`));
  assert.ok(m.html.includes('src="cid:qr-segundo-telefono"'));
  assert.equal(m.attachments.length, 1);
  assert.equal(m.attachments[0].content_id, 'qr-segundo-telefono');
  assert.equal(Buffer.from(m.attachments[0].content, 'base64').subarray(0, 3).toString(), 'GIF');
  const activado = await call('/code', { body: { code: new URL(enlace).searchParams.get('pase'), deviceId: DEV2, siteId: '' } });
  assert.equal(activado.status, 200);
  assert.equal((await activado.json()).activated, false, 'activarlo no empieza los 30 días');
});

test('compra: aviso repetido o pase ya canjeado en la app → un solo correo', async () => {
  const buzon = conCorreo();
  const red = await (await call('/redeem', { body: { sessionId: 'cs_test_PAGADA123456', deviceId: DEV1 } })).json();
  await enviarWebhook(compra());
  const otra = await enviarWebhook(compra());
  assert.equal((await otra.json()).correo, 'ya');
  assert.equal(buzon.enviados.length, 1);
  assert.ok(buzon.enviados[0].text.includes(red.code));
  assert.deepEqual(JSON.parse(await env.PASES.get('s:cs_test_PAGADA123456')).devices, [DEV1], 'el teléfono que ya entró se conserva');
});

test('compra: si el correo falla por algo pasajero, Stripe vuelve a avisar y entonces sí sale; el pase ya existía', async () => {
  for (const estado of [0, 429, 500]) {
    env.PASES = new FakeKV();
    const buzon = conCorreo(estado);
    assert.equal((await enviarWebhook(compra())).status, 500, String(estado));
    assert.ok(await env.PASES.get('s:cs_test_PAGADA123456'));
    buzon.estado = 200;
    buzon.enviados.length = 0;
    assert.equal((await (await enviarWebhook(compra())).json()).correo, 'enviado');
    assert.equal(buzon.enviados.length, 1);
  }
});

test('compra: sin servicio de correo, sin dirección o con una dirección rechazada, el pase se crea y Stripe no insiste', async () => {
  conCorreo(422);
  assert.deepEqual(await (await enviarWebhook(compra())).json(), { received: true, pass: true, correo: 'no' });
  env.PASES = new FakeKV();
  const buzon = conCorreo();
  assert.equal((await (await enviarWebhook(compra({ customer_details: null }))).json()).correo, 'no');
  delete env.RESEND_API_KEY;
  assert.equal((await (await enviarWebhook(compra())).json()).correo, 'no');
  assert.equal(buzon.enviados.length, 0);
  assert.ok(await env.PASES.get('s:cs_test_PAGADA123456'));
});

test('compra: no se manda ningún pase si no está pagada o si ya se devolvió el dinero', async () => {
  const buzon = conCorreo();
  await enviarWebhook(compra({ payment_status: 'unpaid' }));
  await env.PASES.put(`r:${'cs_test_PAGADA123456'.slice(-12)}`, '1');
  await enviarWebhook(compra());
  assert.equal(buzon.enviados.length, 0);
  // El pago que se confirma más tarde también manda el correo
  await env.PASES.delete(`r:${'cs_test_PAGADA123456'.slice(-12)}`);
  await enviarWebhook(compra({ locale: 'pt-BR' }, 'checkout.session.async_payment_succeeded'));
  assert.equal(buzon.enviados.length, 1);
  assert.match(buzon.enviados[0].subject, /^Seu passe Xolotli/);
});

test('correo de la compra: existe en los 8 idiomas, con enlace, código y reglas, y no deja pasar HTML en el nombre', () => {
  assert.deepEqual(IDIOMAS_CORREO.slice().sort(), ['de', 'en', 'es', 'fr', 'it', 'ja', 'pl', 'pt']);
  assert.equal(enlaceDelPase({ base: 'https://xolotli.com/', sitio: 'teotihuacan', idioma: 'en', codigo: 'ABCD-2345' }), 'https://xolotli.com/sitio/teotihuacan?idioma=en&pase=ABCD-2345');
  assert.equal(enlaceDelPase({ base: 'https://xolotli.com', sitio: '', idioma: 'es', codigo: 'ABCD-2345' }), 'https://xolotli.com/?idioma=es&pase=ABCD-2345');
  const vistos = new Set();
  for (const idioma of IDIOMAS_CORREO) {
    const enlace = enlaceDelPase({ base: 'https://xolotli.com', sitio: 'teotihuacan', idioma, codigo: 'ABCD-2345' });
    const m = correoDeCompra({ idioma, nombre: 'Teotihuacán <b>', codigo: 'ABCD-2345', enlace, dias: 30, plazo: 21, telefonos: 2 });
    vistos.add(m.subject);
    assert.ok(m.text.includes(enlace) && m.text.includes('ABCD-2345'), idioma);
    assert.ok(m.html.includes(enlace.replace('&', '&amp;')) && m.html.includes(`lang="${idioma}"`), idioma);
    for (const n of ['30', '21', '2']) assert.ok(m.text.split('\n').some((l) => new RegExp(`\\b${n}\\b`).test(l)), `${idioma}: ${n}`);
    assert.ok(!m.html.includes('<b>'), idioma);
    assert.ok(!/undefined|NaN/.test(m.text + m.html), idioma);
  }
  assert.equal(vistos.size, 8);
});

import { makeCode } from '../src/codigo.js';

test('código del pase: al azar, siempre con letras y números, sin caracteres que se confundan y sin repetirse', () => {
  const vistos = new Set();
  const usados = new Set();
  for (let i = 0; i < 20000; i++) {
    const c = makeCode();
    assert.match(c, /^[A-HJKMNP-Z2-9]{4}-[A-HJKMNP-Z2-9]{4}$/);
    assert.match(c, /[A-Z]/);
    assert.match(c, /[2-9]/);
    vistos.add(c);
    for (const x of c.replace('-', '')) usados.add(x);
  }
  assert.equal(vistos.size, 20000);
  assert.equal(usados.size, 31, 'se usan todos los caracteres');
  // Si el azar da solo letras (o solo números), se vuelve a tirar
  const tiradas = [new Uint8Array(8).fill(0), new Uint8Array(8).fill(30), Uint8Array.from([255, 0, 23, 1, 24, 2, 25, 3]), Uint8Array.from([26, 0, 0, 0, 0, 0, 0, 0])];
  assert.equal(makeCode(() => tiradas.shift()), 'A2B3-C4D5');
});

test('correo de la compra: sección del segundo teléfono en los 7 idiomas; si el pase es de un solo teléfono, no sale', () => {
  const base = { nombre: 'Teotihuacán', codigo: 'ABCD-2345', dias: 30, plazo: 30 };
  const enlaceSegundo = enlaceDelPase({ base: 'https://xolotli.com', sitio: 'teotihuacan', codigo: 'ABCD-2345' });
  assert.equal(enlaceSegundo, 'https://xolotli.com/sitio/teotihuacan?pase=ABCD-2345');
  for (const idioma of IDIOMAS_CORREO) {
    const enlace = enlaceDelPase({ base: 'https://xolotli.com', sitio: 'teotihuacan', idioma, codigo: 'ABCD-2345' });
    const m = correoDeCompra({ ...base, idioma, enlace, enlaceSegundo, telefonos: 2 });
    assert.ok(m.html.includes('cid:qr-segundo-telefono') && m.html.includes(`>${enlaceSegundo}</a>`), idioma);
    assert.ok(m.text.includes(enlaceSegundo) && !/QR/.test(m.text), `${idioma}: el texto sin imagen no habla de un QR`);
    assert.ok(!/undefined|NaN/.test(m.text + m.html), idioma);
    const uno = correoDeCompra({ ...base, idioma, enlace, enlaceSegundo, telefonos: 1 });
    assert.ok(!uno.attachments && !uno.html.includes('cid:') && !uno.text.includes(enlaceSegundo), idioma);
  }
});

test('compra: si el servicio de correo rechaza la imagen del QR, el pase sale igual, sin imagen y con su enlace', async () => {
  const buzon = conCorreo();
  buzon.sinImagenes = true;
  assert.equal((await (await enviarWebhook(compra())).json()).correo, 'enviado');
  assert.equal(buzon.enviados.length, 1);
  const { code } = JSON.parse(await env.PASES.get('s:cs_test_PAGADA123456'));
  const m = buzon.enviados[0];
  assert.ok(!m.attachments && !m.html.includes('cid:') && !/QR/.test(m.html));
  assert.ok(m.html.includes(code) && m.html.includes(`?pase=${code}`));
  assert.equal(m.unico, 'compra/cs_test_PAGADA123456/sin-qr');
});
