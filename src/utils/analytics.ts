import { slugDeRuta } from './aliado';
import { slugOperador } from './operador';
import { anotarOrigen } from './origen';
import { PAYMENTS_API_URL } from '../config/payments';
import { clasificarDispositivo } from './dispositivo';

/**
 * Conteo anónimo de uso. Solo se manda el nombre del evento y, si aplica, la obra, el idioma, el tipo de audio y el tipo de dispositivo
 * (iPhone, Android o computadora, y la familia del navegador; nunca el modelo ni el texto completo del navegador).
 * NO se manda ningún identificador de dispositivo ni de persona, y no se guardan cookies. Aparte, el teléfono guarda una nota de cómo
 * llegó la persona la primera vez (origen.js), que no viaja con estos conteos: solo con la compra de un pase.
 * Además, al cerrar la app se manda UN resumen de la visita (pantallas por las que pasó, cuántos audios, cuánto tiempo);
 * ese resumen vive solo en memoria y tampoco lleva identificador. Ver el aviso de privacidad (src/i18n/aviso.ts).
 * Si no hay servidor de cobro configurado, no hace nada. Nunca debe romper la app: todo falla en silencio.
 */
export type AnalyticsEvent =
  | 'app_open'
  | 'piece_view'
  | 'audio_play'
  | 'audio_end'
  | 'paywall_open'
  | 'checkout_start'
  | 'lang_change'
  | 'route_start'
  | 'tour_done'
  | 'install'
  | 'offline_download'
  | 'screen_view'
  | 'audio_stop'
  | 'util_si'
  | 'util_no'
  | 'pass_code_shared'
  | 'sample_play'
  | 'guide_sample'
  | 'sample_tap'
  | 'sample_half'
  | 'review'
  | 'aporte_ver'
  | 'aporte_ir'
  | 'app_error'
  | 'visitor_new'
  | 'first_audio'
  | 'audio_error'
  | 'paywall_block'
  | 'free_end'
  | 'route_stop'
  | 'ally_visit'
  | 'second_audio';

/**
 * De dónde llegó la persona, en una categoría muy general (nunca la dirección completa ni ningún código).
 * Se calcula al cargar el módulo, antes de que la app quite ?c= de la dirección.
 */
export type TrafficSource = 'app_instalada' | 'qr' | 'buscador' | 'ia' | 'redes' | 'otro_sitio' | 'desde_guia' | 'regreso_pago' | 'directo';

/** Asistentes de IA que recomiendan la app (ChatGPT, Perplexity, Copilot, Gemini, Claude…): por su etiqueta utm_source o su dirección. */
const IA_RE = /(chatgpt|openai|perplexity|copilot|gemini|claude|meta\.ai|phind|you\.com|deepseek|mistral|grok)/;
export function esAsistenteIA(texto: string): boolean {
  return IA_RE.test(String(texto || '').toLowerCase());
}

export function classifySource(search: string, referrer: string, ownHost: string, standalone: boolean, pathname = ''): TrafficSource {
  if (standalone) return 'app_instalada';
  const params = new URLSearchParams(search);
  if (params.has('c') || params.has('qr') || slugDeRuta(pathname)) return 'qr';
  // Enlaces con etiqueta (utm_*): se clasifican por su medio o su origen, no como QR
  const utm = `${params.get('utm_medium') || ''} ${params.get('utm_source') || ''}`.toLowerCase();
  if (utm.trim()) {
    if (esAsistenteIA(utm)) return 'ia';
    if (/(social|instagram|facebook|tiktok|twitter|youtube|whatsapp|linkedin|reddit|pinterest)/.test(utm)) return 'redes';
    if (/(organic|cpc|search|google|bing)/.test(utm)) return 'buscador';
    if (/\bqr\b/.test(utm)) return 'qr';
    return 'otro_sitio';
  }
  // Las guías públicas enlazan a la app con ?desde=guia: no se depende del «referrer», que el navegador o una política pueden quitar
  if (params.get('desde') === 'guia') return 'desde_guia';
  if (!referrer) return 'directo';
  let host = '';
  try {
    host = new URL(referrer).hostname.toLowerCase().replace(/^www\./, '');
  } catch {
    return 'directo';
  }
  // Vienen de una página del propio sitio (por ejemplo una guía pública que enlaza a la app): no es «directo»
  if (host && host === ownHost.toLowerCase().replace(/^www\./, '')) return 'desde_guia';
  if (!host) return 'directo';
  // Regresa de pagar en Stripe: es la misma persona, no alguien que llegó desde «otra página»
  if (/(^|\.)stripe\.com$/.test(host)) return 'regreso_pago';
  if (esAsistenteIA(host)) return 'ia';
  if (/(^|\.)(google|bing|duckduckgo|yahoo|ecosia|baidu|yandex)\./.test(host) || host === 'search.brave.com') return 'buscador';
  if (/(^|\.)(facebook|instagram|tiktok|twitter|x|t|reddit|linkedin|pinterest|youtube|whatsapp|wa)\.(com|co|me|net)$/.test(host) || host === 't.co' || host === 'l.facebook.com') return 'redes';
  return 'otro_sitio';
}

