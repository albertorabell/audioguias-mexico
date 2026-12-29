import type { SupportedLanguage } from './languages';

/** Textos del botón «Escucha la primera parada» de la portada de cada guía. */
export interface PrimeraParadaTexts {
  escuchar: string;
  pausa: string;
  seguir: string;
  /** Debajo del botón: nombre de la parada y cuánto dura */
  detalle: (titulo: string, duracion: string) => string;
  /** Al terminar: abrir la parada con su texto y su versión larga */
  verCompleta: string;
}

const TEXTS: Record<string, PrimeraParadaTexts> = {
  es: { escuchar: 'Escucha la primera parada', pausa: 'Pausa', seguir: 'Seguir escuchando', detalle: (t, d) => `${t} · ${d}`, verCompleta: 'Ver la parada completa' },
  en: { escuchar: 'Listen to the first stop', pausa: 'Pause', seguir: 'Keep listening', detalle: (t, d) => `${t} · ${d}`, verCompleta: 'Open the full stop' },
  fr: { escuchar: 'Écoutez le premier arrêt', pausa: 'Pause', seguir: 'Reprendre l’écoute', detalle: (t, d) => `${t} · ${d}`, verCompleta: 'Voir l’arrêt complet' },
  pl: { escuchar: 'Posłuchaj pierwszego przystanku', pausa: 'Pauza', seguir: 'Słuchaj dalej', detalle: (t, d) => `${t} · ${d}`, verCompleta: 'Otwórz cały przystanek' },
  de: { escuchar: 'Hören Sie die erste Station', pausa: 'Pause', seguir: 'Weiterhören', detalle: (t, d) => `${t} · ${d}`, verCompleta: 'Ganze Station öffnen' },
  pt: { escuchar: 'Ouça a primeira parada', pausa: 'Pausar', seguir: 'Continuar ouvindo', detalle: (t, d) => `${t} · ${d}`, verCompleta: 'Ver a parada completa' },
  it: { escuchar: 'Ascolta la prima tappa', pausa: 'Pausa', seguir: 'Continua ad ascoltare', detalle: (t, d) => `${t} · ${d}`, verCompleta: 'Apri la tappa completa' },
  ja: { escuchar: '最初のスポットを聞く', pausa: '一時停止', seguir: '聞き続ける', detalle: (t, d) => `${t} · ${d}`, verCompleta: 'スポットの全体を見る' },
};

export const primeraParadaTexts = (lang: SupportedLanguage): PrimeraParadaTexts => TEXTS[lang] ?? TEXTS.en;

/** 75 → «1 min»; 40 → «40 s». */
export function duracionCorta(seg?: number): string {
  if (!seg || seg <= 0) return '';
  return seg < 60 ? `${Math.round(seg)} s` : `${Math.round(seg / 60)} min`;
}
