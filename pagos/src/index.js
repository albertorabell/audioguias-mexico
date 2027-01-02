// Servidor de pagos y de audios de pago de Audioguías México (Cloudflare Worker).
//
//   POST /checkout   crea una sesión de pago de Stripe y devuelve la dirección a donde mandar al visitante
//   POST /promo      revisa un código de descuento (porcentaje) para un sitio, sin cobrar nada
//   POST /redeem     el visitante regresó de pagar: se confirma con Stripe y se le da una clave de acceso
//   POST /code       un segundo dispositivo entra con el código corto del pase
//   POST /status     revisa si una clave sigue vigente
//   POST /stripe-webhook  Stripe avisa de compras (se crea el pase y se manda al correo de la compra) y de reembolsos o disputas (el pase se cancela solo)
//   POST /evento      la app cuenta (sin datos personales) qué se usa: obra vista, audio, pantalla del pase...
//   POST /recorrido    al cerrar la app, el resumen anónimo de la visita (pantallas, audios, duración, tipo de dispositivo); sin identificador
//   GET  /recorridos   resumen de esas visitas (solo con la clave STATS_KEY); se borran a los 60 días
//   GET  /analitica   visitas a las páginas públicas, de dónde llegan y Core Web Vitals, de Cloudflare Web Analytics (solo con STATS_KEY; pide los secretos CF_ANALYTICS_TOKEN y CF_ACCOUNT_ID)
//   POST /contacto     mensaje o reporte de error del formulario de la app; se guarda 90 días y avisa por correo
//   GET  /mensajes     esos mensajes (solo con la clave STATS_KEY)
//   GET  /estadisticas  resumen de esos conteos (solo con la clave STATS_KEY)
//   GET  /aliado?slug=  nombre y descuento de un hotel/aliado activo (público; nunca la comisión)
//   POST /admin/aliados  el robot de GitHub publica la hoja ALIADOS (descuento y comisión de cada uno); solo con CODES_KEY
//   GET  /aliados/reporte  visitas, compras y comisión por aliado (solo con la clave STATS_KEY)
//   GET  /config     precios y forma de acceso (del sitio pedido con ?site=, o los de Stripe si no hay tabla) y reglas del pase
//   POST /admin/codigos  el robot de GitHub publica los códigos de acceso (hoja CODIGOS); solo con la clave CODES_KEY
//   GET  /admin/canjes   reporte de cuántas veces se usó cada código de acceso (solo con la clave CODES_KEY)
//   POST /aporte         «Paga lo que valió»: pago voluntario que no abre ni cierra nada (apagado con APORTES = "0"); ver aportes.js
//   POST /aporte/confirmar  la persona regresó de Stripe: se comprueba y se cuenta una sola vez
//   POST /recuperar      manda al correo de la compra el código del pase (solo si hay servicio de correo configurado)
//   GET  /audio/libre/<idioma>/<pieza>_<modo>.mp3          audios de piezas gratis (públicos, sin clave)
//   GET  /audio/pago/<idioma>/<pieza>_<modo>.mp3?t=<clave> audios de piezas de pago (solo con clave vigente)
//   (en el bucket R2 están en las carpetas libre/ y pago/ con el mismo nombre)
//   GET  /texto/<idioma>.json?t=<clave>   textos de pago (guiones, retos, mito, ficha técnica): solo con clave vigente
//
// Nada del dinero pasa por aquí: el pago ocurre en la página de Stripe. Este servidor solo pregunta a Stripe
// "¿esta sesión está pagada?" con la clave secreta, y entrega una clave firmada que dura lo que dura el pase.

import { signToken, verifyToken } from './token.js';
import { COMBO, coverageOf, coversSite, getPrecios, siteForPiece, soloCobrar } from './precios.js';
import { MONTOS, aportePagado, aportesActivos, datosDeAporte } from './aportes.js';
import { correoDeCompra, enlaceDelPase } from './correoCompra.js';
import { makeCode } from './codigo.js';

const SESSION_RE = /^cs_(test|live)_[A-Za-z0-9]{10,200}$/;
const DEVICE_RE = /^[A-Za-z0-9_-]{6,64}$/;
const AUDIO_RE = /^\/audio\/(libre|pago)\/(es|en|fr|pl|de|pt|it|ru|ja)\/([A-Za-z0-9_-]+)_(corto|largo)\.mp3$/;
const TEXT_RE = /^\/texto\/(es|en|fr|pl|de|pt|it|ru|ja)\.json$/;
const STRIPE_LOCALES = { es: 'es-419', en: 'en', fr: 'fr', pl: 'pl', de: 'de', pt: 'pt-BR', it: 'it', ru: 'ru', ja: 'ja' };

/** "ES", "es-MX" o "en-US" → "es" / "en". Cualquier otra cosa (incluido "constructor") → "es". */
function normalizeLang(v) {
  const l = typeof v === 'string' ? v.toLowerCase().slice(0, 2) : '';
  return Object.hasOwn(STRIPE_LOCALES, l) ? l : 'es';
}

// ---------------------------------------------------------------------------
// Configuración
// ---------------------------------------------------------------------------
function settings(env) {
  const list = (v, d) => String(v ?? d).split(',').map((s) => s.trim()).filter(Boolean);
  const num = (v, d) => {
    const n = parseInt(v, 10);
    return Number.isFinite(n) && n > 0 ? n : d;
  };
  return {
    origins: list(env.ALLOWED_ORIGINS, ''),
    sites: list(env.SITE_IDS, 'mna').map((x) => x.toLowerCase()),
    // Duración del pase en días. PASS_DAYS manda; PASS_HOURS se acepta por compatibilidad (se redondea a días hacia arriba)
    days: env.PASS_DAYS ? num(env.PASS_DAYS, 30) : env.PASS_HOURS ? Math.max(1, Math.ceil(num(env.PASS_HOURS, 720) / 24)) : 30,
    maxDevices: num(env.MAX_DEVICES, 2),
    // Cuántos días después de pagar se puede canjear por primera vez (el pase empieza a contar al canjear)
    sessionDays: num(env.SESSION_MAX_DAYS, 30),
    // Modo de pruebas: con "1" todo el contenido de pago se entrega sin pase (no se necesita Stripe)
    free: String(env.ACCESO_LIBRE ?? '0').trim() === '1',
    // Con el cobro encendido: qué sitios se cobran. Vacío = todos los que la hoja marca como de pago; con ids, los demás quedan gratis
    paySites: list(env.SITIOS_DE_PAGO, '').map((x) => x.toLowerCase()),
  };
}

const DAY_MS = 86_400_000;
/** Horas de un pase (para lo que aún se cuenta en horas: códigos de acceso, respuesta de /config). */
const hoursOf = (cfg) => cfg.days * 24;

/**
 * Estado de un pase. El pase de 30 días (o el que diga su combo) EMPIEZA con el primer audio de pago:
 *  - sin empezar: se puede empezar hasta `sessionDays` después de comprar; pasado ese plazo vence sin haberse usado.
 *  - empezado: dura `days` desde `activatedAt`.
 * Los pases viejos (sin `days`) siguen venciendo en `expiresAt`.
 */
export function passState(pass, cfg, now = Date.now()) {
  if (!pass) return { active: false, pending: false, expiresAt: 0 };
  if (pass.revoked) return { active: false, pending: false, expiresAt: pass.expiresAt || 0, revoked: true };
  if (!pass.days) return { active: (pass.expiresAt || 0) > now, pending: false, expiresAt: pass.expiresAt || 0 };
  if (pass.activatedAt) {
    const expiresAt = pass.activatedAt + pass.days * DAY_MS;
    return { active: expiresAt > now, pending: false, expiresAt, activatedAt: pass.activatedAt };
  }
  const startBy = (pass.boughtAt || pass.createdAt || now) + cfg.sessionDays * DAY_MS;
  // Cota máxima de la clave mientras no ha empezado: el servidor revisa el pase en cada audio de pago, así que esta fecha solo acota
  return { active: startBy > now, pending: true, startBy, expiresAt: startBy + pass.days * DAY_MS, activatedAt: 0 };
}

/** Pase nuevo. `days` sale del combo (si lo trae) o de la duración general. */
function newPass(cfg, book, site, extra = {}) {
  const now = Date.now();
  const days = Math.max(1, Math.round(extra.days || book?.table?.combos[site]?.dias || cfg.days));
  const { days: _d, ...rest } = extra;
  return { site, devices: [], createdAt: now, boughtAt: extra.boughtAt || now, days, activatedAt: 0, expiresAt: 0, code: makeCode(), ...rest };
}

/**
 * Qué sitios existen y cuánto cuestan. Con tabla de precios (PRECIOS_URL) manda la tabla; sin ella, la lista fija SITE_IDS.
 * `ids` incluye "todos" cuando hay pase combinado.
 */
async function loadBook(env, cfg) {
  const table = soloCobrar(await getPrecios(env), cfg.paySites);
  const ids = new Set(table ? [...Object.keys(table.sites), ...Object.keys(table.combos)] : cfg.sites);
  return { table, ids, first: table ? Object.keys(table.sites)[0] : cfg.sites[0] };
}

/** ¿Este sitio es gratis para todos? (columna `acceso` = gratis) */
const isFreeSite = (book, site) => book.table?.sites[site]?.acceso === 'gratis';

/** ¿El pase de este «sitio» (un sitio o un pase combinado) abre ese sitio? Sin tabla de precios solo cuenta el mismo sitio, y "todos". */
const covers = (book, passSite, site) => coversSite(book.table, passSite, site);

/**
 * ¿La clave sirve para esta pieza? El sitio de la clave debe ser el de la pieza, o un pase combinado que lo incluya.
 * Sin tabla de precios no se puede saber a qué sitio pertenece la pieza, y vale lo de siempre: que el sitio de la clave exista.
 */
function tokenAllowsPiece(book, payload, pieceId) {
  if (!payload) return false;
  if (!book.table) return book.ids.has(payload.site);
  const site = siteForPiece(book.table, pieceId);
  return Boolean(site) && covers(book, payload.site, site);
}

function corsHeaders(request, cfg) {
  const origin = request.headers.get('Origin');
  const h = { Vary: 'Origin' };
  if (origin && cfg.origins.includes(origin)) {
    h['Access-Control-Allow-Origin'] = origin;
    h['Access-Control-Allow-Methods'] = 'GET, POST, HEAD, OPTIONS';
    h['Access-Control-Allow-Headers'] = 'Content-Type, Range, Authorization';
    h['Access-Control-Expose-Headers'] = 'Content-Range, Accept-Ranges, Content-Length';
    h['Access-Control-Max-Age'] = '86400';
  }
  return h;
}

const json = (data, status, extra = {}) =>
  new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...extra } });

