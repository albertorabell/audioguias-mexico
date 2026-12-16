/**
 * Permite que el audio siga sonando al pasar de una parada al mapa.
 * Se prende justo antes de ir al mapa; la parada, al cerrarse, lo lee UNA vez y entonces no detiene el audio.
 */
let keep = false;
let timer: ReturnType<typeof setTimeout> | undefined;

export function keepAudioOnLeave(): void {
  keep = true;
  if (timer) clearTimeout(timer);
  // Por si el cambio de pantalla no llega a cerrar la parada, no se queda prendido
  timer = setTimeout(() => { keep = false; }, 1500);
}

/** true si hay que conservar el audio (y apaga la bandera). */
export function consumeKeepAudio(): boolean {
  const k = keep;
  keep = false;
  if (timer) clearTimeout(timer);
  return k;
}
