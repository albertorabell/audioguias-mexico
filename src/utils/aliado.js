// Aliados (hoteles, Airbnb, tours): la dirección xolotli.com/h/<slug> trae el descuento de ese aliado.
// Se guarda en el navegador 30 días para que la compra se le atribuya aunque la persona vuelva después.
const KEY = 'xolo_aliado';
const MAX_AGE_MS = 30 * 24 * 3600 * 1000;
const SLUG_RE = /^[a-z0-9_-]{2,20}$/;

/** "/h/presidente" o "/h/Presidente/" → "presidente". Cualquier otra ruta → ''. */
export function slugDeRuta(pathname) {
  const m = /^\/h\/([^/]+)\/?$/i.exec(String(pathname || ''));
  const slug = m ? m[1].toLowerCase() : '';
  return SLUG_RE.test(slug) ? slug : '';
}

/** Aviso dentro de la app de que llegó (o cambió) el aliado guardado: la portada lo escucha para mostrar su bienvenida. */
export const EVENTO_ALIADO = 'xolo-aliado';

/** Saludo, sitios recomendados y logo (todo opcional) tal como vienen del servidor. */
function extras(a) {
  const e = {};
  if (typeof a?.saludo === 'string' && a.saludo) e.saludo = a.saludo.slice(0, 200);
  if (typeof a?.saludo_en === 'string' && a.saludo_en) e.saludo_en = a.saludo_en.slice(0, 200);
  if (Array.isArray(a?.sitios)) e.sitios = a.sitios.filter((x) => typeof x === 'string').slice(0, 4);
  if (typeof a?.logo === 'string' && /^(https:\/\/|\/aliados\/)/.test(a.logo)) e.logo = a.logo;
  return e;
}

export function guardarAliado(a) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ slug: a.slug, nombre: a.nombre, percentOff: a.percentOff, ...extras(a), at: Date.now() }));
  } catch {
    /* sin almacenamiento: no pasa nada */
  }
  try {
    window.dispatchEvent(new Event(EVENTO_ALIADO));
  } catch {
    /* fuera del navegador */
  }
}

export function aliadoGuardado() {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (!v || !SLUG_RE.test(v.slug || '') || !v.at || Date.now() - v.at > MAX_AGE_MS) {
      if (v) localStorage.removeItem(KEY);
      return null;
    }
    return { slug: v.slug, nombre: String(v.nombre || v.slug), percentOff: Number(v.percentOff) || 0, ...extras(v) };
  } catch {
    return null;
  }
}

export function olvidarAliado() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* nada */
  }
}

const CERRADA = 'xolo_aliado_cerrado';

/** La persona cerró la bienvenida de este aliado: no se vuelve a mostrar (el descuento sigue guardado). */
export function bienvenidaCerrada(slug) {
  try {
    return localStorage.getItem(CERRADA) === slug;
  } catch {
    return false;
  }
}

export function cerrarBienvenida(slug) {
  try {
    localStorage.setItem(CERRADA, slug);
  } catch {
    /* sin almacenamiento: se cierra solo por esta vez */
  }
}

/** Ids de sitio de la app (en mayúsculas) en el orden que puso el aliado, sin los que no existen. */
export function sitiosDelAliado(aliado, idsDisponibles) {
  const hay = new Set((idsDisponibles || []).map((x) => String(x).toUpperCase()));
  return (aliado?.sitios || []).map((x) => String(x).toUpperCase()).filter((x, i, arr) => hay.has(x) && arr.indexOf(x) === i);
}
