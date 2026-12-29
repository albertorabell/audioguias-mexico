import type { SupportedLanguage } from './languages';

/** Textos de la barra de avance del audio (para lectores de pantalla). */
interface ReproductorText {
  seek: string;
  back: string;
  forward: string;
  mini: string;
  cerrar: string;
}

const TEXTS: Partial<Record<SupportedLanguage, ReproductorText>> = {
  es: { seek: 'Avance del audio', back: 'Retroceder 10 segundos', forward: 'Adelantar 10 segundos', mini: 'Audio en reproducción', cerrar: 'Cerrar el audio' },
  en: { seek: 'Audio position', back: 'Back 10 seconds', forward: 'Forward 10 seconds', mini: 'Audio playing', cerrar: 'Close audio' },
  fr: { seek: 'Position de l’audio', back: 'Reculer de 10 secondes', forward: 'Avancer de 10 secondes', mini: 'Audio en cours', cerrar: 'Fermer l’audio' },
  pl: { seek: 'Pozycja nagrania', back: 'Cofnij o 10 sekund', forward: 'Do przodu o 10 sekund', mini: 'Odtwarzane nagranie', cerrar: 'Zamknij nagranie' },
  de: { seek: 'Audioposition', back: '10 Sekunden zurück', forward: '10 Sekunden vor', mini: 'Laufendes Audio', cerrar: 'Audio schließen' },
  pt: { seek: 'Posição do áudio', back: 'Voltar 10 segundos', forward: 'Avançar 10 segundos', mini: 'Áudio em reprodução', cerrar: 'Fechar o áudio' },
  it: { seek: 'Posizione dell’audio', back: 'Indietro di 10 secondi', forward: 'Avanti di 10 secondi', mini: 'Audio in riproduzione', cerrar: 'Chiudi l’audio' },
  ja: { seek: '音声の再生位置', back: '10秒戻る', forward: '10秒進む', mini: '再生中の音声', cerrar: '音声を閉じる' },
};

export const reproductorText = (lang: SupportedLanguage): ReproductorText => TEXTS[lang] ?? (TEXTS.en as ReproductorText);
