// Cuándo se ofrece «Paga lo que valió». Sin dependencias, para probarlo con node --test.

/** Paradas escuchadas en un sitio antes de ofrecerlo a media visita (la opinión con estrellas se pide a las 4). */
export const APORTE_TRAS = 8;

/**
 * @param {{ encendido: boolean, sitio: string, vistos: string[], aliado: boolean, finDeRuta: boolean, oidas: number }} x
 * `vistos`: sitios donde la persona ya dijo «ahora no» o ya pagó. `aliado`: llegó con el enlace de un hotel u operador
 * (a esa persona ya la invitó alguien; no se le pide dinero encima).
 */
export function tocaAporte({ encendido, sitio, vistos, aliado, finDeRuta, oidas }) {
  if (!encendido || !sitio || aliado || vistos.includes(sitio)) return false;
  return finDeRuta || oidas >= APORTE_TRAS;
}

/** Lee ?aporte=ok&session_id=… o ?aporte=cancelado. Devuelve { estado, sesion, resto } o null; `resto` es la dirección ya limpia. */
export function leerRegresoAporte(search) {
  const p = new URLSearchParams(String(search || ''));
  const v = p.get('aporte');
  if (v !== 'ok' && v !== 'cancelado') return null;
  const sesion = p.get('session_id') || '';
  p.delete('aporte');
  p.delete('session_id');
  const qs = p.toString();
  return { estado: v, sesion: /^cs_(test|live)_[A-Za-z0-9]{10,200}$/.test(sesion) ? sesion : '', resto: qs ? `?${qs}` : '' };
}