let SOURCE: TrafficSource = 'directo';
try {
  if (typeof window !== 'undefined') {
    const standalone = !!(window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || (navigator as any).standalone === true;
    SOURCE = classifySource(window.location.search, document.referrer, window.location.hostname, standalone, window.location.pathname);
    // Nota en el teléfono para saber de dónde vino una compra (ver origen.js). Se anota aquí, antes de que la app cambie la dirección.
    anotarOrigen();
  }
} catch {
  /* sin acceso a la dirección: se queda en «directo» */
}

/**
 * Etiqueta de campaña o aliado (hotel, tour, QR impreso) que viene en ?utm_source= o ?aliado=. Solo letras, números, «_» y «-»
 * (máximo 20): es el nombre del enlace, no de una persona. Sin etiqueta devuelve ''.
 */
export function allyTag(search: string, pathname = ''): string {
  try {
    const params = new URLSearchParams(search);
    const utm = params.get('utm_source') || '';
    // Un asistente de IA (utm_source=chatgpt.com) no es un aliado: se cuenta como origen «ia», no en la lista de hoteles
    const raw = slugDeRuta(pathname) || slugOperador(pathname) || params.get('aliado') || (esAsistenteIA(utm) ? '' : utm);
    return raw.toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 20);
  } catch {
    return '';
  }
}

let ALLY = '';
try {
  if (typeof window !== 'undefined') ALLY = allyTag(window.location.search, window.location.pathname);
} catch {
  /* sin acceso a la dirección */
}

/** Etiqueta de aliado de esta visita (solo se manda con la apertura de la app). */
export function allySource(): string {
  return ALLY;
}

/** Cubo de segundos (para el tiempo hasta el primer audio): 10, 30, 60, 120, 300, 600, 600+. */
export function secondsBucket(sec: number): string {
  for (const c of [10, 30, 60, 120, 300, 600]) if (sec <= c) return String(c);
  return '600mas';
}

const OPENED_AT = typeof performance !== 'undefined' ? performance.now() : 0;
let firstAudioSent = false;
/** Primer audio de la visita: cuenta UNA vez cuánto tardó en llegar (por tramos) desde que se abrió la app. */
export function noteFirstAudio(): void {
  if (firstAudioSent) return;
  firstAudioSent = true;
  try { localStorage.setItem('xolo_primer_audio', '1'); } catch { /* sin almacenamiento */ }
  const sec = typeof performance !== 'undefined' ? Math.round((performance.now() - OPENED_AT) / 1000) : 0;
  track('first_audio', { k: secondsBucket(sec) });
}

const audiosDeLaVisita = new Set<string>();
let secondAudioSent = false;
/**
 * Cada vez que empieza el audio de una parada: cuenta UNA vez por visita cuando ya van dos paradas distintas
 * («escuchó 2 o más paradas», la señal de que le encontró valor). Solo un contador; no guarda cuáles paradas.
 */
export function noteAudioPiece(pieceId: string): void {
  if (secondAudioSent || !pieceId) return;
  audiosDeLaVisita.add(pieceId);
  if (audiosDeLaVisita.size < 2) return;
  secondAudioSent = true;
  track('second_audio');
}

/** Origen de esta visita (solo se manda con la apertura de la app). */
export function trafficSource(): TrafficSource {
  return SOURCE;
}

/**
 * Tipo de dispositivo y navegador, en categorías muy generales (nunca el texto completo del navegador ni un modelo):
 * sistema = ios | android | escritorio | otro; navegador = safari | chrome | firefox | edge | samsung | webview | otro.
 * «webview» es el navegador interno de otra app (Instagram, Facebook, WhatsApp…). Se calcula al cargar, solo en el teléfono.
 */
export type DeviceOS = 'ios' | 'android' | 'escritorio' | 'otro';
export type DeviceBrowser = 'safari' | 'chrome' | 'firefox' | 'edge' | 'samsung' | 'webview' | 'otro';

export const classifyDevice = (ua: string, platform = '', touchPoints = 0) => clasificarDispositivo(ua, platform, touchPoints) as { so: DeviceOS; nav: DeviceBrowser };

