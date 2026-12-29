import { idiomaDelTelefono } from '../utils/idiomaTelefono';

export type SupportedLanguage = 'es' | 'en' | 'fr' | 'pl' | 'de' | 'pt' | 'it' | 'ru' | 'ja';

export interface LanguageOption {
  code: SupportedLanguage;
  label: string;
  flag: string;
  /** true = se puede elegir en el selector */
  isActive: boolean;
  comingSoon?: boolean;
}

export const LANG_STORAGE_KEY = 'audioguias_lang';

/**
 * La primera visita usa el idioma del teléfono (los siete idiomas ya tienen textos y audios completos).
 * Con false, todo visitante nuevo vería español.
 */
export const AUTO_DETECT_LANGUAGE = true;

/** Todos los idiomas que la app conoce. Que el público los vea depende de PUBLISHED_LANGUAGES (más abajo). */
const ALL_LANGUAGES: LanguageOption[] = [
  { code: 'es', label: 'Español', flag: '🇲🇽', isActive: true },
  { code: 'en', label: 'English', flag: '🇺🇸', isActive: true },
  { code: 'fr', label: 'Français', flag: '🇫🇷', isActive: true },
  { code: 'pl', label: 'Polski', flag: '🇵🇱', isActive: true },
  { code: 'de', label: 'Deutsch', flag: '🇩🇪', isActive: true },
  { code: 'pt', label: 'Português', flag: '🇧🇷', isActive: true },
  { code: 'it', label: 'Italiano', flag: '🇮🇹', isActive: true },
  { code: 'ru', label: 'Русский', flag: '🇷🇺', isActive: false, comingSoon: true },
  { code: 'ja', label: '日本語', flag: '🇯🇵', isActive: true },
];

/**
 * Idiomas que ve el público. Un idioma se agrega a esta lista SOLO cuando está completo:
 * interfaz, textos de las piezas, audios y revisión de una persona nativa. Así no se publica nada a medias.
 * Hoy: español, inglés, francés, polaco, alemán, portugués, italiano y japonés (japonés con aviso «en revisión» y voz del teléfono, sin MP3).
 * Con un solo idioma el selector ni siquiera aparece.
 */
const DEFAULT_PUBLISHED_LANGUAGES: SupportedLanguage[] = ['es', 'en', 'fr', 'pl', 'de', 'pt', 'it', 'ja'];

/**
 * Las pruebas de navegador compilan con VITE_PUBLISHED_LANGUAGES=es,en para ensayar el selector y el inglés.
 * El español siempre está. Los códigos que no existen se ignoran.
 */
function readPublishedLanguages(): SupportedLanguage[] {
  const raw = String(import.meta.env.VITE_PUBLISHED_LANGUAGES || '');
  const wanted = raw.split(',').map((x) => x.trim().toLowerCase()).filter(Boolean);
  if (!wanted.length) return DEFAULT_PUBLISHED_LANGUAGES; // sin variable: la lista por defecto
  const valid = ALL_LANGUAGES.map((l) => l.code).filter((c) => c !== 'es' && wanted.includes(c));
  return ['es', ...valid]; // con variable: solo esos (VITE_PUBLISHED_LANGUAGES=es deja solo español)
}

export const PUBLISHED_LANGUAGES: SupportedLanguage[] = readPublishedLanguages();

/** Lo que muestra el selector: solo los idiomas publicados, todos elegibles. */
export const availableLanguages: LanguageOption[] = ALL_LANGUAGES.filter((l) =>
  PUBLISHED_LANGUAGES.includes(l.code)
).map((l) => ({ ...l, isActive: true, comingSoon: false }));

export function isActiveLanguage(code: unknown): code is SupportedLanguage {
  return availableLanguages.some((l) => l.code === code && l.isActive);
}

/** Código BCP 47 para la voz sintética y el atributo lang de la página. */
export const SPEECH_LOCALE: Record<SupportedLanguage, string> = {
  es: 'es-MX',
  en: 'en-US',
  fr: 'fr-FR',
  pl: 'pl-PL',
  de: 'de-DE',
  pt: 'pt-BR',
  it: 'it-IT',
  ru: 'ru-RU',
  ja: 'ja-JP',
};

/**
 * Idioma con el que abre la app, en este orden:
 *  1. el que pide el enlace (?idioma=en: las guías, las portadas por idioma y los QR);
 *  2. el que la persona eligió antes en este teléfono;
 *  3. el del teléfono; si no es uno de los publicados (japonés, neerlandés…), inglés.
 * Los buscadores siempre ven español en «/», que es la portada en español (cada idioma tiene la suya: /en/, /fr/…).
 */
export function detectInitialLanguage(): SupportedLanguage {
  try {
    const pedido = typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('idioma') : null;
    if (isActiveLanguage(pedido)) return pedido;
  } catch {
    /* sin acceso a la dirección */
  }
  try {
    const saved = typeof localStorage !== 'undefined' ? localStorage.getItem(LANG_STORAGE_KEY) : null;
    if (isActiveLanguage(saved)) return saved;
  } catch {
    /* sin almacenamiento */
  }
  if (!AUTO_DETECT_LANGUAGE || typeof navigator === 'undefined') return 'es';
  return idiomaDelTelefono(
    navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language],
    navigator.userAgent,
    availableLanguages.map((l) => l.code)
  ) as SupportedLanguage;
}