// ---------------------------------------------------------------------------
// Stripe (llamadas REST directas, sin librerías)
// ---------------------------------------------------------------------------
async function stripeCall(env, method, path, params) {
  const res = await fetch(`https://api.stripe.com/v1/${path}`, {
    method,
    headers: { Authorization: `Bearer ${env.STRIPE_SECRET_KEY}`, ...(params ? { 'Content-Type': 'application/x-www-form-urlencoded' } : {}) },
    body: params ? params.toString() : undefined,
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(body?.error?.message || `Stripe respondió ${res.status}`);
    err.status = res.status;
    err.stripe = body?.error;
    throw err;
  }
  return body;
}

let priceCache = { at: 0, data: null, key: '' };
async function getPrices(env) {
  // La caché se descarta si cambian los identificadores de precio (por ejemplo, de modo de prueba a modo real)
  const key = `${env.STRIPE_PRICE_ID_MXN}|${env.STRIPE_PRICE_ID_USD}`;
  if (priceCache.data && priceCache.key === key && Date.now() - priceCache.at < 3600_000) return priceCache.data;
  const out = {};
  for (const [key, id] of [['mxn', env.STRIPE_PRICE_ID_MXN], ['usd', env.STRIPE_PRICE_ID_USD]]) {
    if (!id || id.startsWith('REEMPLAZA')) continue;
    const p = await stripeCall(env, 'GET', `prices/${encodeURIComponent(id)}`);
    if (typeof p.unit_amount === 'number') out[key] = { amount: p.unit_amount / 100, currency: p.currency };
  }
  priceCache = { at: Date.now(), data: out, key };
  return out;
}

// ---------------------------------------------------------------------------
// Pases (se guardan en KV)
// ---------------------------------------------------------------------------
const normalizeCode = (c) => String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
const codeKey = (c) => `c:${normalizeCode(c)}`;

async function loadPass(env, sessionId) {
  const raw = await env.PASES.get(`s:${sessionId}`);
  return raw ? JSON.parse(raw) : null;
}

// El registro del pase debe vivir MÁS que la ventana en que una sesión pagada todavía se puede canjear
// (sessionDays) más lo que dura el pase. Si se borrara antes, la misma sesión pagada daría otro pase nuevo.
async function savePass(env, cfg, sessionId, pass) {
  // El registro vive hasta el último momento en que el pase podría seguir sirviendo (empezarlo a tiempo + su duración) más un margen
  const st = passState(pass, cfg);
  const last = Math.max(st.expiresAt || 0, Date.now() + (pass.days || cfg.days) * DAY_MS);
  const ttl = Math.max(60, Math.ceil((last - Date.now()) / 1000) + cfg.sessionDays * 86400 + 86400);
  await env.PASES.put(`s:${sessionId}`, JSON.stringify(pass), { expirationTtl: ttl });
}

/** Agrega el dispositivo al pase (si cabe) y devuelve la respuesta con la clave. */
async function grantAccess(env, cfg, book, sessionId, pass, deviceId) {
  if (pass.revoked || (await isRevoked(env, sid12(sessionId)))) return { error: 'revoked', status: 403 };
  const st = passState(pass, cfg);
  if (!st.active) return { error: 'expired', status: 410 };
  if (!pass.devices.includes(deviceId)) {
    if (pass.devices.length >= cfg.maxDevices) return { error: 'device_limit', status: 403 };
    pass.devices.push(deviceId);
    await savePass(env, cfg, sessionId, pass);
  }
  return { status: 200, body: await passGrantBody(env, cfg, book, sessionId, pass, deviceId) };
}

/** La clave y los datos que recibe la app. Mientras el pase no empieza, la clave lleva `act: 0` y el servidor revisa el pase en cada audio de pago. */
async function passGrantBody(env, cfg, book, sessionId, pass, deviceId) {
  const st = passState(pass, cfg);
  const token = await signToken({ sid: sessionId.slice(-12), sess: sessionId, site: pass.site, dev: deviceId, exp: st.expiresAt, act: st.activatedAt || 0 }, env.TOKEN_SECRET);
  return {
    token,
    site: pass.site,
    covers: coverageOf(book.table, pass.site),
    expiresAt: st.expiresAt,
    activated: !st.pending,
    days: pass.days || Math.ceil(cfg.days),
    ...(st.pending ? { startBy: st.startBy } : {}),
    code: pass.code,
    devices: pass.devices.length,
    maxDevices: cfg.maxDevices,
  };
}

/**
 * Antes de entregar un audio o texto de pago con una clave que aún no tiene fecha de inicio (act: 0): se revisa el pase.
 * `activate` = true (audio de pago): si todavía no había empezado, empieza ahora.
 * Devuelve true si el pase sirve.
 */
async function pendingPassAllows(env, cfg, payload, activate) {
  if (payload.act) return true; // ya con fecha de inicio: la clave misma lleva el vencimiento
  if (!payload.sess) return true; // claves anteriores a este cambio: valen lo que dice su fecha
  const pass = await loadPass(env, payload.sess);
  if (!pass) return false;
  let st = passState(pass, cfg);
  if (!st.active) return false;
  if (st.pending && activate) {
    pass.activatedAt = Date.now();
    pass.expiresAt = pass.activatedAt + pass.days * DAY_MS;
    await savePass(env, cfg, payload.sess, pass);
    await countEvent(env, 'pass_start', { s: pass.site });
    st = passState(pass, cfg);
  }
  return st.active;
}


// ---------------------------------------------------------------------------
// Pases cancelados (reembolso o disputa en Stripe)
// ---------------------------------------------------------------------------
const sid12 = (sessionId) => String(sessionId).slice(-12);
const revokedKey = (id12) => `r:${id12}`;

async function isRevoked(env, id12) {
  return Boolean(id12) && (await env.PASES.get(revokedKey(id12))) !== null;
}

/** Cancela el pase de una sesión pagada: deja de abrir audios y textos, y su código deja de funcionar. */
async function revokeSession(env, cfg, sessionId) {
  const ttl = cfg.sessionDays * 86400 + 400 * 86400 + 86400; // más que el pase más largo (un año)
  await env.PASES.put(revokedKey(sid12(sessionId)), '1', { expirationTtl: ttl });
  const pass = await loadPass(env, sessionId);
  if (pass) {
    pass.expiresAt = Date.now();
    pass.revoked = true;
    await savePass(env, cfg, sessionId, pass);
  }
}

/** Comprueba la firma de Stripe ("Stripe-Signature: t=...,v1=...") sobre el cuerpo tal cual llegó. */
export async function verifyStripeSignature(rawBody, header, secret, nowMs = Date.now(), toleranceSec = 300) {
  if (!secret || typeof header !== 'string') return false;
  const parts = header.split(',').map((x) => x.trim().split('='));
  const t = parts.find(([k]) => k === 't')?.[1];
  const sigs = parts.filter(([k]) => k === 'v1').map(([, v]) => v);
  if (!t || !sigs.length || !/^\d+$/.test(t)) return false;
  if (Math.abs(nowMs / 1000 - Number(t)) > toleranceSec) return false;
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const mac = new Uint8Array(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(`${t}.${rawBody}`)));
  const expected = Array.from(mac, (b) => b.toString(16).padStart(2, '0')).join('');
  return sigs.some((sig) => timingSafeEqual(sig, expected));
}

function timingSafeEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

async function handleStripeWebhook(request, env, cfg, cors) {
  const book = await loadBook(env, cfg);
  if (!env.STRIPE_WEBHOOK_SECRET) return json({ error: 'not_configured' }, 503, cors);
  const raw = await request.text();
  if (raw.length > 200_000) return json({ error: 'bad_request' }, 400, cors);
  if (!(await verifyStripeSignature(raw, request.headers.get('Stripe-Signature'), env.STRIPE_WEBHOOK_SECRET))) {
    return json({ error: 'bad_signature' }, 400, cors);
  }
  let event;
  try {
    event = JSON.parse(raw);
  } catch {
    return json({ error: 'bad_request' }, 400, cors);
  }
  const obj = event?.data?.object || {};
  if (event.type === 'checkout.session.completed' && obj.metadata?.tipo === 'aporte') {
    await registrarAporte(env, obj);
    return json({ received: true }, 200, cors);
  }
  // Compra pagada: el pase se crea aquí también, sin esperar a que la persona regrese a la app (cerró la ventana, se le acabó la batería...).
  // El pago con retraso (p. ej. una transferencia) llega después como async_payment_succeeded.
  if ((event.type === 'checkout.session.completed' || event.type === 'checkout.session.async_payment_succeeded') && obj.metadata?.tipo !== 'aporte') {
    if (obj.payment_status !== 'paid' || typeof obj.id !== 'string' || !SESSION_RE.test(obj.id) || !book.ids.has(obj.metadata?.site_id)) return json({ received: true, ignored: true }, 200, cors);
    if (await isRevoked(env, sid12(obj.id))) return json({ received: true, ignored: true }, 200, cors);
    let correo;
    try {
      const pass = await createPassFromSession(env, cfg, book, obj);
      correo = pass ? await mandarCorreoDeCompra(env, cfg, book, obj, pass) : 'no';
    } catch (e) {
      console.error('webhook pase', e.message);
      return json({ error: 'pass_error' }, 500, cors); // Stripe lo reintenta
    }
    // El pase ya existe; solo falló el correo por algo pasajero: Stripe vuelve a avisar y se intenta otra vez
    if (correo === 'reintentar') return json({ error: 'mail_error' }, 500, cors);
    return json({ received: true, pass: true, correo }, 200, cors);
  }
  // Reembolso total o disputa (contracargo): el pase se cancela. Un reembolso parcial no lo cancela.
  const cancels = (event.type === 'charge.refunded' && obj.refunded === true) || event.type === 'charge.dispute.created';
  if (!cancels) return json({ received: true, ignored: true }, 200, cors);
  const paymentIntent = obj.payment_intent;
  if (typeof paymentIntent !== 'string' || !/^pi_[A-Za-z0-9]+$/.test(paymentIntent)) return json({ received: true, ignored: true }, 200, cors);
  let list;
  try {
    list = await stripeCall(env, 'GET', `checkout/sessions?payment_intent=${encodeURIComponent(paymentIntent)}&limit=1`);
  } catch (e) {
    console.error('webhook', e.message);
    return json({ error: 'stripe_error' }, 502, cors); // Stripe lo reintenta
  }
  const session = list?.data?.[0];
  if (!session || !book.ids.has(session.metadata?.site_id)) return json({ received: true, ignored: true }, 200, cors);
  await revokeSession(env, cfg, session.id);
  if (session.metadata?.aliado && /^[a-z0-9_-]{2,20}$/.test(session.metadata.aliado)) await env.PASES.delete(`as:${session.metadata.aliado}:${sid12(session.id)}`);
  await countEvent(env, 'refund', { s: session.metadata.site_id, k: event.type === 'charge.dispute.created' ? 'disputa' : 'reembolso' });
  return json({ received: true, revoked: true }, 200, cors);
}

// ---------------------------------------------------------------------------
// Conteo anónimo de uso. No se guarda IP, ni identificador de dispositivo, ni nada que identifique a una persona:
// solo contadores por día ("obra vista: Piedra del Sol, 12 veces").
// ---------------------------------------------------------------------------
const EVENTS = new Set([
  'app_open', 'piece_view', 'audio_play', 'audio_end', 'paywall_open', 'checkout_start', 'lang_change',
  'route_start', 'tour_done', 'install', 'offline_download', 'search', 'purchase', 'refund', 'code_redeem',
  'screen_view', 'visit_country', 'audio_stop', 'util_si', 'util_no',
  'pass_code_shared', 'sample_play', 'app_error', 'visitor_new',
  'first_audio', 'audio_error', 'paywall_block', 'free_end', 'route_stop', 'ally_visit', 'second_audio', 'pass_start', 'pass_recover', 'guide_sample', 'sample_tap', 'sample_half', 'review',
  'aporte_ver', 'aporte_ir', 'aporte_ok', 'compra_origen',
]);
const PIECE_RE = /^[a-z0-9_]{3,60}$/;
// Dispositivo anónimo: «sistema-navegador» con listas cerradas (nada del texto del navegador ni del modelo).
const OS_LIST = new Set(['ios', 'android', 'escritorio', 'otro']);
const BROWSER_LIST = new Set(['safari', 'chrome', 'firefox', 'edge', 'samsung', 'webview', 'otro']);
/** «ios-safari» → «ios-safari»; cualquier otra cosa → ''. */
function cleanDevice(v) {
  const m = typeof v === 'string' ? /^([a-z]{3,10})-([a-z]{3,10})$/.exec(v) : null;
  return m && OS_LIST.has(m[1]) && BROWSER_LIST.has(m[2]) ? v : '';
}
// Solo estos eventos llevan el dispositivo en su clave (los demás se multiplicarían por obra e idioma y llenarían el día).
const DEVICE_EVENTS = new Set(['app_open', 'app_error', 'audio_error', 'first_audio', 'second_audio', 'paywall_open', 'checkout_start', 'install', 'sample_tap', 'guide_sample', 'sample_half']);
const DAILY_KEY_LIMIT = 3000;


/**
 * Suma 1 a un contador del día.
 * Con el Durable Object CONTADOR el conteo es EXACTO: todas las sumas pasan una por una por el mismo objeto, así que no se pierde ninguna en un pico de visitas.
 * Sin ese objeto (o si falla) se usa el respaldo en KV, que es aproximado: dos sumas exactamente simultáneas pueden contarse como una.
 */
async function countEvent(env, name, f = {}) {
  if (!EVENTS.has(name)) return;
  const field = (v, re) => (typeof v === 'string' && re.test(v) ? v : '');
  const parts = [name, field(f.s, /^[a-z0-9_-]{1,40}$/i).toLowerCase(), field(f.p, PIECE_RE), field(f.l, /^[a-z]{2}$/), field(f.m, /^(corto|largo)$/), field(f.k, /^[a-z0-9_-]{1,20}$/i)];
  const dev = DEVICE_EVENTS.has(name) ? cleanDevice(f.d) : '';
  if (dev) parts.push(dev); // séptimo campo; sin dispositivo la clave queda igual que siempre
  const key = parts.join('|');
  const day = new Date().toISOString().slice(0, 10);
  if (env.CONTADOR) {
    try {
      const res = await contador(env).fetch('https://contador/sumar', { method: 'POST', body: JSON.stringify({ day, key }) });
      if (res.ok) return;
    } catch (e) {
      console.error('contador', e && e.message);
    }
  }
  try {
    const dk = `ev:${day}`;
    const raw = await env.PASES.get(dk);
    const doc = raw ? JSON.parse(raw) : { c: {} };
    sumarEnDia(doc, key);
    await env.PASES.put(dk, JSON.stringify(doc), { expirationTtl: 400 * 86400 });
  } catch (e) {
    console.error('evento', e && e.message);
  }
}

