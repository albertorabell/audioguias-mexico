// Operadores (globos, tours, transporte) que dan la guía a sus pasajeros: xolotli.com/con/<empresa> abre el sitio con su nombre y su logo.
// Los datos de cada empresa viven en public/operadores/<empresa>.json; la app solo pide el de la dirección que se abrió.
// Se recuerdan mientras la pestaña siga abierta: si la página se recarga a media visita, el logo no se pierde.
// Si la empresa ya regala pases, su enlace trae el código (xolotli.com/con/<empresa>?pase=CODIGO). El código es uno solo para todos sus
// pasajeros y el servidor cuenta los usos. NUNCA va en el archivo de la empresa, que es público: solo en el enlace que se le manda.
const KEY = 'xolo_operador';
const SLUG_RE = /^[a-z0-9][a-z0-9-]{1,19}$/;
const COLOR_RE = /^#[0-9a-f]{6}$/i;
const CODIGO_RE = /^[A-Z0-9]{4,24}$/;

/** "/con/we-fly" o "/con/We-Fly/" → "we-fly". Cualquier otra dirección → ''. */
export function slugOperador(pathname) {
  const m = /^\/con\/([^/]+)\/?$/i.exec(String(pathname || ''));
  const slug = m ? m[1].toLowerCase() : '';
  return SLUG_RE.test(slug) ? slug : '';
}

export const rutaOperador = (slug) => `/con/${slug}`;

/** Código de pases que trae el enlace de una empresa ("?pase=WEFLY-AB12-CD34" → "WEFLYAB12CD34"). '' si no trae o no sirve. */
export function codigoDeEmpresa(search) {
  const limpio = String(new URLSearchParams(search || '').get('pase') || '').toUpperCase().replace(/[\s\u2010-\u2015-]/g, '');
  return CODIGO_RE.test(limpio) ? limpio : '';
}

/** Revisa los datos de una empresa. Devuelve null si no sirven (así un archivo mal escrito no rompe la pantalla). */
export function leerOperador(slug, d) {
  if (!SLUG_RE.test(String(slug || '')) || !d || typeof d !== 'object') return null;
  const nombre = String(d.nombre || '').trim().slice(0, 60);
  const sitio = String(d.sitio || '').trim();
  if (!nombre || !/^[A-Za-z0-9_-]{1,60}$/.test(sitio)) return null;
  const conLogo = /^\/operadores\/logos\/[a-z0-9-]+\.(webp|png|svg)$/.test(String(d.logo || '')) && d.ancho > 0 && d.alto > 0;
  return {
    slug,
    nombre,
    sitio,
    muestra: d.muestra !== false,
    logo: conLogo ? d.logo : '',
    ancho: conLogo ? Number(d.ancho) : 0,
    alto: conLogo ? Number(d.alto) : 0,
    fondo: COLOR_RE.test(String(d.fondo || '')) ? d.fondo : '#ffffff',
    codigo: '',
  };
}

export async function cargarOperador(slug, codigo = '') {
  try {
    const r = await fetch(`/operadores/${slug}.json`);
    if (!r.ok) return null;
    const datos = leerOperador(slug, await r.json());
    const op = datos && { ...datos, codigo: CODIGO_RE.test(codigo) ? codigo : '' };
    if (op) sessionStorage.setItem(KEY, JSON.stringify(op));
    return op;
  } catch {
    return null;
  }
}

export function operadorGuardado() {
  try {
    const v = JSON.parse(sessionStorage.getItem(KEY) || 'null');
    const op = v ? leerOperador(v.slug, v) : null;
    return op && { ...op, codigo: CODIGO_RE.test(v.codigo || '') ? v.codigo : '' };
  } catch {
    return null;
  }
}
