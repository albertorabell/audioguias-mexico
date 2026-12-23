// Código corto del pase. El servidor lo entrega con guion (SM93-89AR) y así va en el QR y en el enlace para el segundo teléfono.
// Sin dependencias, para probarlo con node --test.

/** Acepta el código con guion, con espacios o seguido, en mayúsculas o minúsculas. Devuelve «SM93-89AR» o null si no es un código. */
export function codigoDePase(texto) {
  const limpio = String(texto ?? '').toUpperCase().replace(/[\s\u2010-\u2015-]/g, '');
  return /^[A-Z0-9]{8}$/.test(limpio) ? `${limpio.slice(0, 4)}-${limpio.slice(4)}` : null;
}