const contador = (env) => env.CONTADOR.get(env.CONTADOR.idFromName('global'));

/** Suma 1 a una clave del documento de un día; pasado el límite de claves distintas, cuenta en «_descartados». */
function sumarEnDia(doc, key) {
  if (!(key in doc.c) && Object.keys(doc.c).length >= DAILY_KEY_LIMIT) doc.c['_descartados'] = (doc.c['_descartados'] || 0) + 1;
  else doc.c[key] = (doc.c[key] || 0) + 1;
}

/**
 * Durable Object con los contadores por día (clave "d:AAAA-MM-DD"). Un solo objeto atiende las sumas de una en una
 * (Cloudflare no deja entrar otra petición mientras lee y escribe), por eso no se pierde ningún conteo.
 */
export class Contador {
  constructor(state) {
    this.state = state;
  }
  async fetch(request) {
    const url = new URL(request.url);
    const body = request.method === 'POST' ? await request.json().catch(() => null) : null;
    if (url.pathname === '/sumar' && body && /^\d{4}-\d{2}-\d{2}$/.test(body.day) && typeof body.key === 'string' && body.key.length < 200) {
      const k = `d:${body.day}`;
      const doc = (await this.state.storage.get(k)) || { c: {} };
      sumarEnDia(doc, body.key);
      await this.state.storage.put(k, doc);
      return new Response('ok');
    }
    if (url.pathname === '/leer' && body && /^\d{4}-\d{2}-\d{2}$/.test(body.desde) && /^\d{4}-\d{2}-\d{2}$/.test(body.hasta)) {
      const out = {};
      const todos = await this.state.storage.list({ prefix: 'd:' });
      for (const [k, v] of todos) {
        const day = k.slice(2);
        if (day >= body.desde && day <= body.hasta) out[day] = v.c;
      }
      return new Response(JSON.stringify(out), { headers: { 'Content-Type': 'application/json' } });
    }
    return new Response('not_found', { status: 404 });
  }
}

async function handleEvent(request, env, cfg, cors) {
  // Solo desde la app (sitio permitido): evita que cualquiera infle los números con un script suelto
  if (!cors['Access-Control-Allow-Origin']) return json({ error: 'origin_not_allowed' }, 403);
  const body = await readJson(request);
  if (!body || typeof body.e !== 'string' || !EVENTS.has(body.e) || body.e === 'purchase' || body.e === 'compra_origen' || body.e === 'aporte_ok' || body.e === 'refund' || body.e === 'visit_country') return json({ error: 'bad_request' }, 400, cors);
  const book = await loadBook(env, cfg);
  // Sin sitio (por ejemplo, la pantalla de inicio) el evento se cuenta sin sitio, no en el primero de la lista
  const site = siteKey(body.s);
  if (site && !book.ids.has(site)) return json({ error: 'bad_request' }, 400, cors);
  await countEvent(env, body.e, { s: site, p: body.p, l: body.l, m: body.m, k: body.k, d: body.d });
  // País de la visita: lo da Cloudflare en la petición (dos letras). No se guarda la IP ni nada más, solo el contador del país.
  if (body.e === 'app_open') {
    const country = String(request.cf?.country || request.headers.get('CF-IPCountry') || '').toUpperCase();
    if (/^[A-Z]{2}$/.test(country)) await countEvent(env, 'visit_country', { k: country });
  }
  return new Response(null, { status: 204, headers: cors });
}

// ---------------------------------------------------------------------------
// Recorridos anónimos. La app manda UN resumen al cerrarse ("inicio > sala > ficha, 3 audios, 6 minutos").
// No lleva ningún identificador, y aquí tampoco se guarda uno ni la IP: solo se suman contadores por día,
// así que no se puede reconstruir la visita de una persona. Esos contadores se borran solos a los 60 días.
// ---------------------------------------------------------------------------
const SCREENS = new Set(['inicio', 'salas', 'recorridos', 'mapa', 'buscar', 'sala', 'ficha', 'asistente', 'fin_recorrido', 'pase']);
const VISIT_TTL = 60 * 86400;
const visitDayKey = (d = new Date()) => `rc:${d.toISOString().slice(0, 10)}`;
const bucket = (n, cuts) => { for (const c of cuts) if (n <= c) return String(c); return `${cuts[cuts.length - 1]}+`; };

async function handleVisit(request, env, cfg, cors) {
  if (!cors['Access-Control-Allow-Origin']) return json({ error: 'origin_not_allowed' }, 403);
  const b = await readJson(request);
  if (!b || !Array.isArray(b.p) || b.p.length < 1 || b.p.length > 8 || !b.p.every((x) => SCREENS.has(x))) return json({ error: 'bad_request' }, 400, cors);
  const num = (v, max) => (Number.isInteger(v) && v >= 0 ? Math.min(v, max) : 0);
  const book = await loadBook(env, cfg);
  const sites = [...new Set((Array.isArray(b.s) ? b.s : []).map(siteKey).filter((x) => x && book.ids.has(x)))].slice(0, 4);
  // Dispositivo de la visita («sistema-navegador»); sin él (versión vieja de la app) no se cuenta en estos desgloses
  const dev = cleanDevice(b.o);
  const [so, nav] = dev ? dev.split('-') : ['', ''];
  const nAud = num(b.a, 99);
  const bAud = bucket(nAud, [0, 1, 2, 3, 5, 10]);
  const bMin = bucket(Math.round(num(b.d, 100000) / 60), [1, 3, 5, 10, 20, 40]);
  const keys = [
    `ruta|${b.p.join('>')}`,
    `entrada|${b.p[0]}`,
    `salida|${b.p[b.p.length - 1]}`,
    `pantallas|${bucket(num(b.n, 99), [1, 2, 3, 5, 8, 12, 20])}`,
    `audios|${bAud}`,
    `minutos|${bMin}`,
    ...sites.map((x) => `sitio|${x}`),
    ...(nAud > 0 ? [`escucha|${bucket(num(b.c, 100), [25, 50, 75, 100])}`] : []),
    ...(b.w === true ? ['vio_pase'] : []),
    // Por dispositivo: cuántas visitas, cuánto se quedan, cuántos audios y hasta dónde oyen
    ...(dev
      ? [
          `so|${so}`, `nav|${nav}`, `dispositivo|${dev}`,
          `modo|${b.x === true ? 'instalada' : 'navegador'}`,
          `so_audios|${so}|${bAud}`, `so_minutos|${so}|${bMin}`,
          `so_pantallas|${so}|${bucket(num(b.n, 99), [1, 2, 3, 5, 8, 12, 20])}`,
          `so_entrada|${so}|${b.p[0]}`, `so_salida|${so}|${b.p[b.p.length - 1]}`,
          `nav_audios|${nav}|${bAud}`, `nav_minutos|${nav}|${bMin}`,
          ...(nAud > 0 ? [`so_escucha|${so}|${bucket(num(b.c, 100), [25, 50, 75, 100])}`] : []),
          ...(b.w === true ? [`so_pase|${so}`] : []),
          ...(b.x === true ? [`so_instalada|${so}`] : []),
        ]
      : []),
    ...(/^[a-z]{2}$/.test(String(b.i || '')) ? [`idioma_tel|${b.i}`] : []),
  ];
  try {
    const dk = visitDayKey();
    const raw = await env.PASES.get(dk);
    const day = raw ? JSON.parse(raw) : { c: {} };
    day.c.visitas = (day.c.visitas || 0) + 1;
    for (const k of keys) {
      if (!(k in day.c) && Object.keys(day.c).length >= DAILY_KEY_LIMIT) day.c._descartados = (day.c._descartados || 0) + 1;
      else day.c[k] = (day.c[k] || 0) + 1;
    }
    await env.PASES.put(dk, JSON.stringify(day), { expirationTtl: VISIT_TTL });
  } catch (e) {
    console.error('recorrido', e && e.message);
  }
  return new Response(null, { status: 204, headers: cors });
}

async function handleVisits(request, env, url, cors) {
  const auth = request.headers.get('Authorization') || '';
  if (!env.STATS_KEY || !timingSafeEqual(auth, `Bearer ${env.STATS_KEY}`)) return json({ error: 'unauthorized' }, 401, cors);
  const days = Math.min(Math.max(parseInt(url.searchParams.get('dias') || '30', 10) || 30, 1), 60);
  const total = {};
  for (let i = 0; i < days; i++) {
    const raw = await env.PASES.get(visitDayKey(new Date(Date.now() - i * 86400_000)));
    if (!raw) continue;
    for (const [k, n] of Object.entries(JSON.parse(raw).c)) total[k] = (total[k] || 0) + n;
  }
  return json({ dias: days, zona: 'UTC', conteos: total }, 200, cors);
}


// ---------------------------------------------------------------------------
// Analítica de Cloudflare (Web Analytics): lo que la app no ve, como las visitas a las páginas públicas de las guías,
// de dónde llegan y los Core Web Vitals reales. Se piden a la API GraphQL de Cloudflare con un token de SOLO LECTURA
// (permiso «Account Analytics: Read»). Cada bloque se pide por separado: si uno falla, los demás se muestran igual.
// ---------------------------------------------------------------------------
const CF_GRAPHQL = 'https://api.cloudflare.com/client/v4/graphql';

