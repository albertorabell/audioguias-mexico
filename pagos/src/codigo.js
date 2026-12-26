// Código corto del pase: 8 caracteres al azar (XXXX-XXXX), siempre con letras y números.

const LETRAS_Y_NUMEROS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // sin 0, O, 1, I, L para que no se confundan al dictarlo
const LARGO = 8;
// Un byte vale de 0 a 255; se descartan los últimos para que todos los caracteres tengan la misma probabilidad
const TOPE = 256 - (256 % LETRAS_Y_NUMEROS.length);

/** Código nuevo, con el azar seguro del servidor (nadie puede adivinar el siguiente a partir de otro). */
export function makeCode(azar = (n) => crypto.getRandomValues(new Uint8Array(n))) {
  for (;;) {
    let c = '';
    while (c.length < LARGO) for (const b of azar(LARGO)) if (b < TOPE && c.length < LARGO) c += LETRAS_Y_NUMEROS[b % LETRAS_Y_NUMEROS.length];
    if (/[A-Z]/.test(c) && /[2-9]/.test(c)) return `${c.slice(0, 4)}-${c.slice(4)}`;
  }
}