let DEVICE = 'otro-otro';
let INSTALLED = false;
let PHONE_LANG = '';
try {
  if (typeof navigator !== 'undefined') {
    const d = classifyDevice(navigator.userAgent, (navigator as any).platform || '', navigator.maxTouchPoints || 0);
    DEVICE = `${d.so}-${d.nav}`;
    INSTALLED = !!(window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || (navigator as any).standalone === true;
    const l = String(navigator.language || '').slice(0, 2).toLowerCase();
    PHONE_LANG = /^[a-z]{2}$/.test(l) ? l : '';
  }
} catch {
  /* sin acceso al navegador: se queda en «otro-otro» */
}

/** Dispositivo de esta visita, «sistema-navegador» (por ejemplo «ios-safari»). */
export function deviceTag(): string {
  return DEVICE;
}

/** Eventos que llevan el dispositivo (los que no se multiplican por obra, para no llenar los contadores del día). */
const DEVICE_EVENTS = new Set<AnalyticsEvent>([
  'app_open', 'app_error', 'audio_error', 'first_audio', 'second_audio', 'paywall_open', 'checkout_start', 'install',
  'sample_tap', 'guide_sample', 'sample_half',
]);

let currentSite = '';

/** Sitio que se está viendo. Se agrega solo a cada evento para saber qué sitios se usan; no identifica a nadie. */
export function setAnalyticsSite(siteId: string | null | undefined): void {
  currentSite = siteId ? siteId.toLowerCase() : '';
}

/** Sitio que se está viendo (para el formulario de contacto). */
export function getAnalyticsSite(): string {
  return currentSite;
}

export interface AnalyticsFields {
  /** Sitio (si no se pone, el que se está viendo). Para el pase combinado: «todos». */
  s?: string;
  /** Identificador de la obra */
  p?: string;
  /** Idioma */
  l?: string;
  /** Versión: corto | largo */
  m?: 'corto' | 'largo';
  /** Tipo: mp3 (voz buena) | voz (voz del teléfono) */
  k?: string;
}

export function track(e: AnalyticsEvent, fields: AnalyticsFields = {}): void {
  if (!PAYMENTS_API_URL) return;
  try {
    if (typeof navigator !== 'undefined' && navigator.webdriver) return; // pruebas automáticas
    void fetch(`${PAYMENTS_API_URL}/evento`, {
      method: 'POST',
      keepalive: true,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ e, ...(currentSite ? { s: currentSite } : {}), ...(DEVICE_EVENTS.has(e) ? { d: DEVICE } : {}), ...fields }),
    }).catch(() => undefined);
  } catch {
    /* sin red o sin fetch: no pasa nada */
  }
}

// ---------------------------------------------------------------------------
// Resumen anónimo de la visita. Vive solo en memoria (se pierde al cerrar la app, no se guarda en el teléfono) y se manda
// una vez, al cerrar o enviar la app al fondo. No lleva número de visitante: el servidor solo suma contadores.
// ---------------------------------------------------------------------------
const MAX_STEPS = 8;
interface Visit {
  path: string[];
  screens: number;
  audios: number;
  heard: number;
  sites: Set<string>;
  paywall: boolean;
  start: number;
}
const newVisit = (): Visit => ({ path: [], screens: 0, audios: 0, heard: 0, sites: new Set(), paywall: false, start: Date.now() });
let visit: Visit = newVisit();

/** Pantalla que se acaba de ver (se ignoran repeticiones seguidas). */
export function noteScreen(name: string): void {
  visit.screens += 1;
  if (currentSite) visit.sites.add(currentSite);
  if (visit.path[visit.path.length - 1] !== name && visit.path.length < MAX_STEPS) visit.path.push(name);
}

/** Última pantalla vista en esta visita (inicio, sala, ficha…), para saber dónde pasó un fallo. */
export function lastScreen(): string {
  return visit.path[visit.path.length - 1] || '';
}

/** Un audio que se dejó de oír: qué fracción (0 a 1) alcanzó a sonar. */
export function noteAudio(fraction: number): void {
  if (!Number.isFinite(fraction)) return;
  visit.audios += 1;
  visit.heard += Math.min(1, Math.max(0, fraction));
  // El audio suele terminar con la pantalla apagada: la visita ya estaba «en espera» y se manda ahora
  if (typeof document !== 'undefined' && document.visibilityState === 'hidden') flushVisit();
}

let audioProbe: () => boolean = () => false;
/** Para no cortar la visita a la mitad cuando la pantalla se apaga con un audio sonando. */
export function setAudioProbe(fn: () => boolean): void {
  audioProbe = fn;
}

export function notePaywall(): void {
  visit.paywall = true;
  if (visit.path[visit.path.length - 1] !== 'pase' && visit.path.length < MAX_STEPS) visit.path.push('pase');
}

/** Manda el resumen (si hubo algo que contar) y empieza uno nuevo. */
export function flushVisit(): void {
  const v = visit;
  visit = newVisit();
  if (!PAYMENTS_API_URL || !v.path.length) return;
  try {
    if (typeof navigator !== 'undefined' && navigator.webdriver) return;
    void fetch(`${PAYMENTS_API_URL}/recorrido`, {
      method: 'POST',
      keepalive: true,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        p: v.path,
        n: v.screens,
        a: v.audios,
        c: v.audios ? Math.round((v.heard / v.audios) * 100) : 0,
        d: Math.round((Date.now() - v.start) / 1000),
        s: [...v.sites],
        w: v.paywall,
        o: DEVICE,
        x: INSTALLED,
        i: PHONE_LANG,
      }),
    }).catch(() => undefined);
  } catch {
    /* sin red: no pasa nada */
  }
}

if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden' && !audioProbe()) flushVisit();
  });
  window.addEventListener('pagehide', flushVisit);
}