async function consultaCloudflare(env, consulta, variables) {
  const res = await fetch(CF_GRAPHQL, {
    method: 'POST',
    headers: { Authorization: `Bearer ${env.CF_ANALYTICS_TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ query: consulta, variables }),
  });
  let cuerpo = null;
  try {
    cuerpo = await res.json();
  } catch (e) {
    /* respuesta sin JSON */
  }
  if (!res.ok) throw new Error(`Cloudflare respondió ${res.status}`);
  if (cuerpo && Array.isArray(cuerpo.errors) && cuerpo.errors.length) throw new Error(String(cuerpo.errors[0].message || 'error de Cloudflare').slice(0, 200));
  const cuenta = cuerpo && cuerpo.data && cuerpo.data.viewer && cuerpo.data.viewer.accounts && cuerpo.data.viewer.accounts[0];
  if (!cuenta) throw new Error('Cloudflare no devolvió datos de la cuenta (revisa CF_ACCOUNT_ID y el permiso del token)');
  return cuenta;
}

/** Una consulta de visitas agrupadas por una dimensión. Devuelve [{ clave, cargas, visitas }] de mayor a menor. */
async function gruposDeCargas(env, filtro, dimension, limite) {
  const q = (conVisitas) => `query ($cuenta: String!, $filtro: AccountRumPageloadEventsAdaptiveGroupsFilter_InputObject!) {
  viewer { accounts(filter: { accountTag: $cuenta }) {
    rumPageloadEventsAdaptiveGroups(filter: $filtro, limit: ${limite}, orderBy: [count_DESC]) {
      count ${conVisitas ? 'sum { visits }' : ''}
      dimensions { ${dimension} }
    }
  } }
}`;
  let cuenta;
  try {
    cuenta = await consultaCloudflare(env, q(true), { cuenta: env.CF_ACCOUNT_ID, filtro });
  } catch (e) {
    // Si el campo de visitas no existe en esta cuenta, se piden solo las cargas de página
    cuenta = await consultaCloudflare(env, q(false), { cuenta: env.CF_ACCOUNT_ID, filtro });
  }
  return (cuenta.rumPageloadEventsAdaptiveGroups || []).map((g) => ({
    clave: String((g.dimensions && g.dimensions[dimension]) || '').slice(0, 200) || '(vacío)',
    cargas: Number(g.count) || 0,
    visitas: g.sum && g.sum.visits != null ? Number(g.sum.visits) || 0 : null,
  }));
}

async function vitalesDeCloudflare(env, filtro) {
  const consulta = `query ($cuenta: String!, $filtro: AccountRumWebVitalsEventsAdaptiveGroupsFilter_InputObject!) {
  viewer { accounts(filter: { accountTag: $cuenta }) {
    rumWebVitalsEventsAdaptiveGroups(filter: $filtro, limit: 1) {
      count
      quantiles { largestContentfulPaintP75 interactionToNextPaintP75 cumulativeLayoutShiftP75 }
    }
  } }
}`;
  const cuenta = await consultaCloudflare(env, consulta, { cuenta: env.CF_ACCOUNT_ID, filtro });
  const g = (cuenta.rumWebVitalsEventsAdaptiveGroups || [])[0];
  if (!g) return null;
  const qn = g.quantiles || {};
  // Cloudflare entrega los tiempos en microsegundos (un valor negativo significa «sin dato»); el panel espera milisegundos.
  // El CLS no tiene unidad.
  const num = (v) => (v == null || !Number.isFinite(Number(v)) || Number(v) < 0 ? null : Number(v));
  const ms = (v) => { const n = num(v); return n === null ? null : Math.round(n / 100) / 10; };
  return { muestras: Number(g.count) || 0, lcp_ms: ms(qn.largestContentfulPaintP75), inp_ms: ms(qn.interactionToNextPaintP75), cls: num(qn.cumulativeLayoutShiftP75) };
}

async function handleAnalytics(request, env, url, cors) {
  const auth = request.headers.get('Authorization') || '';
  if (!env.STATS_KEY || !timingSafeEqual(auth, `Bearer ${env.STATS_KEY}`)) return json({ error: 'unauthorized' }, 401, cors);
  // Sin el token y el ID de cuenta, la sección del panel dice cómo activarla
  if (!env.CF_ANALYTICS_TOKEN || !env.CF_ACCOUNT_ID) return json({ configurado: false }, 200, cors);
  const dias = Math.min(Math.max(parseInt(url.searchParams.get('dias') || '7', 10) || 7, 1), 30);
  const filtro = { datetime_geq: new Date(Date.now() - dias * 86400_000).toISOString(), datetime_leq: new Date().toISOString() };
  if (env.CF_SITE_TAG) filtro.siteTag = env.CF_SITE_TAG;
  const pedidos = {
    paginas: gruposDeCargas(env, filtro, 'requestPath', 25),
    origenes: gruposDeCargas(env, filtro, 'refererHost', 15),
    paises: gruposDeCargas(env, filtro, 'countryName', 15),
    dispositivos: gruposDeCargas(env, filtro, 'deviceType', 5),
    navegadores: gruposDeCargas(env, filtro, 'userAgentBrowser', 8),
    vitales: vitalesDeCloudflare(env, filtro),
  };
  const claves = Object.keys(pedidos);
  const resultados = await Promise.allSettled(claves.map((k) => pedidos[k]));
  const salida = { configurado: true, dias, zona: 'UTC', avisos: [] };
  resultados.forEach((r, i) => {
    if (r.status === 'fulfilled') salida[claves[i]] = r.value;
    else {
      salida[claves[i]] = claves[i] === 'vitales' ? null : [];
      salida.avisos.push(`${claves[i]}: ${String((r.reason && r.reason.message) || r.reason).slice(0, 200)}`);
    }
  });
  return json(salida, 200, cors);
}


// ---------------------------------------------------------------------------
// Formulario de contacto y reporte de errores. Guarda el mensaje 90 días (para leerlo en el panel) y, si está
// configurado el envío de correo de Cloudflare, avisa a la dirección de CONTACT_TO. Si el correo falla, el mensaje
// queda guardado igual. Sin cuenta, sin IP: el límite es por día y total (no por persona).
// ---------------------------------------------------------------------------
const CONTACT_TTL = 90 * 86400;
const CONTACT_DAILY_MAX = 60;
const EMAIL_RE = /^[^\s@<>"]{1,64}@[^\s@<>"]{1,200}\.[^\s@<>"]{2,20}$/;

function b64Utf8(text) {
  const bytes = new TextEncoder().encode(text);
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}

async function sendContactMail(env, subject, text, replyTo) {
  if (!env.CONTACTO_MAIL || !env.CONTACT_TO) return;
  const { EmailMessage } = await import('cloudflare:email');
  const from = env.CONTACT_FROM || 'formulario@xolotli.com';
  const body = b64Utf8(text).replace(/.{1,76}/g, '$&\r\n').trimEnd();
  const raw = [
    `From: Xolotli <${from}>`,
    `To: ${env.CONTACT_TO}`,
    ...(replyTo ? [`Reply-To: ${replyTo}`] : []),
    `Subject: =?UTF-8?B?${b64Utf8(subject)}?=`,
    `Date: ${new Date().toUTCString()}`,
    `Message-ID: <${crypto.randomUUID()}@xolotli.com>`,
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=UTF-8',
    'Content-Transfer-Encoding: base64',
    '',
    body,
  ].join('\r\n');
  await env.CONTACTO_MAIL.send(new EmailMessage(from, env.CONTACT_TO, raw));
}

async function handleContact(request, env, cfg, cors) {
  if (!cors['Access-Control-Allow-Origin']) return json({ error: 'origin_not_allowed' }, 403);
  const b = await readJson(request);
  if (!b || typeof b !== 'object') return json({ error: 'bad_request' }, 400, cors);
  // Campo trampa: las personas no lo ven ni lo llenan; si trae algo, es un programa. Se responde "bien" sin guardar.
  if (typeof b.web === 'string' && b.web.trim()) return new Response(null, { status: 204, headers: cors });
  const clean = (v, max) => String(v ?? '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim().slice(0, max);
  // Reseña al terminar una ruta: calificación de 1 a 5 (obligatoria) y frase opcional; `ok` = permiso para publicarla.
  const isReview = b.t === 'resena';
  const stars = isReview ? Math.round(Number(b.r)) : 0;
  if (isReview && !(stars >= 1 && stars <= 5)) return json({ error: 'bad_request' }, 400, cors);
  const message = clean(b.m, 2000);
  if (message.length < 3 && !isReview) return json({ error: 'bad_request' }, 400, cors);
  const reply = clean(b.c, 120);
  if (reply && !EMAIL_RE.test(reply)) return json({ error: 'bad_email' }, 400, cors);
  const kind = isReview ? 'resena' : b.t === 'error' ? 'error' : 'mensaje';
  const piece = clean(b.p, 80);
  const site = siteKey(b.s);
  const lang = /^[a-z]{2}$/.test(String(b.l || '')) ? b.l : '';
  const day = new Date().toISOString().slice(0, 10);
  try {
    const capKey = `ct:cap:${day}`;
    const n = parseInt((await env.PASES.get(capKey)) || '0', 10) || 0;
    if (n >= CONTACT_DAILY_MAX) return json({ error: 'busy' }, 429, cors);
    await env.PASES.put(capKey, String(n + 1), { expirationTtl: 2 * 86400 });
    const rec = { t: kind, m: message, ...(isReview ? { r: stars, ok: b.ok === true } : {}), ...(reply ? { c: reply } : {}), ...(piece ? { p: piece } : {}), ...(site ? { s: site } : {}), ...(lang ? { l: lang } : {}), at: new Date().toISOString() };
    await env.PASES.put(`ct:m:${Date.now()}-${crypto.randomUUID().slice(0, 8)}`, JSON.stringify(rec), { expirationTtl: CONTACT_TTL });
    try {
      const where = [site && `sitio: ${site}`, piece && `parada: ${piece}`, lang && `idioma: ${lang}`].filter(Boolean).join(' · ');
      await sendContactMail(env, `[Xolotli] ${kind === 'resena' ? `Reseña ${stars}/5${b.ok === true ? ' (publicable)' : ''}` : kind === 'error' ? 'Reporte de error' : 'Mensaje'}${piece ? ` (${piece})` : ''}`, `${message || '(sin texto)'}\n\n---\n${where || 'sin detalles'}\n${reply ? `Responder a: ${reply}` : 'Sin correo de respuesta'}\n`, reply);
    } catch (e) {
      console.error('contacto_correo', e && e.message);
    }
  } catch (e) {
    console.error('contacto', e && e.message);
    return json({ error: 'server' }, 500, cors);
  }
  return new Response(null, { status: 204, headers: cors });
}

async function handleMessages(request, env, url, cors) {
  const auth = request.headers.get('Authorization') || '';
  if (!env.STATS_KEY || !timingSafeEqual(auth, `Bearer ${env.STATS_KEY}`)) return json({ error: 'unauthorized' }, 401, cors);
  const out = [];
  let cursor;
  do {
    const page = await env.PASES.list({ prefix: 'ct:m:', cursor, limit: 200 });
    for (const k of page.keys) {
      const raw = await env.PASES.get(k.name);
      if (raw) out.push({ id: k.name.slice(5), ...JSON.parse(raw) });
    }
    cursor = page.list_complete ? undefined : page.cursor;
  } while (cursor && out.length < 300);
  out.sort((a, b) => (a.at < b.at ? 1 : -1));
  return json({ total: out.length, mensajes: out }, 200, cors);
}

/** Conteos por día de los últimos `days` días: { 'AAAA-MM-DD': { 'evento|sitio|…': n } }. */
async function leerConteos(env, days) {
  const fechas = [];
  for (let i = 0; i < days; i++) fechas.push(new Date(Date.now() - i * 86400_000).toISOString().slice(0, 10));
  const out = {};
  // Lo contado con el Durable Object (exacto): todos los días de una sola vez
  let exactos = {};
  if (env.CONTADOR) {
    try {
      const res = await contador(env).fetch('https://contador/leer', { method: 'POST', body: JSON.stringify({ desde: fechas[fechas.length - 1], hasta: fechas[0] }) });
      if (res.ok) exactos = await res.json();
    } catch (e) {
      console.error('contador', e && e.message);
    }
  }
  const dias = Object.keys(exactos).sort();
  const primerExacto = dias[0] || '';
  for (const [d, c] of Object.entries(exactos)) out[d] = { ...c };
  // Lo contado antes con KV (aproximado): los días anteriores al Durable Object y el día del cambio, que tiene de los dos
  const pendientes = fechas.filter((d) => !(d in exactos) || d === primerExacto);
  for (let i = 0; i < pendientes.length; i += 25) {
    const lote = await Promise.all(pendientes.slice(i, i + 25).map(async (d) => [d, await env.PASES.get(`ev:${d}`)]));
    for (const [d, raw] of lote) {
      if (!raw) continue;
      const c = JSON.parse(raw).c;
      const destino = out[d] || (out[d] = {});
      for (const [k, n] of Object.entries(c)) destino[k] = (destino[k] || 0) + n;
    }
  }
  return out;
}

async function handleStats(request, env, url, cors) {
  const auth = request.headers.get('Authorization') || '';
  if (!env.STATS_KEY || !timingSafeEqual(auth, `Bearer ${env.STATS_KEY}`)) return json({ error: 'unauthorized' }, 401, cors);
  const days = Math.min(Math.max(parseInt(url.searchParams.get('dias') || '30', 10) || 30, 1), 400);
  return json({ dias: days, zona: 'UTC', exacto: !!env.CONTADOR, conteos: await leerConteos(env, days) }, 200, cors);
}

// ---------------------------------------------------------------------------
// Aliados (hoteles, Airbnb, tours). Los define Alberto en la hoja ALIADOS de CONTROL (slug, nombre, descuento, comisión, activo);
// el robot de GitHub los publica aquí. Cada aliado tiene su dirección (xolotli.com/h/<slug>), su descuento para los huéspedes
// y su comisión. La comisión NUNCA sale en las respuestas públicas, solo en el reporte con la clave de estadísticas.
// ---------------------------------------------------------------------------
const ALIADO_RE = /^[a-z0-9_-]{2,20}$/;
const aliadoKey = (slug) => `al:${slug}`;
const SALE_TTL = 800 * 86400;

async function readAliado(env, slug) {
  if (!ALIADO_RE.test(slug)) return null;
  const raw = await env.PASES.get(aliadoKey(slug));
  return raw ? JSON.parse(raw) : null;
}

/** Aliado activo (o null). */
async function loadAliado(env, slug) {
  const a = await readAliado(env, slug);
  return a && a.active ? a : null;
}

async function handleAliado(env, url, cors) {
  const slug = String(url.searchParams.get('slug') || '').trim().toLowerCase();
  const a = await loadAliado(env, slug);
  if (!a) return json({ error: 'not_found' }, 404, cors);
  return json({ slug, nombre: a.nombre, percentOff: a.off }, 200, cors);
}

async function handleAdminAliados(request, env, cors) {
  const auth = request.headers.get('Authorization') || '';
  if (!env.CODES_KEY) return json({ error: 'not_configured' }, 503, cors);
  if (!timingSafeEqual(auth, `Bearer ${env.CODES_KEY}`)) return json({ error: 'unauthorized' }, 401, cors);
  let body;
  try {
    const text = await request.text();
    if (text.length > 100_000) return json({ error: 'bad_request' }, 400, cors);
    body = JSON.parse(text);
  } catch {
    return json({ error: 'bad_request' }, 400, cors);
  }
  const result = { saved: 0, removed: 0, rejected: [] };
  const keep = new Set();
  for (const a of Array.isArray(body?.aliados) ? body.aliados.slice(0, 300) : []) {
    const slug = String(a?.slug || '').trim().toLowerCase();
    const off = Number(a?.off);
    const com = Number(a?.com);
    if (!ALIADO_RE.test(slug) || !(off >= 0 && off <= 90) || !(com >= 0 && com <= 50)) {
      result.rejected.push(slug || '(sin slug)');
      continue;
    }
    keep.add(slug);
    await env.PASES.put(aliadoKey(slug), JSON.stringify({ nombre: String(a.nombre || slug).slice(0, 80), off, com, active: a.active !== false }));
    result.saved++;
  }
  // Los que ya no están en la hoja se borran (sus ventas pasadas se conservan para el reporte)
  if (typeof env.PASES.list === 'function') {
    const res = await env.PASES.list({ prefix: 'al:', limit: 1000 });
    for (const k of res.keys || []) {
      if (!keep.has(k.name.slice(3))) {
        await env.PASES.delete(k.name);
        result.removed++;
      }
    }
  }
  return json(result, 200, cors);
}

/** Anota la venta de un aliado (una vez por compra). La comisión se fija con el porcentaje vigente en ese momento. */
async function recordAllySale(env, session) {
  const slug = String(session.metadata?.aliado || '').toLowerCase();
  if (!ALIADO_RE.test(slug)) return;
  const a = await readAliado(env, slug);
  await env.PASES.put(`as:${slug}:${sid12(session.id)}`, JSON.stringify({ at: Date.now(), site: session.metadata?.site_id || '', cur: String(session.currency || '').toLowerCase(), cents: Number(session.amount_total) || 0, com: a ? a.com : 0 }), { expirationTtl: SALE_TTL });
}

async function handleAllyReport(request, env, url, cors) {
  const auth = request.headers.get('Authorization') || '';
  if (!env.STATS_KEY || !timingSafeEqual(auth, `Bearer ${env.STATS_KEY}`)) return json({ error: 'unauthorized' }, 401, cors);
  if (typeof env.PASES.list !== 'function') return json({ error: 'not_configured' }, 503, cors);
  const days = Math.min(Math.max(parseInt(url.searchParams.get('dias') || '30', 10) || 30, 1), 400);
  const since = Date.now() - days * 86400_000;
  const rows = {};
  const list = await env.PASES.list({ prefix: 'al:', limit: 1000 });
  for (const k of list.keys || []) {
    const a = JSON.parse((await env.PASES.get(k.name)) || 'null');
    if (a) rows[k.name.slice(3)] = { slug: k.name.slice(3), nombre: a.nombre, off: a.off, com: a.com, active: a.active, visitas: 0, compras: 0, ventas: {}, comision: {} };
  }
  const conteos = await leerConteos(env, days);
  for (const day of Object.values(conteos)) {
    for (const [key, n] of Object.entries(day)) {
      const parts = key.split('|');
      if (parts[0] === 'ally_visit' && rows[parts[5]]) rows[parts[5]].visitas += n;
    }
  }
  for (const slug of Object.keys(rows)) {
    const sales = await env.PASES.list({ prefix: `as:${slug}:`, limit: 1000 });
    for (const k of sales.keys || []) {
      const v = JSON.parse((await env.PASES.get(k.name)) || 'null');
      if (!v || v.at < since) continue;
      const r = rows[slug];
      r.compras++;
      r.ventas[v.cur] = (r.ventas[v.cur] || 0) + v.cents;
      r.comision[v.cur] = (r.comision[v.cur] || 0) + Math.round((v.cents * v.com) / 100);
    }
  }
  return json({ dias: days, zona: 'UTC', aliados: Object.values(rows).sort((x, y) => y.compras - x.compras || y.visitas - x.visitas) }, 200, cors);
}

// ---------------------------------------------------------------------------
// Rutas
// ---------------------------------------------------------------------------
async function readJson(request) {
  try {
    const text = await request.text();
    if (text.length > 4000) return null;
    return JSON.parse(text);
  } catch {
    return null;
  }
}

// La app manda el id del sitio como viene de sites.json ("MNA"); aquí siempre se compara en minúsculas.
const siteKey = (v) => String(v || '').trim().toLowerCase();

const PROMO_RE = /^[A-Za-z0-9-]{2,40}$/;

/**
 * Busca un código de descuento en Stripe (Promotion Code) y revisa que sirva para este sitio.
 * Los códigos y cupones se crean en el panel de Stripe. Para limitarlo a ciertos museos o sitios se agrega
 * al CÓDIGO el dato (metadata) "sitios" con los ids separados por comas (por ejemplo: mna,otro). Sin ese dato, sirve en cualquier sitio.
 * Solo se aceptan cupones de porcentaje. Devuelve { id, code, percentOff } o { error }.
 */
async function lookupPromo(env, rawCode, siteId) {
  const code = String(rawCode || '').trim();
  if (!PROMO_RE.test(code)) return { error: 'promo_invalid' };
  let list;
  try {
    list = await stripeCall(env, 'GET', `promotion_codes?code=${encodeURIComponent(code)}&active=true&limit=1`);
  } catch (e) {
    console.error('promo', e.message);
    return { error: 'stripe_error' };
  }
  const promo = list?.data?.[0];
  const coupon = promo?.coupon;
  if (!promo || !promo.active || !coupon || coupon.valid === false || typeof coupon.percent_off !== 'number') return { error: 'promo_invalid' };
  const sitios = String(promo.metadata?.sitios || '').split(',').map((x) => x.trim().toLowerCase()).filter(Boolean);
  if (sitios.length && !sitios.includes('todos') && !sitios.includes(siteId)) return { error: 'promo_not_for_site' };
  return { id: promo.id, code: String(promo.code || code).toUpperCase(), percentOff: coupon.percent_off };
}

async function handlePromo(request, env, cfg, cors) {
  const body = await readJson(request);
  if (!body) return json({ error: 'bad_request' }, 400, cors);
  const siteId = siteKey(body.siteId);
  if (!(await loadBook(env, cfg)).ids.has(siteId)) return json({ error: 'bad_request' }, 400, cors);
  const r = await lookupPromo(env, body.code, siteId);
  if (r.error) return json({ error: r.error }, r.error === 'stripe_error' ? 502 : 404, cors);
  return json({ code: r.code, percentOff: r.percentOff }, 200, cors);
}

const PASS_NAME = { es: 'Pase de visitante', en: 'Visitor pass', fr: 'Pass visiteur', pl: 'Karnet zwiedzającego', de: 'Besucherpass', pt: 'Passe de visitante', it: 'Pass visitatore', ru: 'Пропуск посетителя', ja: '訪問者パス' };

const usable = (id) => Boolean(id) && !String(id).startsWith('REEMPLAZA');

/**
 * Qué se cobra por el pase de un sitio (o del combo) en ese idioma.
 *  - { inline: { currency, cents, name } }  precio propio del sitio, tomado de la tabla (Stripe lo recibe como precio en línea)
 *  - { priceId }                            el precio general de Stripe (sitio sin precio propio, o sin tabla)
 *  - { error }                              el sitio no se vende (gratis o solo por código) o falta configurar
 * Sin `currency`: español cobra en pesos; los demás idiomas en dólares si hay precio en dólares y, si no, en pesos.
 * Con `currency` ('mxn' | 'usd') la persona elige la moneda sin importar el idioma (si no hay precio en esa moneda, cae al otro).
 */
function quote(env, book, siteId, lang, currency) {
  const combo = book.table?.combos[siteId];
  const entry = combo || book.table?.sites[siteId];
  if (book.table && entry && (entry.acceso ?? 'pago') !== 'pago') return { error: 'not_for_sale' };
  if (entry && (entry.mxn || entry.usd)) {
    const wantsUsd = currency === 'usd' ? true : currency === 'mxn' ? false : lang !== 'es';
    const usd = wantsUsd && entry.usd ? entry.usd : null;
    const amount = usd ?? entry.mxn;
    if (amount) {
      const label = combo ? combo.nombre[lang] || combo.nombre.es : entry.nombre;
      return { inline: { currency: usd ? 'usd' : 'mxn', cents: Math.round(amount * 100), name: `${PASS_NAME[lang]} · ${label}` } };
    }
  }
  if (combo || siteId === COMBO) return { error: 'bad_request' };
  const useUsd = (currency === 'usd' ? true : currency === 'mxn' ? false : lang !== 'es') && usable(env.STRIPE_PRICE_ID_USD);
  const priceId = useUsd ? env.STRIPE_PRICE_ID_USD : env.STRIPE_PRICE_ID_MXN;
  return usable(priceId) ? { priceId } : { error: 'not_configured' };
}

/** Origen y primera página que manda la app (src/utils/origen.js). Solo pasa lo que tiene la forma esperada. */
function limpiarOrigen(body) {
  const origen = typeof body.origen === 'string' && /^[a-z0-9][a-z0-9._-]{1,39}$/.test(body.origen) ? body.origen : 'sin-dato';
  const entrada = typeof body.entrada === 'string' && /^\/[A-Za-z0-9/_-]{0,119}$/.test(body.entrada) ? body.entrada : '';
  return { origen, ...(entrada ? { entrada } : {}) };
}

async function handleCheckout(request, env, cfg, cors) {
  const body = await readJson(request);
  if (!body) return json({ error: 'bad_request' }, 400, cors);
  const { deviceId, returnUrl } = body;
  const lang = normalizeLang(body.lang);
  const siteId = siteKey(body.siteId);
  const book = await loadBook(env, cfg);
  if (!book.ids.has(siteId) || !DEVICE_RE.test(String(deviceId || ''))) return json({ error: 'bad_request' }, 400, cors);

  let ret;
  try {
    ret = new URL(String(returnUrl));
  } catch {
    return json({ error: 'bad_return_url' }, 400, cors);
  }
  if (!cfg.origins.includes(ret.origin)) return json({ error: 'bad_return_url' }, 400, cors);
  const base = `${ret.origin}${ret.pathname}`;

  const currency = body.currency === 'usd' || body.currency === 'mxn' ? body.currency : undefined;
  const q = quote(env, book, siteId, lang, currency);
  if (q.error) return json({ error: q.error }, q.error === 'not_configured' ? 503 : 400, cors);

  // Código de descuento (opcional). Si viene y no sirve, se avisa en lugar de cobrar el precio completo sin que la persona lo note.
  let promo = null;
  if (body.promo) {
    promo = await lookupPromo(env, body.promo, siteId);
    if (promo.error) return json({ error: promo.error }, promo.error === 'stripe_error' ? 502 : 404, cors);
  }

  // Aliado (hotel): descuento para sus huéspedes. Un código de descuento escrito a mano manda sobre el del aliado.
  let aliado = null;
  let aliadoSlug = '';
  if (body.aliado) {
    aliadoSlug = String(body.aliado).trim().toLowerCase();
    aliado = await loadAliado(env, aliadoSlug);
    if (!aliado) return json({ error: 'promo_invalid' }, 404, cors);
  }

  const params = new URLSearchParams();
  params.set('mode', 'payment');
  if (q.inline) {
    params.set('line_items[0][price_data][currency]', q.inline.currency);
    params.set('line_items[0][price_data][unit_amount]', String(q.inline.cents));
    params.set('line_items[0][price_data][product_data][name]', q.inline.name);
  } else {
    params.set('line_items[0][price]', q.priceId);
  }
  params.set('line_items[0][quantity]', '1');
  params.set('success_url', `${base}?pago=ok&session_id={CHECKOUT_SESSION_ID}`);
  params.set('cancel_url', `${base}?pago=cancelado`);
  params.set('locale', STRIPE_LOCALES[lang]);
  params.set('client_reference_id', deviceId);
  params.set('metadata[site_id]', siteId);
  params.set('metadata[device_id]', deviceId);
  // De dónde llegó la persona la primera vez y qué página abrió primero. Va en la sesión y en el pago, para verlo en el panel de Stripe.
  for (const [dato, valor] of Object.entries(limpiarOrigen(body))) {
    params.set(`metadata[${dato}]`, valor);
    params.set(`payment_intent_data[metadata][${dato}]`, valor);
  }
  // Qué sitio compró, con su nombre: así lo dice el correo que Stripe le manda a Alberto por cada venta (antes solo traía el número del pago)
  const sitio = nombreDelPase(book, siteId, 'es');
  params.set('payment_intent_data[description]', `Xolotli · ${sitio}`);
  params.set('payment_intent_data[metadata][sitio]', sitio);
  if (aliado) {
    params.set('metadata[aliado]', aliadoSlug);
    params.set('metadata[aliado_off]', String(aliado.off));
  }
  if (promo) {
    params.set('discounts[0][promotion_code]', promo.id);
    params.set('metadata[promo]', promo.code);
  }

  try {
    if (aliado && !promo && aliado.off > 0) {
      const c = new URLSearchParams({ percent_off: String(aliado.off), duration: 'once', max_redemptions: '1', name: `Aliado ${aliadoSlug}`.slice(0, 40) });
      const coupon = await stripeCall(env, 'POST', 'coupons', c);
      params.set('discounts[0][coupon]', coupon.id);
    }
    const session = await stripeCall(env, 'POST', 'checkout/sessions', params);
    return json({ url: session.url, sessionId: session.id }, 200, cors);
  } catch (e) {
    console.error('checkout', e.message);
    // Un código que se agotó o venció entre la revisión y el cobro
    if (promo && /promotion|coupon|redeem/i.test(e.message)) return json({ error: 'promo_invalid' }, 404, cors);
    return json({ error: 'stripe_error' }, 502, cors);
  }
}

/** «Paga lo que valió»: crea el pago voluntario. Solo si está encendido y con un monto de la lista. */
async function handleAporte(request, env, cfg, cors) {
  if (!aportesActivos(env)) return json({ error: 'not_configured' }, 503, cors);
  const body = await readJson(request);
  if (!body) return json({ error: 'bad_request' }, 400, cors);
  const book = await loadBook(env, cfg);
  const siteId = siteKey(body.siteId);
  if (!book.ids.has(siteId)) return json({ error: 'bad_request' }, 400, cors);
  let ret;
  try {
    ret = new URL(String(body.returnUrl));
  } catch {
    return json({ error: 'bad_return_url' }, 400, cors);
  }
  if (!cfg.origins.includes(ret.origin)) return json({ error: 'bad_return_url' }, 400, cors);
  const lang = normalizeLang(body.lang);
  const params = datosDeAporte({ monto: body.monto, moneda: body.moneda, lang, locale: STRIPE_LOCALES[lang], siteId, sitio: nombreDelPase(book, siteId, 'es'), base: `${ret.origin}${ret.pathname}` });
  if (!params) return json({ error: 'bad_request' }, 400, cors);
  try {
    const session = await stripeCall(env, 'POST', 'checkout/sessions', params);
    return json({ url: session.url }, 200, cors);
  } catch (e) {
    console.error('aporte', e.message);
    return json({ error: 'stripe_error' }, 502, cors);
  }
}

/** Cuenta un aporte pagado una sola vez, llegue por el regreso de la persona o por el aviso de Stripe. */
async function registrarAporte(env, session) {
  const a = aportePagado(session);
  if (!a) return false;
  const clave = `ap:${sid12(session.id)}`;
  if (await env.PASES.get(clave)) return true;
  await env.PASES.put(clave, '1', { expirationTtl: 60 * 86400 });
  await countEvent(env, 'aporte_ok', a);
  return true;
}

async function handleAporteConfirmar(request, env, cors) {
  const body = await readJson(request);
  if (!body || !SESSION_RE.test(String(body.sessionId || ''))) return json({ error: 'bad_request' }, 400, cors);
  try {
    const session = await stripeCall(env, 'GET', `checkout/sessions/${body.sessionId}`);
    return (await registrarAporte(env, session)) ? json({ ok: true }, 200, cors) : json({ error: 'not_paid' }, 402, cors);
  } catch (e) {
    if (e.status === 404 || e.stripe?.code === 'resource_missing') return json({ error: 'session_not_found' }, 404, cors);
    return json({ error: 'stripe_error' }, 502, cors);
  }
}

/**
 * Crea (una sola vez) el pase de una sesión de Stripe ya pagada. Lo usan dos caminos: el canje cuando la persona regresa a la app
 * (/redeem) y el aviso de Stripe (checkout.session.completed), para que el pase exista aunque cierre la ventana antes de volver.
 * Devuelve el pase (nuevo o ya existente), o null si la sesión ya es demasiado vieja para canjearse por primera vez.
 */
async function createPassFromSession(env, cfg, book, session) {
  const sessionId = session.id;
  const existing = await loadPass(env, sessionId);
  if (existing) return existing;
  // Una sesión pagada solo se puede canjear por primera vez dentro de sessionDays. Sin este límite, quien conserve el
  // enlace de regreso (historial, captura de pantalla) podría canjearlo otra vez cuando el registro del pase ya no exista.
  const ageSeconds = Date.now() / 1000 - Number(session.created);
  if (!Number.isFinite(ageSeconds) || ageSeconds > cfg.sessionDays * 86400) return null;
  const site = session.metadata?.site_id;
  // Primera vez: el pase queda comprado; su vigencia empieza con el primer audio de pago
  const pass = newPass(cfg, book, site, { boughtAt: Number.isFinite(Number(session.created)) ? Number(session.created) * 1000 : Date.now(), via: 'compra', email: session.customer_details?.email ? String(session.customer_details.email).toLowerCase().slice(0, 200) : undefined });
  await env.PASES.put(codeKey(pass.code), sessionId, { expirationTtl: Math.ceil(passState(pass, cfg).expiresAt / 1000 - Date.now() / 1000) + 7 * 86400 });
  await savePass(env, cfg, sessionId, pass);
  await countEvent(env, 'purchase', { s: site, k: String(session.currency || '').toLowerCase() });
  // Aparte y sin nada que lo una a la persona: cuántas compras trajo cada medio
  await countEvent(env, 'compra_origen', { s: site, k: String(session.metadata?.origen || 'sin-dato').replace(/[^a-z0-9_-]/g, '-').slice(0, 20) });
  await recordAllySale(env, session);
  return pass;
}

async function handleRedeem(request, env, cfg, cors) {
  const body = await readJson(request);
  if (!body) return json({ error: 'bad_request' }, 400, cors);
  const { sessionId, deviceId } = body;
  const siteId = siteKey(body.siteId);
  if (!SESSION_RE.test(String(sessionId || '')) || !DEVICE_RE.test(String(deviceId || ''))) return json({ error: 'bad_request' }, 400, cors);

  let session;
  try {
    session = await stripeCall(env, 'GET', `checkout/sessions/${sessionId}`);
  } catch (e) {
    if (e.status === 404 || e.stripe?.code === 'resource_missing') return json({ error: 'session_not_found' }, 404, cors);
    console.error('redeem', e.message);
    return json({ error: 'stripe_error' }, 502, cors);
  }
  if (session.payment_status !== 'paid') return json({ error: 'not_paid' }, 402, cors);
  const site = session.metadata?.site_id;
  const book = await loadBook(env, cfg);
  if (!book.ids.has(site) || (siteId && !covers(book, site, siteId))) return json({ error: 'bad_session' }, 403, cors);

  if (await isRevoked(env, sid12(sessionId))) return json({ error: 'revoked' }, 403, cors);
  let pass = await loadPass(env, sessionId);
  if (!pass) {
    pass = await createPassFromSession(env, cfg, book, session);
    if (!pass) return json({ error: 'expired' }, 410, cors);
  }
  const r = await grantAccess(env, cfg, book, sessionId, pass, deviceId);
  return r.error ? json({ error: r.error }, r.status, cors) : json(r.body, 200, cors);
}

// ---------------------------------------------------------------------------
// Códigos de acceso (convenios, hoteles, taquilla, cortesías). Los define Alberto en la hoja CODIGOS de CONTROL;
// el robot de GitHub los publica aquí. Cada uso crea un pase propio (con su código para el segundo dispositivo).
// ---------------------------------------------------------------------------
const ACCESS_CODE_RE = /^[A-Z0-9]{4,24}$/;
const accessKey = (c) => `a:${normalizeCode(c)}`;

/** Canjea un código de acceso. Devuelve { error, status } o { pass, sessionId }. */
async function redeemAccessCode(env, cfg, book, rawCode, siteId, deviceId) {
  const norm = normalizeCode(rawCode);
  if (!ACCESS_CODE_RE.test(norm)) return null;
  const raw = await env.PASES.get(accessKey(norm));
  if (!raw) return null;
  const acc = JSON.parse(raw);
  if (siteId && !covers(book, acc.site, siteId)) return { error: 'code_not_found', status: 404 };
  if (acc.expiresAt && acc.expiresAt <= Date.now()) return { error: 'code_expired', status: 410 };

  // El mismo dispositivo que vuelve a escribir el código recupera su pase (no gasta otro uso)
  const again = await env.PASES.get(`ad:${norm}:${deviceId}`);
  const known = again ? await loadPass(env, again) : null;
  if (known) return { pass: known, sessionId: again };

  if (acc.maxUses && (acc.uses || 0) >= acc.maxUses) return { error: 'code_exhausted', status: 410 };
  const bytes = crypto.getRandomValues(new Uint8Array(12));
  const sessionId = `acc_${Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')}`;
  // El pase de un código también empieza con el primer audio de pago; `hours` de la hoja (si trae) fija cuántos días dura
  const pass = newPass(cfg, book, acc.site, { via: 'codigo', ...(acc.hours ? { days: Math.max(1, Math.ceil(acc.hours / 24)) } : {}) });
  const life = Math.ceil(passState(pass, cfg).expiresAt / 1000 - Date.now() / 1000) + 7 * 86400;
  await env.PASES.put(codeKey(pass.code), sessionId, { expirationTtl: life });
  await savePass(env, cfg, sessionId, pass);
  await env.PASES.put(`ad:${norm}:${deviceId}`, sessionId, { expirationTtl: life });
  acc.uses = (acc.uses || 0) + 1;
  await env.PASES.put(accessKey(norm), JSON.stringify(acc));
  await countEvent(env, 'code_redeem', { s: acc.site });
  return { pass, sessionId };
}

// Freno a quien prueba códigos al azar: máximo 15 intentos fallidos por hora desde la misma conexión
const CODE_FAIL_LIMIT = 15;
const failKey = (request) => `rl:${request.headers.get('CF-Connecting-IP') || 'x'}:${Math.floor(Date.now() / 3600000)}`;
async function codeFails(env, request) {
  return Number((await env.PASES.get(failKey(request))) || 0);
}
async function noteCodeFail(env, request) {
  try {
    await env.PASES.put(failKey(request), String((await codeFails(env, request)) + 1), { expirationTtl: 3700 });
  } catch {
    /* sin contador: no se bloquea a nadie por un fallo del almacén */
  }
}

async function handleCode(request, env, cfg, cors) {
  const body = await readJson(request);
  if (!body) return json({ error: 'bad_request' }, 400, cors);
  if ((await codeFails(env, request)) >= CODE_FAIL_LIMIT) return json({ error: 'too_many_attempts' }, 429, cors);
  const { code, deviceId } = body;
  const siteId = siteKey(body.siteId);
  if (!DEVICE_RE.test(String(deviceId || ''))) return json({ error: 'bad_request' }, 400, cors);
  const norm = normalizeCode(code);
  if (norm.length < 4 || norm.length > 24) return json({ error: 'bad_request' }, 400, cors);

  const book = await loadBook(env, cfg);
  let sessionId = norm.length === 8 ? await env.PASES.get(codeKey(code)) : null;
  let pass = sessionId ? await loadPass(env, sessionId) : null;
  if (pass && siteId && !covers(book, pass.site, siteId)) {
    await noteCodeFail(env, request);
    return json({ error: 'code_not_found' }, 404, cors);
  }
  if (!pass) {
    // No es el código de un pase comprado: puede ser un código de acceso
    const r = await redeemAccessCode(env, cfg, book, code, siteId, deviceId);
    if (!r) {
      await noteCodeFail(env, request);
      return json({ error: 'code_not_found' }, 404, cors);
    }
    if (r.error) {
      if (r.status === 404) await noteCodeFail(env, request);
      return json({ error: r.error }, r.status, cors);
    }
    ({ pass, sessionId } = r);
  }
  const r = await grantAccess(env, cfg, book, sessionId, pass, deviceId);
  return r.error ? json({ error: r.error }, r.status, cors) : json(r.body, 200, cors);
}

/** El robot de GitHub publica aquí los códigos de la hoja CODIGOS. Solo con la clave CODES_KEY. */
async function handleAdminCodes(request, env, cors) {
  const auth = request.headers.get('Authorization') || '';
  if (!env.CODES_KEY) return json({ error: 'not_configured' }, 503, cors);
  if (!timingSafeEqual(auth, `Bearer ${env.CODES_KEY}`)) return json({ error: 'unauthorized' }, 401, cors);
  let body;
  try {
    const text = await request.text();
    if (text.length > 200_000) return json({ error: 'bad_request' }, 400, cors);
    body = JSON.parse(text);
  } catch {
    return json({ error: 'bad_request' }, 400, cors);
  }
  const book = await loadBook(env, settings(env));
  const result = { saved: 0, removed: 0, rejected: [] };
  for (const c of Array.isArray(body?.codes) ? body.codes.slice(0, 500) : []) {
    const norm = normalizeCode(c?.code);
    const site = siteKey(c?.site);
    if (!ACCESS_CODE_RE.test(norm) || !book.ids.has(site)) {
      result.rejected.push(String(c?.code || '').slice(0, 24));
      continue;
    }
    const key = accessKey(norm);
    if (c.active === false) {
      await env.PASES.delete?.(key);
      result.removed++;
      continue;
    }
    const prev = JSON.parse((await env.PASES.get(key)) || 'null');
    const num = (v) => (Number.isFinite(Number(v)) && Number(v) > 0 ? Math.floor(Number(v)) : 0);
    const expiresAt = c.expires ? Date.parse(`${String(c.expires).slice(0, 10)}T23:59:59-06:00`) : 0;
    const vence = Number.isFinite(expiresAt) ? expiresAt : 0;
    // Un código con fecha de vencimiento se borra solo del almacén una semana después de vencer (KV pide al menos 60 s)
    const ttl = vence ? Math.max(60, Math.ceil((vence - Date.now()) / 1000) + 7 * 86400) : 0;
    await env.PASES.put(key, JSON.stringify({ site, hours: Math.min(num(c.hours), 24 * 400) || 0, maxUses: num(c.uses), expiresAt: vence, uses: prev?.uses || 0 }), ttl ? { expirationTtl: ttl } : undefined);
    result.saved++;
  }
  return json(result, 200, cors);
}

// ---------------------------------------------------------------------------
// Correos con el pase: uno al terminar la compra (mandarCorreoDeCompra) y otro para recuperarlo (C3). El código NUNCA se muestra en pantalla: solo se manda al correo con el que se pagó.
// Necesita un servicio de correo (Resend): variables RESEND_API_KEY y RECOVERY_FROM. Sin ellas la función no se ofrece.
// ---------------------------------------------------------------------------
const MAX_RESETS = 3;
const recoveryReady = (env) => Boolean(env.RESEND_API_KEY && env.RECOVERY_FROM);

const RECOVERY_TEXT = {
  es: { subject: 'Tu pase de Xolotli', hello: 'Estos son tus pases de Xolotli. Escribe el código en la app (Pase → «Ya tengo un código») en tu teléfono nuevo.', line: (n, c, d) => `${n}: código ${c} (dura ${d} días desde el primer audio de pago)`, bye: 'Si no pediste este correo, ignóralo: nadie puede usar tu pase sin el código.' },
  en: { subject: 'Your Xolotli pass', hello: 'Here are your Xolotli passes. Type the code in the app (Pass → "I have a code") on your new phone.', line: (n, c, d) => `${n}: code ${c} (lasts ${d} days from the first paid audio)`, bye: 'If you did not ask for this email, ignore it: nobody can use your pass without the code.' },
  fr: { subject: 'Votre pass Xolotli', hello: 'Voici vos pass Xolotli. Saisissez le code dans l’application (Pass → « J’ai un code ») sur votre nouveau téléphone.', line: (n, c, d) => `${n} : code ${c} (valable ${d} jours à partir du premier audio payant)`, bye: 'Si vous n’avez pas demandé cet e-mail, ignorez-le : personne ne peut utiliser votre pass sans le code.' },
  pl: { subject: 'Twój karnet Xolotli', hello: 'Oto Twoje karnety Xolotli. Wpisz kod w aplikacji (Karnet → „Mam kod”) na nowym telefonie.', line: (n, c, d) => `${n}: kod ${c} (ważny ${d} dni od pierwszego płatnego nagrania)`, bye: 'Jeśli to nie Ty poprosiłeś o tę wiadomość, zignoruj ją: bez kodu nikt nie użyje Twojego karnetu.' },
  de: { subject: 'Dein Xolotli-Pass', hello: 'Hier sind deine Xolotli-Pässe. Gib den Code in der App ein (Pass → „Ich habe einen Code“), auf deinem neuen Handy.', line: (n, c, d) => `${n}: Code ${c} (gilt ${d} Tage ab dem ersten kostenpflichtigen Audio)`, bye: 'Wenn du diese E-Mail nicht angefordert hast, ignoriere sie: Ohne den Code kann niemand deinen Pass nutzen.' },
  pt: { subject: 'Seu passe Xolotli', hello: 'Estes são seus passes Xolotli. Digite o código no app (Passe → «Já tenho um código») no seu novo celular.', line: (n, c, d) => `${n}: código ${c} (vale ${d} dias a partir do primeiro áudio pago)`, bye: 'Se você não pediu este e-mail, ignore: ninguém pode usar seu passe sem o código.' },
  it: { subject: 'Il tuo pass Xolotli', hello: 'Ecco i tuoi pass Xolotli. Inserisci il codice nell’app (Pass → «Ho un codice») sul tuo nuovo telefono.', line: (n, c, d) => `${n}: codice ${c} (vale ${d} giorni dal primo audio a pagamento)`, bye: 'Se non hai richiesto questa e-mail, ignorala: nessuno può usare il tuo pass senza il codice.' },
};

/** Manda un correo con Resend. `unico` evita que el mismo correo salga dos veces si se pide de nuevo (Resend lo recuerda 24 horas). */
const enviarCorreo = (env, to, mensaje, unico = '') =>
  fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json', ...(unico ? { 'Idempotency-Key': unico } : {}) },
    body: JSON.stringify({ from: env.RECOVERY_FROM, reply_to: 'contacto@xolotli.com', to: [to], ...mensaje }),
  });

/** Nombre de un sitio o de un pase combinado, como lo lee la gente. */
const nombreDelPase = (book, site, lang) => book.table?.combos[site]?.nombre?.[lang] || book.table?.combos[site]?.nombre?.es || book.table?.sites[site]?.nombre || site;

async function sendRecoveryEmail(env, to, lang, lines) {
  const t = RECOVERY_TEXT[lang] || RECOVERY_TEXT.es;
  const res = await enviarCorreo(env, to, { subject: t.subject, text: `${t.hello}\n\n${lines.map((l) => `• ${l}`).join('\n')}\n\n${t.bye}\n\nXolotli · xolotli.com` });
  return res.ok;
}

/**
 * Al terminar una compra: manda el pase (enlace y código) al correo con el que se pagó, una sola vez por compra.
 * Devuelve 'enviado', 'ya' (se mandó antes), 'no' (sin servicio de correo, sin dirección, o Resend la rechazó) o 'reintentar' (fallo pasajero).
 */
async function mandarCorreoDeCompra(env, cfg, book, session, pass) {
  const to = String(session.customer_details?.email || '').trim().toLowerCase();
  if (!recoveryReady(env) || !EMAIL_RE.test(to)) return 'no';
  const marca = `mq:${session.id}`;
  if (await env.PASES.get(marca)) return 'ya';
  const idioma = normalizeLang(session.locale);
  const destino = { base: cfg.origins[0] || 'https://xolotli.com', sitio: book.table?.sites[pass.site] ? pass.site : '', codigo: pass.code };
  const enlace = enlaceDelPase({ ...destino, idioma });
  const datos = { idioma, nombre: nombreDelPase(book, pass.site, idioma), codigo: pass.code, enlace, enlaceSegundo: enlaceDelPase(destino), dias: pass.days || cfg.days, plazo: cfg.sessionDays, telefonos: cfg.maxDevices };
  const intentar = (mensaje, unico) => enviarCorreo(env, to, mensaje, unico).then((r) => r.status, () => 0);
  const mensaje = correoDeCompra(datos);
  let status = await intentar(mensaje, `compra/${session.id}`);
  // Rechazado: puede ser por la imagen del QR. El pase importa más que la imagen, así que se manda sin ella
  if (mensaje.attachments && status >= 400 && status < 500 && status !== 409 && status !== 429) {
    console.error('correo de compra con QR', status);
    status = await intentar(correoDeCompra({ ...datos, conQr: false }), `compra/${session.id}/sin-qr`);
  }
  // 409: el mismo correo ya se pidió hace un momento (dos avisos a la vez)
  if ((status >= 200 && status < 300) || status === 409) {
    await env.PASES.put(marca, '1', { expirationTtl: cfg.sessionDays * 86400 });
    return 'enviado';
  }
  console.error('correo de compra', status);
  return status === 0 || status === 429 || status >= 500 ? 'reintentar' : 'no';
}

async function handleRecover(request, env, cfg, cors) {
  if (!recoveryReady(env)) return json({ error: 'not_configured' }, 503, cors);
  const body = await readJson(request);
  const email = String(body?.email || '').trim().toLowerCase();
  if (!EMAIL_RE.test(email)) return json({ error: 'bad_request' }, 400, cors);
  if ((await codeFails(env, request)) >= CODE_FAIL_LIMIT) return json({ error: 'too_many_attempts' }, 429, cors);
  await noteCodeFail(env, request); // cada intento cuenta: esto no es para probar correos ajenos
  const lang = Object.hasOwn(RECOVERY_TEXT, String(body?.lang || '').slice(0, 2)) ? String(body.lang).slice(0, 2) : 'es';
  const book = await loadBook(env, cfg);
  let list;
  try {
    list = await stripeCall(env, 'GET', `checkout/sessions?customer_details[email]=${encodeURIComponent(email)}&limit=20`);
  } catch (e) {
    console.error('recuperar', e.message);
    return json({ error: 'stripe_error' }, 502, cors);
  }
  const lines = [];
  for (const sess of list?.data || []) {
    if (sess.payment_status !== 'paid' || String(sess.customer_details?.email || '').toLowerCase() !== email) continue;
    const site = sess.metadata?.site_id;
    if (!book.ids.has(site) || (await isRevoked(env, sid12(sess.id)))) continue;
    const pass = await loadPass(env, sess.id);
    if (!pass || !passState(pass, cfg).active) continue;
    // Teléfono perdido o cambiado: se liberan los lugares del pase (hasta MAX_RESETS veces)
    if (pass.devices.length && (pass.resets || 0) < MAX_RESETS) {
      pass.devices = [];
      pass.resets = (pass.resets || 0) + 1;
      await savePass(env, cfg, sess.id, pass);
    }
    lines.push((RECOVERY_TEXT[lang] || RECOVERY_TEXT.es).line(nombreDelPase(book, site, lang), pass.code, pass.days || cfg.days));
  }
  // Misma respuesta haya o no pases: no se confirma a nadie si un correo tiene compras
  if (lines.length) {
    const ok = await sendRecoveryEmail(env, email, lang, lines).catch(() => false);
    if (ok) await countEvent(env, 'pass_recover', {});
  }
  return json({ ok: true }, 200, cors);
}

/** Reporte de canjes de los códigos de acceso (para Viator y similares). Solo con la clave CODES_KEY. Sin datos de personas: solo cuántas veces se usó cada código. */
async function handleAdminRedemptions(request, env, cors) {
  const auth = request.headers.get('Authorization') || '';
  if (!env.CODES_KEY) return json({ error: 'not_configured' }, 503, cors);
  if (!timingSafeEqual(auth, `Bearer ${env.CODES_KEY}`)) return json({ error: 'unauthorized' }, 401, cors);
  if (typeof env.PASES.list !== 'function') return json({ error: 'not_configured' }, 503, cors);
  const rows = [];
  let cursor;
  for (let page = 0; page < 10; page++) {
    const res = await env.PASES.list({ prefix: 'a:', limit: 1000, ...(cursor ? { cursor } : {}) });
    for (const k of res.keys || []) {
      const acc = JSON.parse((await env.PASES.get(k.name)) || 'null');
      if (acc) rows.push({ code: k.name.slice(2), site: acc.site, hours: acc.hours || 0, maxUses: acc.maxUses || 0, uses: acc.uses || 0, expiresAt: acc.expiresAt || 0 });
    }
    if (res.list_complete || !res.cursor) break;
    cursor = res.cursor;
  }
  rows.sort((a, b) => a.code.localeCompare(b.code));
  return json({ total: rows.length, used: rows.filter((r) => r.uses > 0).length, redemptions: rows.reduce((n, r) => n + r.uses, 0), codes: rows }, 200, cors);
}

async function handleStatus(request, env, cors) {
  const body = await readJson(request);
  const payload = body ? await verifyToken(body.token, env.TOKEN_SECRET) : null;
  if (payload && (await isRevoked(env, payload.sid))) return json({ valid: false, revoked: true }, 200, cors);
  if (!payload) return json({ valid: false }, 200, cors);
  // Con clave sin fecha de inicio: se dice cómo va el pase y, si ya empezó (en este u otro teléfono), se manda una clave nueva con su vencimiento real
  if (!payload.act && payload.sess) {
    const cfg = settings(env);
    // `start: true` = la persona abrió a leer una parada de pago (lo que cuenta como uso igual que escuchar): si aún no había empezado, empieza ahora
    if (body.start === true) await pendingPassAllows(env, cfg, payload, true);
    const pass = await loadPass(env, payload.sess);
    const st = passState(pass, cfg);
    if (!pass || !st.active) return json({ valid: false, expired: true }, 200, cors);
    if (!st.pending) {
      const book = await loadBook(env, cfg);
      const g = await passGrantBody(env, cfg, book, payload.sess, pass, payload.dev);
      return json({ valid: true, expiresAt: g.expiresAt, site: g.site, activated: true, days: g.days, token: g.token }, 200, cors);
    }
    return json({ valid: true, expiresAt: st.expiresAt, site: payload.site, activated: false, startBy: st.startBy, days: pass.days }, 200, cors);
  }
  return json({ valid: true, expiresAt: payload.exp, site: payload.site, activated: true }, 200, cors);
}

const toPrices = (e) => ({
  ...(e?.mxn ? { mxn: { amount: e.mxn, currency: 'mxn' } } : {}),
  ...(e?.usd ? { usd: { amount: e.usd, currency: 'usd' } } : {}),
});

async function handleConfig(env, cfg, cors, url) {
  const aportes = aportesActivos(env) ? { aportes: MONTOS } : {};
  if (cfg.free) return json({ free: true, ...aportes, prices: {}, passHours: hoursOf(cfg), passDays: cfg.days, maxDevices: cfg.maxDevices }, 200, { ...cors, 'Cache-Control': 'no-store' });
  const book = await loadBook(env, cfg);
  const siteId = siteKey(url.searchParams.get('site'));
  const site = book.table ? book.table.sites[siteId] : null;
  // Pases combinados que abren este sitio (todos, si no se pidió uno)
  const combos = Object.entries(book.table?.combos || {})
    .filter(([id, c]) => c.acceso !== 'gratis' && (!siteId || coversSite(book.table, id, siteId)))
    .map(([id, c]) => ({ id, name: c.nombre, sites: c.sitios, prices: toPrices(c), days: c.dias || cfg.days }));
  let prices = toPrices(site);
  // Sitio sin precio propio (o sin tabla): el precio general de Stripe
  if (!prices.mxn) {
    try {
      prices = await getPrices(env);
    } catch (e) {
      console.error('config', e.message);
      return json({ error: 'stripe_error' }, 502, cors);
    }
  }
  return json({ prices, access: site?.acceso || 'pago', ...(cfg.paySites.length ? { paySites: cfg.paySites } : {}), ...(combos.length ? { combos } : {}), passHours: hoursOf(cfg), passDays: cfg.days, maxDevices: cfg.maxDevices, startWindowDays: cfg.sessionDays, ...(recoveryReady(env) ? { recovery: true } : {}), ...aportes }, 200, { ...cors, 'Cache-Control': 'public, max-age=300' });
}

/**
 * Interpreta "Range: bytes=a-b" / "bytes=a-" / "bytes=-n" para un archivo de `size` bytes.
 * Devuelve null si no hay Range válido de un solo tramo (se manda el archivo completo),
 * { unsatisfiable: true } si el tramo cae fuera del archivo, o { start, end } (ambos incluidos).
 */
export function parseRange(header, size) {
  const m = /^bytes=(\d*)-(\d*)$/.exec(String(header || '').trim());
  if (!m || (m[1] === '' && m[2] === '')) return null;
  if (size <= 0) return { unsatisfiable: true };
  let start;
  let end;
  if (m[1] === '') {
    // bytes=-n → los últimos n bytes
    const n = parseInt(m[2], 10);
    if (n === 0) return { unsatisfiable: true };
    start = Math.max(0, size - n);
    end = size - 1;
  } else {
    start = parseInt(m[1], 10);
    end = m[2] === '' ? size - 1 : Math.min(parseInt(m[2], 10), size - 1);
    if (start >= size || end < start) return { unsatisfiable: true };
  }
  return { start, end };
}

async function handleAudio(request, env, cfg, cors, url) {
  const m = url.pathname.match(AUDIO_RE);
  if (!m) return new Response('No encontrado', { status: 404, headers: cors });
  const premium = m[1] === 'pago';
  if (premium && !cfg.free) {
    const book = await loadBook(env, cfg);
    // Un sitio marcado como gratis entrega también sus audios "de pago" sin clave
    if (!isFreeSite(book, siteForPiece(book.table, m[3]))) {
      const payload = await verifyToken(url.searchParams.get('t'), env.TOKEN_SECRET);
      if (!tokenAllowsPiece(book, payload, m[3]) || (await isRevoked(env, payload.sid))) return new Response('Sin acceso', { status: 401, headers: cors });
      // El primer audio de pago hace que empiece a contar el pase (solo al pedir el archivo, no al comprobar su tamaño)
      // `d=1` = la app lo está DESCARGANDO para usarlo sin internet: se entrega, pero no cuenta como «primer audio» (los días empiezan al escucharlo)
      if (!(await pendingPassAllows(env, cfg, payload, request.method !== 'HEAD' && url.searchParams.get('d') !== '1'))) return new Response('Sin acceso', { status: 401, headers: cors });
    }
  }

  const key = `${m[1]}/${m[2]}/${m[3]}_${m[4]}.mp3`;
  // Primero se pide solo la ficha del archivo (tamaño): así el tramo pedido se calcula aquí y no depende de cómo lo interprete R2
  const info = await env.AUDIO.head(key);
  if (!info) return new Response('No encontrado', { status: 404, headers: cors });

  const headers = new Headers(cors);
  headers.set('Content-Type', 'audio/mpeg');
  headers.set('Accept-Ranges', 'bytes');
  // Libres: cualquiera puede guardarlos (también las redes de entrega). De pago: solo el navegador, ningún intermediario debe compartirlos
  headers.set('Cache-Control', premium ? 'private, max-age=3600' : 'public, max-age=86400');
  if (info.httpEtag) headers.set('ETag', info.httpEtag);

  const range = parseRange(request.headers.get('Range'), info.size);
  if (range?.unsatisfiable) {
    headers.set('Content-Range', `bytes */${info.size}`);
    return new Response(null, { status: 416, headers });
  }
  if (request.method === 'HEAD') {
    headers.set('Content-Length', String(info.size));
    return new Response(null, { status: 200, headers });
  }

  const object = await env.AUDIO.get(key, range ? { range: { offset: range.start, length: range.end - range.start + 1 } } : undefined);
  if (!object) return new Response('No encontrado', { status: 404, headers: cors });
  if (range) {
    headers.set('Content-Range', `bytes ${range.start}-${range.end}/${info.size}`);
    headers.set('Content-Length', String(range.end - range.start + 1));
    return new Response(object.body, { status: 206, headers });
  }
  headers.set('Content-Length', String(info.size));
  return new Response(object.body, { status: 200, headers });
}


/** Textos de pago de un idioma (un solo archivo con todas las piezas). Solo con una clave vigente y no cancelada. */
async function handleText(request, env, cfg, cors, url) {
  const m = url.pathname.match(TEXT_RE);
  if (!m) return new Response('No encontrado', { status: 404, headers: cors });
  // Qué sitios puede leer quien pide: todos (modo de pruebas o pase combinado), uno solo (su pase) o el de un sitio gratis
  let scope = COMBO;
  const book = await loadBook(env, cfg);
  if (!cfg.free) {
    const payload = await verifyToken(url.searchParams.get('t'), env.TOKEN_SECRET);
    if (payload && (payload.site === COMBO || book.ids.has(payload.site)) && !(await isRevoked(env, payload.sid)) && (await pendingPassAllows(env, cfg, payload, false))) {
      scope = payload.site;
    } else {
      const free = siteKey(url.searchParams.get('site'));
      if (!isFreeSite(book, free)) return new Response('Sin acceso', { status: 401, headers: cors });
      scope = free;
    }
  }
  // Qué sitios entrega: los que abre el pase (todos, si es "todos" o el modo de pruebas). Con ?site= se pide solo uno de ellos, para no bajar de más
  const asked = siteKey(url.searchParams.get('site'));
  const opens = coverageOf(book.table, scope);
  const everything = opens[0] === COMBO;
  let only = everything ? null : opens;
  if (asked && book.table?.sites[asked] && (everything || opens.includes(asked))) only = [asked];
  const tag = only ? only.join('+') : '';
  const object = await env.AUDIO.get(`texto/${m[1]}.json`);
  if (!object) return new Response('No encontrado', { status: 404, headers: cors });
  const headers = new Headers(cors);
  headers.set('Content-Type', 'application/json; charset=utf-8');
  // Solo el navegador de quien pagó lo guarda (para usarlo sin internet); ninguna red intermedia debe compartirlo
  headers.set('Cache-Control', 'private, max-age=300');
  const etag = object.httpEtag ? (!tag ? object.httpEtag : `${object.httpEtag.replace(/"$/, '')}-${tag}"`) : '';
  if (etag) headers.set('ETag', etag);
  if (etag && request.headers.get('If-None-Match') === etag) return new Response(null, { status: 304, headers });
  if (request.method === 'HEAD') return new Response(null, { status: 200, headers });
  // Con un pase que no abre todo, solo salen los textos de las piezas de sus sitios
  if (!only || !book.table) return new Response(object.body, { status: 200, headers });
  let data;
  try {
    data = JSON.parse(await object.text());
  } catch {
    return new Response('No encontrado', { status: 404, headers: cors });
  }
  const pieces = {};
  for (const [id, value] of Object.entries(data?.pieces || {})) if (only.includes(siteForPiece(book.table, id))) pieces[id] = value;
  return new Response(JSON.stringify({ ...data, pieces }), { status: 200, headers });
}

// ---------------------------------------------------------------------------
export default {
  async fetch(request, env) {
    const cfg = settings(env);
    const url = new URL(request.url);
    const cors = corsHeaders(request, cfg);
    const origin = request.headers.get('Origin');

    try {
      if (request.method === 'OPTIONS') {
        return origin && cors['Access-Control-Allow-Origin'] ? new Response(null, { status: 204, headers: cors }) : new Response(null, { status: 403 });
      }
      // Los navegadores de otros sitios no pueden usar este servidor (los audios con clave se piden sin Origin: la clave los protege)
      if (request.method === 'POST' && origin && !cors['Access-Control-Allow-Origin']) return json({ error: 'origin_not_allowed' }, 403);

      if (url.pathname === '/estadisticas' && request.method === 'GET') return handleStats(request, env, url, cors);
      if (url.pathname === '/mensajes' && request.method === 'GET') return handleMessages(request, env, url, cors);
      if (url.pathname === '/recorridos' && request.method === 'GET') return handleVisits(request, env, url, cors);
      if (url.pathname === '/analitica' && request.method === 'GET') return handleAnalytics(request, env, url, cors);
      if (url.pathname === '/aliado' && request.method === 'GET') return handleAliado(env, url, cors);
      if (url.pathname === '/aliados/reporte' && request.method === 'GET') return handleAllyReport(request, env, url, cors);
      if (url.pathname === '/admin/aliados' && request.method === 'POST') return handleAdminAliados(request, env, cors);
      if (url.pathname === '/health') return json({ ok: true }, 200, cors);
      if (url.pathname === '/config' && request.method === 'GET') return handleConfig(env, cfg, cors, url);
      if (url.pathname === '/admin/codigos' && request.method === 'POST') return handleAdminCodes(request, env, cors);
      if (url.pathname === '/admin/canjes' && request.method === 'GET') return handleAdminRedemptions(request, env, cors);
      if (url.pathname.startsWith('/texto/') && (request.method === 'GET' || request.method === 'HEAD')) return handleText(request, env, cfg, cors, url);
      if (url.pathname.startsWith('/audio/') && (request.method === 'GET' || request.method === 'HEAD')) return handleAudio(request, env, cfg, cors, url);
      if (request.method === 'POST' && url.pathname === '/stripe-webhook') return handleStripeWebhook(request, env, cfg, cors);
      if (request.method === 'POST' && url.pathname === '/evento') return handleEvent(request, env, cfg, cors);
      if (request.method === 'POST' && url.pathname === '/contacto') return handleContact(request, env, cfg, cors);
      if (request.method === 'POST' && url.pathname === '/recorrido') return handleVisit(request, env, cfg, cors);
      if (request.method === 'POST') {
        if (!env.TOKEN_SECRET || !env.STRIPE_SECRET_KEY) return json({ error: 'not_configured' }, 503, cors);
        if (url.pathname === '/checkout') return handleCheckout(request, env, cfg, cors);
        if (url.pathname === '/aporte') return handleAporte(request, env, cfg, cors);
        if (url.pathname === '/aporte/confirmar') return handleAporteConfirmar(request, env, cors);
        if (url.pathname === '/promo') return handlePromo(request, env, cfg, cors);
        if (url.pathname === '/redeem') return handleRedeem(request, env, cfg, cors);
        if (url.pathname === '/code') return handleCode(request, env, cfg, cors);
        if (url.pathname === '/recuperar') return handleRecover(request, env, cfg, cors);
        if (url.pathname === '/status') return handleStatus(request, env, cors);
      }
      return json({ error: 'not_found' }, 404, cors);
    } catch (e) {
      console.error('error', e && e.message);
      return json({ error: 'server_error' }, 500, cors);
    }
  },
};
