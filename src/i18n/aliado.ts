import type { SupportedLanguage } from './languages';

/**
 * Textos de la bienvenida de un aliado (hotel, Airbnb, tour) que se ve en la portada al entrar por xolotli.com/h/<slug>.
 * El nombre del aliado y su saludo propio vienen de la hoja ALIADOS; esto es lo que se usa cuando no hay saludo.
 */
export interface AliadoTexts {
  /** Encabezado pequeño, con el nombre del aliado */
  recomendado: (nombre: string) => string;
  /** Saludo cuando la hoja no trae uno propio */
  saludo: (nombre: string) => string;
  /** Descuento del aliado cuando ya se cobra */
  descuento: (pct: number) => string;
  /** Mientras todo es gratis no se promete descuento */
  gratis: string;
  /** Título de la lista de sitios que recomienda */
  empezar: string;
  cerrar: string;
}

const TEXTS: Record<SupportedLanguage, AliadoTexts> = {
  es: {
    recomendado: (n) => `Recomendado por ${n}`,
    saludo: (n) => `${n} te da la bienvenida. Escucha la historia de cada lugar mientras lo recorres.`,
    descuento: (p) => `Tu descuento de huésped: ${p} %. Se aplica solo al pagar.`,
    gratis: 'Por ahora todas las guías están abiertas sin costo.',
    empezar: 'Para empezar',
    cerrar: 'Cerrar',
  },
  en: {
    recomendado: (n) => `Recommended by ${n}`,
    saludo: (n) => `${n} welcomes you. Hear the story of each place as you walk through it.`,
    descuento: (p) => `Your guest discount: ${p}%. Applied automatically at checkout.`,
    gratis: 'For now, every guide is open at no cost.',
    empezar: 'Good places to start',
    cerrar: 'Close',
  },
  fr: {
    recomendado: (n) => `Recommandé par ${n}`,
    saludo: (n) => `${n} vous souhaite la bienvenue. Écoutez l’histoire de chaque lieu pendant que vous le parcourez.`,
    descuento: (p) => `Votre réduction client : ${p} %. Appliquée automatiquement au paiement.`,
    gratis: 'Pour l’instant, tous les guides sont accessibles gratuitement.',
    empezar: 'Par où commencer',
    cerrar: 'Fermer',
  },
  pl: {
    recomendado: (n) => `Polecane przez: ${n}`,
    saludo: (n) => `${n} wita Cię serdecznie. Posłuchaj historii każdego miejsca, gdy je zwiedzasz.`,
    descuento: (p) => `Twoja zniżka dla gości: ${p}%. Naliczana automatycznie przy płatności.`,
    gratis: 'Na razie wszystkie przewodniki są dostępne bezpłatnie.',
    empezar: 'Od czego zacząć',
    cerrar: 'Zamknij',
  },
  de: {
    recomendado: (n) => `Empfohlen von ${n}`,
    saludo: (n) => `${n} heißt Sie willkommen. Hören Sie die Geschichte jedes Ortes, während Sie ihn erkunden.`,
    descuento: (p) => `Ihr Gästerabatt: ${p} %. Wird beim Bezahlen automatisch abgezogen.`,
    gratis: 'Derzeit sind alle Guides kostenlos zugänglich.',
    empezar: 'Gute Orte für den Anfang',
    cerrar: 'Schließen',
  },
  pt: {
    recomendado: (n) => `Recomendado por ${n}`,
    saludo: (n) => `${n} dá as boas-vindas a você. Ouça a história de cada lugar enquanto o percorre.`,
    descuento: (p) => `Seu desconto de hóspede: ${p}%. Aplicado automaticamente no pagamento.`,
    gratis: 'Por enquanto, todos os guias estão abertos sem custo.',
    empezar: 'Bons lugares para começar',
    cerrar: 'Fechar',
  },
  it: {
    recomendado: (n) => `Consigliato da ${n}`,
    saludo: (n) => `${n} ti dà il benvenuto. Ascolta la storia di ogni luogo mentre lo percorri.`,
    descuento: (p) => `Il tuo sconto ospite: ${p}%. Applicato automaticamente al pagamento.`,
    gratis: 'Per ora tutte le guide sono aperte gratuitamente.',
    empezar: 'Da dove iniziare',
    cerrar: 'Chiudi',
  },
} as Record<SupportedLanguage, AliadoTexts>;

export const aliadoTexts = (lang: SupportedLanguage): AliadoTexts => TEXTS[lang] ?? TEXTS.en;
