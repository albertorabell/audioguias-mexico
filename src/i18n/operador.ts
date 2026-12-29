import type { SupportedLanguage } from './languages';

/** Textos de la página con el logo de una empresa (xolotli.com/con/<empresa>). */
export interface OperadorTexts {
  cortesia: (n: string) => string;
  /** Solo mientras la empresa no la haya contratado: aclara que es una propuesta y no un servicio suyo. */
  muestra: (n: string) => string;
  /** Su enlace trae pases de regalo. El pase se gasta al tocar el botón, no al abrir la página. */
  regalo: (n: string) => string;
  regaloTexto: (dias: number) => string;
  activar: string;
  activando: string;
  activado: (dias: number) => string;
  agotado: (n: string) => string;
  vencido: (n: string) => string;
}

const TEXTS: Record<string, OperadorTexts> = {
  es: {
    cortesia: (n) => `Cortesía de ${n}`, muestra: (n) => `Muestra de Xolotli: así verían la guía sus pasajeros. ${n} todavía no la ofrece.`,
    regalo: (n) => `${n} te regala la guía completa`, regaloTexto: (d) => `Actívala en tu teléfono. Dura ${d} días desde tu primer audio completo.`, activar: 'Activar mi guía', activando: 'Activando…',
    activado: (d) => `Listo. Tienes la guía completa por ${d} días desde tu primer audio.`,
    agotado: (n) => `Ya se usaron todos los pases de ${n}. Puedes escuchar las paradas gratis.`, vencido: (n) => `El regalo de ${n} ya venció. Puedes escuchar las paradas gratis.`,
  },
  en: {
    cortesia: (n) => `Courtesy of ${n}`, muestra: (n) => `Xolotli sample: this is how passengers would see the guide. ${n} does not offer it yet.`,
    regalo: (n) => `${n} is giving you the full guide`, regaloTexto: (d) => `Activate it on your phone. It lasts ${d} days from your first full audio.`, activar: 'Activate my guide', activando: 'Activating…',
    activado: (d) => `Done. The full guide is yours for ${d} days from your first audio.`,
    agotado: (n) => `All the passes from ${n} have been used. You can still listen to the free stops.`, vencido: (n) => `The gift from ${n} has expired. You can still listen to the free stops.`,
  },
  fr: {
    cortesia: (n) => `Offert par ${n}`, muestra: (n) => `Exemple préparé par Xolotli : voici ce que verraient les passagers. ${n} ne propose pas encore ce guide.`,
    regalo: (n) => `${n} vous offre le guide complet`, regaloTexto: (d) => `Activez-le sur votre téléphone. Il dure ${d} jours à partir de votre premier audio complet.`, activar: 'Activer mon guide', activando: 'Activation…',
    activado: (d) => `C’est fait. Le guide complet est à vous pendant ${d} jours à partir de votre premier audio.`,
    agotado: (n) => `Tous les pass de ${n} ont été utilisés. Vous pouvez écouter les arrêts gratuits.`, vencido: (n) => `Le cadeau de ${n} a expiré. Vous pouvez écouter les arrêts gratuits.`,
  },
  pl: {
    cortesia: (n) => `Prezent od firmy ${n}`, muestra: (n) => `Przykład od Xolotli: tak pasażerowie widzieliby przewodnik. Firma ${n} jeszcze go nie oferuje.`,
    regalo: (n) => `Firma ${n} daje ci cały przewodnik w prezencie`, regaloTexto: (d) => `Aktywuj go w telefonie. Działa ${d} dni od pierwszego pełnego nagrania.`, activar: 'Aktywuj przewodnik', activando: 'Aktywowanie…',
    activado: (d) => `Gotowe. Masz cały przewodnik przez ${d} dni od pierwszego nagrania.`,
    agotado: (n) => `Wszystkie dostępy od firmy ${n} zostały wykorzystane. Możesz słuchać bezpłatnych przystanków.`, vencido: (n) => `Prezent od firmy ${n} stracił ważność. Możesz słuchać bezpłatnych przystanków.`,
  },
  de: {
    cortesia: (n) => `Ein Geschenk von ${n}`, muestra: (n) => `Muster von Xolotli: So würden die Fahrgäste den Guide sehen. ${n} bietet ihn noch nicht an.`,
    regalo: (n) => `${n} schenkt dir den ganzen Guide`, regaloTexto: (d) => `Aktiviere ihn auf deinem Handy. Er gilt ${d} Tage ab deinem ersten vollständigen Audio.`, activar: 'Meinen Guide aktivieren', activando: 'Wird aktiviert…',
    activado: (d) => `Fertig. Der ganze Guide gehört dir ${d} Tage lang ab deinem ersten Audio.`,
    agotado: (n) => `Alle Pässe von ${n} sind aufgebraucht. Die kostenlosen Stationen kannst du weiter anhören.`, vencido: (n) => `Das Geschenk von ${n} ist abgelaufen. Die kostenlosen Stationen kannst du weiter anhören.`,
  },
  pt: {
    cortesia: (n) => `Cortesia de ${n}`, muestra: (n) => `Amostra do Xolotli: é assim que os passageiros veriam o guia. ${n} ainda não o oferece.`,
    regalo: (n) => `${n} dá a você o guia completo`, regaloTexto: (d) => `Ative no seu celular. Dura ${d} dias a partir do seu primeiro áudio completo.`, activar: 'Ativar meu guia', activando: 'Ativando…',
    activado: (d) => `Pronto. O guia completo é seu por ${d} dias a partir do primeiro áudio.`,
    agotado: (n) => `Todos os passes de ${n} já foram usados. Você ainda pode ouvir as paradas gratuitas.`, vencido: (n) => `O presente de ${n} já venceu. Você ainda pode ouvir as paradas gratuitas.`,
  },
  it: {
    cortesia: (n) => `Offerta da ${n}`, muestra: (n) => `Esempio di Xolotli: così i passeggeri vedrebbero la guida. ${n} non la offre ancora.`,
    regalo: (n) => `${n} ti regala la guida completa`, regaloTexto: (d) => `Attivala sul tuo telefono. Dura ${d} giorni dal tuo primo audio completo.`, activar: 'Attiva la mia guida', activando: 'Attivazione…',
    activado: (d) => `Fatto. La guida completa è tua per ${d} giorni dal primo audio.`,
    agotado: (n) => `Tutti i pass di ${n} sono stati usati. Puoi ascoltare le tappe gratuite.`, vencido: (n) => `Il regalo di ${n} è scaduto. Puoi ascoltare le tappe gratuite.`,
  },
  ja: {
    cortesia: (n) => `${n}からのご提供`, muestra: (n) => `Xolotliのサンプル：乗客の方にはこのように見えます。${n}ではまだ提供していません。`,
    regalo: (n) => `${n}から完全版ガイドのプレゼント`, regaloTexto: (d) => `お手持ちのスマートフォンで有効にしてください。最初の音声を最後まで聞いた時から${d}日間有効です。`, activar: 'ガイドを有効にする', activando: '有効にしています…',
    activado: (d) => `完了です。最初の音声から${d}日間、完全版ガイドをご利用いただけます。`,
    agotado: (n) => `${n}のパスはすべて使われました。無料のスポットは引き続きお聞きいただけます。`, vencido: (n) => `${n}からのプレゼントは期限切れです。無料のスポットは引き続きお聞きいただけます。`,
  },
};

export const operadorTexts = (lang: SupportedLanguage): OperadorTexts => TEXTS[lang] ?? TEXTS.en;
