// De dónde llegó la persona la primera vez y qué página abrió primero, para saber qué medios traen ventas.
// Es UNA nota en el propio teléfono, sin identificador, que caduca a los 30 días. Solo sale del teléfono si la persona inicia la compra
// de un pase (viaja con los datos de esa compra). Lo que dice aquí debe decirlo también el aviso de privacidad (src/i18n/privacidad.js).
// Lo usan la app (analytics.ts) y las páginas de guía: scripts/generar-paginas-seo.mjs escribe dist/origen.js a partir de este mismo
// archivo, por eso no puede importar nada.
const KEY = 'xolo_origen';
const MAX_AGE_MS = 30 * 24 * 3600 * 1000;
const ORIGEN_RE = /^[a-z0-9][a-z0-9._-]{1,39}$/;
const ENTRADA_RE = /^\/[A-Za-z0-9/_-]{0,119}$/;

// El orden importa: «gemini.google.com» y «mail.google.com» no son el buscador
const CONOCIDOS = [
  ['chatgpt', 'chatgpt|openai'], ['perplexity', 'perplexity'], ['copilot', 'copilot'], ['gemini', 'gemini'], ['claude', 'claude|anthropic'],
  ['deepseek', 'deepseek'], ['mistral', 'mistral'], ['grok', 'grok'],
  ['correo', 'mail|gmail|outlook|gm'],
  ['google', 'google|googlequicksearchbox'], ['bing', 'bing'], ['duckduckgo', 'duckduckgo'], ['yahoo', 'yahoo'], ['ecosia', 'ecosia'], ['brave', 'brave'],
  ['yandex', 'yandex'], ['baidu', 'baidu'],
  ['reddit', 'reddit|redd'], ['instagram', 'instagram'], ['facebook', 'facebook|messenger'], ['tiktok', 'tiktok'], ['youtube', 'youtube|youtu'],
  ['whatsapp', 'whatsapp'], ['pinterest', 'pinterest'], ['linkedin', 'linkedin|lnkd'], ['telegram', 'telegram'], ['tripadvisor', 'tripadvisor'],
  ['x', 'twitter'],
].map(([nombre, palabras]) => [nombre, new RegExp(`(^|[._-])(${palabras})([._-]|$)`)]);
const CORTOS = { 'x.com': 'x', 't.co': 'x', 't.me': 'telegram', 'wa.me': 'whatsapp', 'fb.me': 'facebook', 'meta.ai': 'meta-ai' };

/** «www.reddit.com» → «reddit»; «blogdeviajes.com» → «blogdeviajes.com»; algo que no parece dirección → ''. */
export function nombreDelOrigen(texto) {
  const t = String(texto || '').trim().toLowerCase().replace(/^www\./, '');
  if (CORTOS[t]) return CORTOS[t];
  for (const [nombre, re] of CONOCIDOS) if (re.test(t)) return nombre;
  return ORIGEN_RE.test(t) ? t : '';
}

/**
 * Origen de esta apertura. '' = no dice nada nuevo (venía de otra página de xolotli.com o regresa de pagar en Stripe).
 * «desconocido» = el navegador no dijo de dónde venía: escribió la dirección, la tenía guardada o tocó el enlace dentro de una app.
 */
export function calcularOrigen({ search = '', referrer = '', host = '', pathname = '', instalada = false }) {
  const params = new URLSearchParams(search);
  const enlace = /^\/(h|con)\/([a-z0-9_-]{2,20})\/?$/i.exec(pathname);
  if (enlace) return `${enlace[1].toLowerCase() === 'h' ? 'aliado' : 'globos'}-${enlace[2].toLowerCase()}`;
  const etiqueta = nombreDelOrigen(params.get('utm_source'));
  if (etiqueta) return etiqueta;
  const aliado = nombreDelOrigen(params.get('aliado'));
  if (aliado) return `aliado-${aliado}`.slice(0, 40);
  if (params.has('c') || params.has('qr')) return 'qr';
  let de = null;
  try {
    de = referrer ? new URL(referrer) : null;
  } catch {
    de = null;
  }
  const propio = String(host).toLowerCase().replace(/^www\./, '');
  const anfitrion = de ? de.hostname.toLowerCase().replace(/^www\./, '') : '';
  if (anfitrion && (anfitrion === propio || /(^|\.)stripe\.com$/.test(anfitrion))) return '';
  if (params.has('pago')) return '';
  if (anfitrion) {
    const nombre = nombreDelOrigen(anfitrion);
    // Una app de Android que no conocemos, un número de IP o un nombre de red interna no se guardan tal cual
    if (de.protocol !== 'http:' && de.protocol !== 'https:') return nombre && !nombre.includes('.') ? nombre : 'otra-app';
    return nombre && (nombre !== anfitrion || /\.(?!local$|lan$|internal$)[a-z]{2,}$/.test(nombre)) ? nombre : 'otro-sitio';
  }
  // Facebook e Instagram suelen esconder de dónde vienen, pero dejan esta marca en el enlace
  if (params.has('fbclid')) return 'facebook-instagram';
  if (params.has('gclid')) return 'google';
  return instalada ? 'app-instalada' : 'desconocido';
}

/** La nota guardada ({ origen, entrada }) o null si no hay, caducó o está dañada. */
export function origenGuardado() {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (!v) return null;
    if (!ORIGEN_RE.test(v.o || '') || !v.at || Date.now() - v.at > MAX_AGE_MS) {
      localStorage.removeItem(KEY);
      return null;
    }
    return { origen: v.o, entrada: ENTRADA_RE.test(v.e || '') ? v.e : '' };
  } catch {
    return null;
  }
}

const SIN_PISTA = ['desconocido', 'app-instalada'];

/**
 * Anota el origen la primera vez. Después ya no cambia, salvo que la primera vez no se supiera y ahora sí
 * (abrió la dirección a mano y al otro día llegó desde Google).
 */
export function anotarOrigen(datos) {
  try {
    if (typeof navigator !== 'undefined' && navigator.globalPrivacyControl) return; // la persona pidió en su navegador que no se guarde nada de esto
    const d = datos || {
      search: window.location.search,
      referrer: document.referrer,
      host: window.location.hostname,
      pathname: window.location.pathname,
      instalada: !!(window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true,
    };
    const previo = origenGuardado();
    const origen = calcularOrigen(d);
    if (previo && (!SIN_PISTA.includes(previo.origen) || !origen || SIN_PISTA.includes(origen))) return;
    let entrada = d.pathname;
    // Venía de una página propia que no alcanzó a anotarlo: la primera página fue esa
    if (!origen && d.referrer && new URL(d.referrer).hostname === d.host) entrada = new URL(d.referrer).pathname;
    localStorage.setItem(KEY, JSON.stringify({ o: origen || 'desconocido', e: ENTRADA_RE.test(entrada) ? entrada : '', at: Date.now() }));
  } catch {
    /* sin almacenamiento: la compra simplemente queda sin origen */
  }
}
