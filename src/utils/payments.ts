import { PAYMENTS_API_URL, PAYMENTS_ENABLED } from '../config/payments';
import { SupportedLanguage } from '../i18n/languages';
import { PASS_HOURS } from '../config/pass';
import { activatePass, getOrCreateDeviceId, getSiteLicense, pendingLicenses } from './license';
import { getAssetUrl } from './urlHelper';
import { slugOperador } from './operador';
import { origenGuardado } from './origen';
import { rutaDe } from './rutas';
import { codigoDePase } from './codigoPase';
import type { SiteLicense } from '../types';

/** Códigos de error que puede devolver el servidor de pagos (o la conexión). */
export type PaymentErrorCode =
  | 'network'
  | 'not_paid'
  | 'session_not_found'
  | 'device_limit'
  | 'expired'
  | 'code_not_found'
  | 'promo_invalid'
  | 'promo_not_for_site'
  | 'not_for_sale'
  | 'code_expired'
  | 'code_exhausted'
  | 'bad_request'
  | 'bad_session'
  | 'bad_return_url'
  | 'not_configured'
  | 'stripe_error'
  | 'origin_not_allowed'
  | 'server_error'
  | 'unknown';

// Sin "strict" en tsconfig, TypeScript no distingue uniones por `ok`; por eso es un solo tipo con campos opcionales.
export type PaymentResult<T> = { ok: true; data: T; error?: undefined } | { ok: false; data?: undefined; error: PaymentErrorCode };

const KNOWN: PaymentErrorCode[] = [
  'not_paid', 'session_not_found', 'device_limit', 'expired', 'code_not_found', 'promo_invalid', 'promo_not_for_site', 'not_for_sale', 'code_expired', 'code_exhausted', 'bad_request', 'bad_session',
  'bad_return_url', 'not_configured', 'stripe_error', 'origin_not_allowed', 'server_error',
];

async function call(path: string, init?: RequestInit): Promise<PaymentResult<any>> {
  if (!PAYMENTS_ENABLED) return { ok: false, error: 'not_configured' };
  let res: Response;
  try {
    res = await fetch(`${PAYMENTS_API_URL}${path}`, { ...init, headers: { 'Content-Type': 'application/json', ...(init?.headers || {}) } });
  } catch {
    return { ok: false, error: 'network' };
  }
  const data = await res.json().catch(() => ({}));
  if (res.ok) return { ok: true, data };
  const code = String(data?.error || '');
  if ((KNOWN as string[]).includes(code)) return { ok: false, error: code as PaymentErrorCode };
  // Una página de error de Cloudflare (5xx) o "demasiadas solicitudes" (429) no trae código nuestro: es un fallo pasajero, se puede reintentar
  return { ok: false, error: res.status >= 500 || res.status === 429 ? 'server_error' : 'unknown' };
}

const post = (path: string, body: unknown) => call(path, { method: 'POST', body: JSON.stringify(body) });

export interface PriceSet {
  mxn?: { amount: number; currency: string };
  usd?: { amount: number; currency: string };
}

export interface PricingInfo {
  prices: PriceSet;
  /** Cómo se entra a este sitio: pase de pago o solo con un código. */
  access?: 'pago' | 'codigo' | 'gratis';
  /** Pases combinados que abren este sitio. `sites` son los ids de los sitios que abre, o "todos". */
  combos?: Array<{ id: string; name: Partial<Record<'es' | 'en' | 'fr' | 'pl', string>>; sites: string[] | 'todos'; prices: PriceSet; days?: number }>;
  passHours: number;
  /** Días que dura el pase desde el primer audio de pago. */
  passDays?: number;
  /** Días después de comprar en que todavía se puede empezar el pase. */
  startWindowDays?: number;
  /** El servidor puede mandar el código del pase al correo de la compra. */
  recovery?: boolean;
  maxDevices: number;
}

