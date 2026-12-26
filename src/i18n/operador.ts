import type { SupportedLanguage } from './languages';

/** Textos de la página con el logo de una empresa (xolotli.com/con/<empresa>). */
export interface OperadorTexts {
  cortesia: (n: string) => string;
  /** Solo mientras la empresa no la haya contratado: aclara que es una propuesta y no un servicio suyo. */
  muestra: (n: string) => string;
}

const TEXTS: Record<string, OperadorTexts> = {
  es: { cortesia: (n) => `Cortesía de ${n}`, muestra: (n) => `Muestra de Xolotli: así verían la guía sus pasajeros. ${n} todavía no la ofrece.` },
  en: { cortesia: (n) => `Courtesy of ${n}`, muestra: (n) => `Xolotli sample: this is how passengers would see the guide. ${n} does not offer it yet.` },
  fr: { cortesia: (n) => `Offert par ${n}`, muestra: (n) => `Exemple préparé par Xolotli : voici ce que verraient les passagers. ${n} ne propose pas encore ce guide.` },
  pl: { cortesia: (n) => `Prezent od firmy ${n}`, muestra: (n) => `Przykład od Xolotli: tak pasażerowie widzieliby przewodnik. Firma ${n} jeszcze go nie oferuje.` },
  de: { cortesia: (n) => `Ein Geschenk von ${n}`, muestra: (n) => `Muster von Xolotli: So würden die Fahrgäste den Guide sehen. ${n} bietet ihn noch nicht an.` },
  pt: { cortesia: (n) => `Cortesia de ${n}`, muestra: (n) => `Amostra do Xolotli: é assim que os passageiros veriam o guia. ${n} ainda não o oferece.` },
  it: { cortesia: (n) => `Offerta da ${n}`, muestra: (n) => `Esempio di Xolotli: così i passeggeri vedrebbero la guida. ${n} non la offre ancora.` },
};

export const operadorTexts = (lang: SupportedLanguage): OperadorTexts => TEXTS[lang] ?? TEXTS.en;
