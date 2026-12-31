// Qué hacer cuando un MP3 no suena. Sin dependencias, para probarlo con node --test.
// El navegador rechaza play() por dos motivos muy distintos: que el archivo falle, o que alguien (la persona, una llamada,
// el propio teléfono) lo haya detenido antes de empezar. Solo el primero es un fallo del audio.

/** ¿El rechazo de play() es solo una interrupción o falta de permiso, y no un archivo que falla? */
export const esInterrupcion = (error) => !!error && (error.name === 'AbortError' || error.name === 'NotAllowedError');

/**
 * Motivo del fallo para el conteo anónimo (máx. 20 letras): sin internet, archivo o red.
 * @param {{ enLinea: boolean, codigo?: number }} x `codigo`: MediaError.code (2 = red, 3 = no se pudo leer, 4 = no disponible)
 */
export function motivoDelFallo({ enLinea, codigo }) {
  if (!enLinea) return 'voz_sin_internet';
  return codigo ? `voz_error_${codigo}` : 'mp3_a_voz';
}