/** Precios reales de ese sitio (los da el servidor de pagos). null si no hay servidor o no responde: se usan los de la ficha del sitio. */
export async function fetchPricing(siteId: string): Promise<PricingInfo | null> {
  const r = await call(`/config?site=${encodeURIComponent(siteId.toLowerCase())}`);
  // Sin precio en pesos no hay nada confiable que mostrar: la ventana usa los precios de la ficha del sitio
  return r.ok && !r.data?.free && r.data?.prices?.mxn ? (r.data as PricingInfo) : null;
}

/** ¿El servidor está en modo de pruebas (todo gratis)? null si no se pudo saber (sin internet o sin servidor): entonces no se cambia nada. */
export async function fetchAccessMode(): Promise<{ free: boolean; paySites: string[] } | null> {
  const r = await call('/config');
  return r.ok ? { free: r.data?.free === true, paySites: Array.isArray(r.data?.paySites) ? r.data.paySites : [] } : null;
}

/** Pide la página de pago de Stripe. Si sale bien, hay que mandar al visitante a `url`. */
export async function startCheckout(siteId: string, lang: SupportedLanguage, promo?: string, currency?: 'mxn' | 'usd', aliado?: string): Promise<PaymentResult<{ url: string }>> {
  const returnUrl = `${window.location.origin}${window.location.pathname}`;
  // De dónde llegó la primera vez y por qué página entró (origen.js): queda anotado en la compra, en Stripe
  const nota = origenGuardado();
  const r = await post('/checkout', { siteId: siteId.toLowerCase(), lang, deviceId: getOrCreateDeviceId(), returnUrl, ...(promo ? { promo } : {}), ...(currency ? { currency } : {}), ...(aliado ? { aliado } : {}), ...(nota || {}) });
  if (!r.ok) return r;
  if (typeof r.data?.url !== 'string' || !/^https:\/\//.test(r.data.url)) return { ok: false, error: 'stripe_error' };
  // Se anota antes de salir a Stripe: si paga y cierra la ventana sin volver, el pase se activa solo al abrir la app otra vez en este teléfono
  savePendingSession(r.data.sessionId);
  return { ok: true, data: { url: r.data.url } };
}

/** Montos de «Paga lo que valió» por moneda; null si está apagado, sin internet o con un servidor anterior. */
export interface MontosAporte { mxn: number[]; usd: number[] }
let aportesPromise: Promise<MontosAporte | null> | null = null;
export function fetchAportes(): Promise<MontosAporte | null> {
  if (!aportesPromise) {
    aportesPromise = pedirAportes();
    // Sin internet o apagado: la próxima vez se vuelve a preguntar
    void aportesPromise.then((m) => { if (!m) aportesPromise = null; });
  }
  return aportesPromise;
}
async function pedirAportes(): Promise<MontosAporte | null> {
  const r = await call('/config');
  const a = r.ok ? r.data?.aportes : null;
  const lista = (v: unknown) => Array.isArray(v) && v.length > 0 && v.every((n) => Number.isFinite(n) && n > 0);
  return a && lista(a.mxn) && lista(a.usd) ? (a as MontosAporte) : null;
}

/** Pide la página de Stripe del pago voluntario. No crea ningún pase. */
export async function iniciarAporte(siteId: string, monto: number, moneda: 'mxn' | 'usd', lang: SupportedLanguage): Promise<PaymentResult<{ url: string }>> {
  const r = await post('/aporte', { siteId: siteId.toLowerCase(), monto, moneda, lang, returnUrl: `${window.location.origin}${window.location.pathname}` });
  if (!r.ok) return r;
  if (typeof r.data?.url !== 'string' || !/^https:\/\//.test(r.data.url)) return { ok: false, error: 'stripe_error' };
  return { ok: true, data: { url: r.data.url } };
}

export const confirmarAporte = (sessionId: string): Promise<PaymentResult<any>> => post('/aporte/confirmar', { sessionId });

function storeGrant(fallbackSite: string, d: any): SiteLicense {
  return activatePass(String(d.site || fallbackSite), PASS_HOURS, { token: d.token, expiresAt: d.expiresAt, code: d.code, covers: Array.isArray(d.covers) ? d.covers.map(String) : undefined, activated: d.activated === false ? false : undefined, days: Number(d.days) || undefined });
}

/**
 * Un pase comprado empieza con el primer audio o la primera lectura de pago (en este teléfono o en otro). Aquí se le pregunta
 * al servidor si ya empezó; si sí, se guarda la clave nueva con su vencimiento real. Devuelve true si algo cambió.
 * Con `start`, la pregunta además le dice al servidor que lo empiece ahora (es lo que pasa al abrir a leer una parada de pago).
 */
async function refreshLicenses(list: SiteLicense[], start: boolean): Promise<boolean> {
  let changed = false;
  for (const lic of list) {
    const r = await post('/status', { token: lic.token, ...(start ? { start: true } : {}) });
    if (!r.ok) continue;
    if (r.data?.valid === false) {
      // El plazo para empezarlo pasó (o lo cancelaron): ya no sirve
      activatePass(lic.site_id, 0, { expiresAt: Date.now() });
      changed = true;
    } else if (r.data?.activated && r.data?.token) {
      activatePass(lic.site_id, 0, { token: r.data.token, expiresAt: r.data.expiresAt, code: lic.code, covers: lic.covers, days: Number(r.data.days) || lic.days });
      changed = true;
    }
  }
  return changed;
}

export const refreshPendingPasses = (): Promise<boolean> => refreshLicenses(pendingLicenses(), false);

/**
 * La persona abrió a leer una parada de pago: si su pase (el del sitio o uno combinado que lo incluya) aún no había empezado,
 * empieza ahora, igual que con el primer audio. Sin pase pendiente no hace nada ni llama al servidor.
 */
export async function startPassOnRead(siteId: string): Promise<boolean> {
  const lic = getSiteLicense(siteId);
  if (!lic || !lic.token || lic.activated !== false) return false;
  return refreshLicenses([lic], true);
}

/** Tabla pública de precios (la misma que lee el servidor de cobro). Sirve de respaldo cuando el servidor no contesta. */
export interface PriceTable {
  sites: Record<string, { nombre?: string; acceso?: string; mxn?: number | null; usd?: number | null }>;
  combos: Record<string, { nombre?: Record<string, string | undefined>; sitios: string[] | 'todos'; mxn?: number | null; usd?: number | null }>;
}
let priceTablePromise: Promise<PriceTable | null> | null = null;
export function fetchPriceTable(): Promise<PriceTable | null> {
  if (!priceTablePromise) {
    priceTablePromise = fetch(getAssetUrl('data/precios.json'))
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => (d && typeof d === 'object' && d.sites && d.combos ? (d as PriceTable) : null))
      .catch(() => null);
    // Si falló, la próxima vez se intenta de nuevo
    priceTablePromise.then((v) => {
      if (!v) priceTablePromise = null;
    });
  }
  return priceTablePromise;
}

/** El visitante regresó de Stripe: se confirma el pago y el pase queda guardado en este dispositivo. */
async function redeemSession(sessionId: string, siteId = ''): Promise<PaymentResult<SiteLicense>> {
  const r = await post('/redeem', { sessionId, deviceId: getOrCreateDeviceId(), ...(siteId ? { siteId: siteId.toLowerCase() } : {}) });
  return r.ok ? { ok: true, data: storeGrant(siteId || 'mna', r.data) } : r;
}

/** Activa el pase de otra persona/dispositivo con su código corto (máximo 2 dispositivos por pase). */
export async function redeemCode(code: string, siteId: string): Promise<PaymentResult<SiteLicense>> {
  const r = await post('/code', { code, siteId: siteId.toLowerCase(), deviceId: getOrCreateDeviceId() });
  return r.ok ? { ok: true, data: storeGrant(siteId, r.data) } : r;
}

/** Pide que el código del pase llegue al correo con el que se pagó. Siempre responde igual haya o no compras (así no se revela quién compró). */
export async function requestRecovery(email: string, lang: SupportedLanguage): Promise<PaymentResult<{ ok: true }>> {
  const r = await post('/recuperar', { email: email.trim(), lang });
  return r.ok ? { ok: true, data: { ok: true } } : r;
}

export type PaymentReturn = { status: 'paid'; sessionId: string } | { status: 'cancelled' };

const PENDING_KEY = 'audioguias_pending_session';
const PENDING_SINCE_KEY = 'audioguias_pending_since';
const SESSION_ID_RE = /^cs_(test|live)_[A-Za-z0-9]{10,200}$/;
// Un pago pendiente se sigue intentando canjear hasta por 7 días; después se olvida (el servidor tampoco lo aceptaría mucho más tiempo)
const PENDING_MAX_AGE_MS = 7 * 24 * 3600 * 1000;

/** Pago que todavía no se canjea: salió a Stripe y no ha vuelto, o volvió sin internet. Se reintenta al abrir la app. */
function getPendingSession(): string | null {
  try {
    const v = localStorage.getItem(PENDING_KEY);
    if (!v || !SESSION_ID_RE.test(v)) return null;
    const since = parseInt(localStorage.getItem(PENDING_SINCE_KEY) || '0', 10);
    if (since && Date.now() - since > PENDING_MAX_AGE_MS) {
      clearPendingSession();
      return null;
    }
    return v;
  } catch {
    return null;
  }
}

function savePendingSession(id: unknown): void {
  if (typeof id !== 'string' || !SESSION_ID_RE.test(id)) return;
  try {
    localStorage.setItem(PENDING_KEY, id);
    localStorage.setItem(PENDING_SINCE_KEY, String(Date.now()));
  } catch {
    /* si no se puede guardar, el canje se intenta igual al regresar de Stripe */
  }
}

function clearPendingSession(): void {
  try {
    localStorage.removeItem(PENDING_KEY);
    localStorage.removeItem(PENDING_SINCE_KEY);
  } catch {
    /* sin almacenamiento */
  }
}

/** Errores que se pueden arreglar reintentando más tarde: el pago pendiente se conserva. */
export const RETRYABLE_ERRORS: PaymentErrorCode[] = ['network', 'server_error', 'stripe_error', 'not_paid', 'not_configured'];

/** Canjea el pago pendiente (si hay). Si sale bien o el error ya no tiene remedio, lo olvida. */
export async function redeemPendingSession(fallbackSessionId?: string): Promise<PaymentResult<SiteLicense> | null> {
  // Si el navegador no deja guardar datos, se usa el pago que acaba de venir en la dirección (se intenta una vez)
  const id = getPendingSession() || fallbackSessionId || null;
  if (!id) return null;
  const r = await redeemSession(id);
  if (r.ok || !RETRYABLE_ERRORS.includes(r.error)) clearPendingSession();
  return r;
}

/**
 * Si la página se abrió al regresar de Stripe (?pago=ok&session_id=… o ?pago=cancelado), lo devuelve
 * y limpia la dirección para que un recargo no repita el canje.
 */
export function readPaymentReturn(): PaymentReturn | null {
  if (typeof window === 'undefined') return null;
  let result: PaymentReturn | null = null;
  try {
    const params = new URLSearchParams(window.location.search);
    const flag = params.get('pago');
    if (flag === 'ok') {
      const id = params.get('session_id') || '';
      if (SESSION_ID_RE.test(id)) {
        result = { status: 'paid', sessionId: id };
        savePendingSession(id);
      }
    } else if (flag === 'cancelado') {
      result = { status: 'cancelled' };
      clearPendingSession(); // no pagó: no hay nada que confirmar después
    }
    if (flag) {
      params.delete('pago');
      params.delete('session_id');
      const qs = params.toString();
      window.history.replaceState(null, '', `${window.location.pathname}${qs ? `?${qs}` : ''}${window.location.hash}`);
    }
  } catch {
    /* sin acceso a la dirección: se ignora */
  }
  return result;
}

// ---------------------------------------------------------------------------
// Códigos de descuento
// ---------------------------------------------------------------------------

/** Revisa un código de descuento sin cobrar nada. Devuelve el código en mayúsculas y su porcentaje. */
export async function previewPromo(siteId: string, code: string): Promise<PaymentResult<{ code: string; percentOff: number }>> {
  const r = await post('/promo', { siteId: siteId.toLowerCase(), code: code.trim() });
  if (!r.ok) return r;
  const pct = Number(r.data?.percentOff);
  if (!(pct > 0 && pct <= 100)) return { ok: false, error: 'promo_invalid' };
  return { ok: true, data: { code: String(r.data.code), percentOff: pct } };
}

const PROMO_KEY = 'audioguias_promo';
const PROMO_MAX_AGE_MS = 30 * 24 * 3600 * 1000;
const PROMO_CODE_RE = /^[A-Za-z0-9-]{2,40}$/;

/** Código guardado de una tarjeta o enlace (por ejemplo, el QR de un hotel). Se olvida a los 30 días. */
export function getSavedPromo(): string | null {
  try {
    const raw = localStorage.getItem(PROMO_KEY);
    if (!raw) return null;
    const v = JSON.parse(raw) as { code?: string; at?: number };
    if (!v.code || !PROMO_CODE_RE.test(v.code) || !v.at || Date.now() - v.at > PROMO_MAX_AGE_MS) {
      localStorage.removeItem(PROMO_KEY);
      return null;
    }
    return v.code;
  } catch {
    return null;
  }
}

export function savePromo(code: string): void {
  try {
    localStorage.setItem(PROMO_KEY, JSON.stringify({ code, at: Date.now() }));
  } catch {
    /* sin almacenamiento: el código se pierde al cerrar, no pasa nada */
  }
}

export function clearSavedPromo(): void {
  try {
    localStorage.removeItem(PROMO_KEY);
  } catch {
    /* sin almacenamiento */
  }
}

/**
 * Si la página se abrió con ?c=CODIGO (el QR de un hotel, por ejemplo), guarda el código y lo quita de la dirección.
 * Devuelve el código guardado, o null.
 */
export function capturePromoFromUrl(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const params = new URLSearchParams(window.location.search);
    const raw = params.get('c');
    if (raw === null) return getSavedPromo();
    params.delete('c');
    const qs = params.toString();
    window.history.replaceState(window.history.state, '', `${window.location.pathname}${qs ? `?${qs}` : ''}${window.location.hash}`);
    if (PROMO_CODE_RE.test(raw)) {
      savePromo(raw.toUpperCase());
      return raw.toUpperCase();
    }
  } catch {
    /* sin acceso a la dirección */
  }
  return getSavedPromo();
}

