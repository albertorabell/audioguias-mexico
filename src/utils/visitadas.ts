/**
 * Paradas ya escuchadas, guardadas SOLO en el teléfono de la persona (no se mandan a ningún lado
 * y no entran a las estadísticas). Sirve para mostrar una palomita en la lista de paradas.
 */
const CLAVE = 'xolotli_visitadas';
const MAX = 800;

function leer(): string[] {
  try {
    const raw = localStorage.getItem(CLAVE);
    const v = raw ? JSON.parse(raw) : [];
    return Array.isArray(v) ? v.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

/** Lista de paradas ya escuchadas (vacía si el teléfono no deja guardar). */
export function paradasVisitadas(): Set<string> {
  return new Set(leer());
}

/** Marca una parada como escuchada (cuando empieza su audio). */
export function marcarVisitada(pieceId: string): void {
  if (!pieceId) return;
  const lista = leer();
  if (lista.includes(pieceId)) return;
  lista.push(pieceId);
  try {
    localStorage.setItem(CLAVE, JSON.stringify(lista.slice(-MAX)));
  } catch {
    /* sin almacenamiento: no pasa nada */
  }
}