/** Un QR o enlace con ?pase=CODIGO trae el código del pase para el segundo teléfono. Se quita de la dirección y se devuelve. */
export function capturePassFromUrl(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const params = new URLSearchParams(window.location.search);
    const raw = params.get('pase');
    // En la página de una empresa (/con/…) el código es de ella: lo activa el pasajero con su botón y se queda en la dirección para compartirla
    if (raw === null || slugOperador(window.location.pathname)) return null;
    params.delete('pase');
    const qs = params.toString();
    window.history.replaceState(window.history.state, '', `${window.location.pathname}${qs ? `?${qs}` : ''}${window.location.hash}`);
    return codigoDePase(raw);
  } catch {
    return null;
  }
}

/** Dirección que activa el pase en otro teléfono y abre ahí el mismo sitio (la usa el QR y el botón de compartir). */
export function passShareUrl(code: string, siteId = ''): string {
  return `https://xolotli.com${rutaDe(siteId)}?pase=${encodeURIComponent(code)}`;
}

/** Nombre y descuento de un aliado activo (hotel, Airbnb…), para su enlace xolotli.com/h/<slug>. */
export async function fetchAliado(slug: string): Promise<{ slug: string; nombre: string; percentOff: number } | null> {
  const r = await call(`/aliado?slug=${encodeURIComponent(slug)}`);
  if (!r.ok || typeof r.data?.slug !== 'string') return null;
  return { slug: r.data.slug, nombre: String(r.data.nombre || r.data.slug), percentOff: Number(r.data.percentOff) || 0 };
}
