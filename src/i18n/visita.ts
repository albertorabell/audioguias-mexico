import type { SupportedLanguage } from './languages';

/**
 * Textos de «Prepara tu visita» (ficha práctica de cada sitio: abierto hoy, horarios, entradas, Llévame, Plan B).
 * Lo que cambia con la ficha (nombres de lugares, notas) viene del Sheet con sufijos _en, _fr… (ver visita.js y ficha-lib.mjs).
 * Los nombres de los días y los meses salen de Intl, así no se traducen a mano.
 */
type Quien = 'nacional' | 'residente' | 'todos';
type Tri = 'si' | 'no' | 'parcial';

export interface VisitaText {
  openUntil: (h: string) => string;
  closingSoon: (h: string) => string;
  opensLater: (h: string) => string;
  closedNow: string;
  closedToday: string;
  opensNext: (day: string, h: string) => string;
  lastEntry: (h: string) => string;
  hours: string;
  closedDay: string;
  prices: string;
  kinds: Record<'nacional' | 'extranjero' | 'residente' | 'estudiante' | 'nino' | 'gratis', string>;
  free: string;
  freeSunday: Record<Quien, string>;
  timeLabel: string;
  bestLabel: string;
  best: Record<'manana' | 'tarde' | 'cualquiera', string>;
  cardLabel: string;
  card: Record<Tri, string>;
  cloakLabel: string;
  cloak: Record<Tri, string>;
  takeMe: string;
  copy: string;
  copied: string;
  didiHint: string;
  whatsapp: string;
  shareText: (name: string) => string;
  planB: string;
  planBSub: string;
  planBAudio: string;
  planBPlace: string;
  /** Enlace a la guía práctica del destino (sale de src/config/guias-portada.json). */
  guideTitle: string;
  guideSub: string;
  verified: (month: string) => string;
  stale: string;
  confirm: string;
  buy: string;
}

const es: VisitaText = {
  openUntil: (h) => `Abierto hoy · hasta las ${h}`,
  closingSoon: (h) => `Cierra pronto · a las ${h}`,
  opensLater: (h) => `Hoy abre a las ${h}`,
  closedNow: 'Ya cerró hoy',
  closedToday: 'Cerrado hoy',
  opensNext: (d, h) => `Abre el ${d} a las ${h}`,
  lastEntry: (h) => `Última entrada: ${h}`,
  hours: 'Horarios',
  closedDay: 'Cerrado',
  prices: 'Entradas',
  kinds: { nacional: 'Mexicanos', extranjero: 'Extranjeros', residente: 'Residentes en México', estudiante: 'Estudiantes', nino: 'Niñas y niños', gratis: 'Entrada libre' },
  free: 'Gratis',
  freeSunday: { nacional: 'Domingos gratis para mexicanos', residente: 'Domingos gratis para mexicanos y residentes', todos: 'Domingos gratis para todos' },
  timeLabel: 'Tiempo recomendado',
  bestLabel: 'Mejor hora',
  best: { manana: 'En la mañana', tarde: 'En la tarde', cualquiera: 'Cualquier hora' },
  cardLabel: 'Pago con tarjeta',
  card: { si: 'Sí', no: 'Solo efectivo', parcial: 'En algunas taquillas' },
  cloakLabel: 'Paquetería (guardar mochila)',
  cloak: { si: 'Sí', no: 'No', parcial: 'Con límites' },
  takeMe: 'Llévame',
  copy: 'Copiar dirección',
  copied: 'Dirección copiada',
  didiHint: 'Para DiDi, copia la dirección y pégala en la app.',
  whatsapp: 'Enviar por WhatsApp',
  shareText: (n) => `${n}: audioguía en tu idioma, con Xolotli.`,
  planB: 'Plan B',
  planBSub: 'Si está cerrado o te sobra tiempo',
  planBAudio: 'Con audioguía de Xolotli',
  planBPlace: 'Sin audioguía, pero vale la pena',
  guideTitle: 'Antes de salir',
  guideSub: 'Moverte, dinero, seguridad y emergencias',
  verified: (m) => `Datos verificados en ${m}`,
  stale: 'Este dato tiene más de 3 meses; confírmalo antes de ir.',
  confirm: 'Confirma siempre en el sitio oficial antes de ir.',
  buy: 'Comprar boleto oficial',
};

const en: VisitaText = {
  openUntil: (h) => `Open today · until ${h}`,
  closingSoon: (h) => `Closing soon · at ${h}`,
  opensLater: (h) => `Opens today at ${h}`,
  closedNow: 'Closed for today',
  closedToday: 'Closed today',
  opensNext: (d, h) => `Opens ${d} at ${h}`,
  lastEntry: (h) => `Last entry: ${h}`,
  hours: 'Opening hours',
  closedDay: 'Closed',
  prices: 'Tickets',
  kinds: { nacional: 'Mexican citizens', extranjero: 'Foreign visitors', residente: 'Residents of Mexico', estudiante: 'Students', nino: 'Children', gratis: 'Free entry' },
  free: 'Free',
  freeSunday: { nacional: 'Free on Sundays for Mexican citizens', residente: 'Free on Sundays for Mexican citizens and residents', todos: 'Free on Sundays for everyone' },
  timeLabel: 'Suggested time',
  bestLabel: 'Best time',
  best: { manana: 'In the morning', tarde: 'In the afternoon', cualquiera: 'Any time' },
  cardLabel: 'Card payment',
  card: { si: 'Yes', no: 'Cash only', parcial: 'At some ticket offices' },
  cloakLabel: 'Cloakroom (bag storage)',
  cloak: { si: 'Yes', no: 'No', parcial: 'With limits' },
  takeMe: 'Take me there',
  copy: 'Copy address',
  copied: 'Address copied',
  didiHint: 'For DiDi, copy the address and paste it in the app.',
  whatsapp: 'Send on WhatsApp',
  shareText: (n) => `${n}: an audio guide in your language, with Xolotli.`,
  planB: 'Plan B',
  planBSub: 'If it is closed, or you have time to spare',
  planBAudio: 'With a Xolotli audio guide',
  planBPlace: 'No audio guide, but worth it',
  guideTitle: 'Before you go',
  guideSub: 'Getting around, money, safety and emergencies',
  verified: (m) => `Details checked in ${m}`,
  stale: 'This information is more than 3 months old; please double-check it.',
  confirm: 'Always confirm on the official site before you go.',
  buy: 'Buy the official ticket',
};

const fr: VisitaText = {
  openUntil: (h) => `Ouvert aujourd’hui · jusqu’à ${h}`,
  closingSoon: (h) => `Ferme bientôt · à ${h}`,
  opensLater: (h) => `Ouvre aujourd’hui à ${h}`,
  closedNow: 'Fermé pour aujourd’hui',
  closedToday: 'Fermé aujourd’hui',
  opensNext: (d, h) => `Ouvre ${d} à ${h}`,
  lastEntry: (h) => `Dernière entrée : ${h}`,
  hours: 'Horaires',
  closedDay: 'Fermé',
  prices: 'Billets',
  kinds: { nacional: 'Mexicains', extranjero: 'Étrangers', residente: 'Résidents du Mexique', estudiante: 'Étudiants', nino: 'Enfants', gratis: 'Entrée libre' },
  free: 'Gratuit',
  freeSunday: { nacional: 'Gratuit le dimanche pour les Mexicains', residente: 'Gratuit le dimanche pour les Mexicains et les résidents', todos: 'Gratuit le dimanche pour tous' },
  timeLabel: 'Durée conseillée',
  bestLabel: 'Meilleur moment',
  best: { manana: 'Le matin', tarde: 'L’après-midi', cualquiera: 'À tout moment' },
  cardLabel: 'Paiement par carte',
  card: { si: 'Oui', no: 'Espèces uniquement', parcial: 'À certains guichets' },
  cloakLabel: 'Consigne (sacs)',
  cloak: { si: 'Oui', no: 'Non', parcial: 'Avec limites' },
  takeMe: 'M’y emmener',
  copy: 'Copier l’adresse',
  copied: 'Adresse copiée',
  didiHint: 'Pour DiDi, copiez l’adresse et collez-la dans l’application.',
  whatsapp: 'Envoyer par WhatsApp',
  shareText: (n) => `${n} : audioguide dans votre langue, avec Xolotli.`,
  planB: 'Plan B',
  planBSub: 'S’il est fermé ou s’il vous reste du temps',
  planBAudio: 'Avec un audioguide Xolotli',
  planBPlace: 'Sans audioguide, mais ça vaut le coup',
  guideTitle: 'Avant de partir',
  guideSub: 'Se déplacer, argent, sécurité et urgences',
  verified: (m) => `Informations vérifiées en ${m}`,
  stale: 'Cette information date de plus de 3 mois ; vérifiez-la.',
  confirm: 'Vérifiez toujours sur le site officiel avant d’y aller.',
  buy: 'Acheter le billet officiel',
};

const pl: VisitaText = {
  openUntil: (h) => `Dziś otwarte · do ${h}`,
  closingSoon: (h) => `Wkrótce zamknięcie · o ${h}`,
  opensLater: (h) => `Dziś otwarcie o ${h}`,
  closedNow: 'Na dziś zamknięte',
  closedToday: 'Dziś zamknięte',
  opensNext: (d, h) => `Otwarcie: ${d}, ${h}`,
  lastEntry: (h) => `Ostatnie wejście: ${h}`,
  hours: 'Godziny otwarcia',
  closedDay: 'Zamknięte',
  prices: 'Bilety',
  kinds: { nacional: 'Meksykanie', extranjero: 'Cudzoziemcy', residente: 'Rezydenci Meksyku', estudiante: 'Studenci', nino: 'Dzieci', gratis: 'Wstęp wolny' },
  free: 'Bezpłatnie',
  freeSunday: { nacional: 'W niedziele bezpłatnie dla Meksykanów', residente: 'W niedziele bezpłatnie dla Meksykanów i rezydentów', todos: 'W niedziele bezpłatnie dla wszystkich' },
  timeLabel: 'Zalecany czas',
  bestLabel: 'Najlepsza pora',
  best: { manana: 'Rano', tarde: 'Po południu', cualquiera: 'O dowolnej porze' },
  cardLabel: 'Płatność kartą',
  card: { si: 'Tak', no: 'Tylko gotówka', parcial: 'W niektórych kasach' },
  cloakLabel: 'Przechowalnia bagażu',
  cloak: { si: 'Tak', no: 'Nie', parcial: 'Z ograniczeniami' },
  takeMe: 'Zabierz mnie',
  copy: 'Kopiuj adres',
  copied: 'Adres skopiowany',
  didiHint: 'W DiDi skopiuj adres i wklej go w aplikacji.',
  whatsapp: 'Wyślij przez WhatsApp',
  shareText: (n) => `${n}: audioprzewodnik w Twoim języku, z Xolotli.`,
  planB: 'Plan B',
  planBSub: 'Gdy zamknięte lub zostaje czas',
  planBAudio: 'Z audioprzewodnikiem Xolotli',
  planBPlace: 'Bez audioprzewodnika, ale warto',
  guideTitle: 'Zanim wyjdziesz',
  guideSub: 'Transport, pieniądze, bezpieczeństwo i nagłe wypadki',
  verified: (m) => `Dane sprawdzone: ${m}`,
  stale: 'Te dane mają ponad 3 miesiące; sprawdź je przed wizytą.',
  confirm: 'Przed wizytą zawsze sprawdź oficjalną stronę.',
  buy: 'Kup oficjalny bilet',
};

const de: VisitaText = {
  openUntil: (h) => `Heute geöffnet · bis ${h}`,
  closingSoon: (h) => `Schließt bald · um ${h}`,
  opensLater: (h) => `Öffnet heute um ${h}`,
  closedNow: 'Heute schon geschlossen',
  closedToday: 'Heute geschlossen',
  opensNext: (d, h) => `Öffnet am ${d} um ${h}`,
  lastEntry: (h) => `Letzter Einlass: ${h}`,
  hours: 'Öffnungszeiten',
  closedDay: 'Geschlossen',
  prices: 'Eintritt',
  kinds: { nacional: 'Mexikaner', extranjero: 'Ausländer', residente: 'Einwohner Mexikos', estudiante: 'Studierende', nino: 'Kinder', gratis: 'Freier Eintritt' },
  free: 'Kostenlos',
  freeSunday: { nacional: 'Sonntags frei für Mexikaner', residente: 'Sonntags frei für Mexikaner und Einwohner', todos: 'Sonntags frei für alle' },
  timeLabel: 'Empfohlene Dauer',
  bestLabel: 'Beste Zeit',
  best: { manana: 'Am Vormittag', tarde: 'Am Nachmittag', cualquiera: 'Jederzeit' },
  cardLabel: 'Kartenzahlung',
  card: { si: 'Ja', no: 'Nur Bargeld', parcial: 'An einigen Kassen' },
  cloakLabel: 'Gepäckaufbewahrung',
  cloak: { si: 'Ja', no: 'Nein', parcial: 'Mit Einschränkungen' },
  takeMe: 'Bring mich hin',
  copy: 'Adresse kopieren',
  copied: 'Adresse kopiert',
  didiHint: 'Für DiDi: Adresse kopieren und in der App einfügen.',
  whatsapp: 'Per WhatsApp senden',
  shareText: (n) => `${n}: Audioguide in deiner Sprache, mit Xolotli.`,
  planB: 'Plan B',
  planBSub: 'Falls geschlossen oder Zeit übrig ist',
  planBAudio: 'Mit Xolotli-Audioguide',
  planBPlace: 'Ohne Audioguide, aber lohnend',
  guideTitle: 'Bevor du losgehst',
  guideSub: 'Unterwegs sein, Geld, Sicherheit und Notfälle',
  verified: (m) => `Angaben geprüft im ${m}`,
  stale: 'Diese Angaben sind über 3 Monate alt; bitte vorher prüfen.',
  confirm: 'Prüfe vor dem Besuch immer die offizielle Website.',
  buy: 'Offizielles Ticket kaufen',
};

const pt: VisitaText = {
  openUntil: (h) => `Aberto hoje · até às ${h}`,
  closingSoon: (h) => `Fecha em breve · às ${h}`,
  opensLater: (h) => `Hoje abre às ${h}`,
  closedNow: 'Já fechou hoje',
  closedToday: 'Fechado hoje',
  opensNext: (d, h) => `Abre ${d}, às ${h}`,
  lastEntry: (h) => `Última entrada: ${h}`,
  hours: 'Horários',
  closedDay: 'Fechado',
  prices: 'Ingressos',
  kinds: { nacional: 'Mexicanos', extranjero: 'Estrangeiros', residente: 'Residentes no México', estudiante: 'Estudantes', nino: 'Crianças', gratis: 'Entrada livre' },
  free: 'Grátis',
  freeSunday: { nacional: 'Domingo grátis para mexicanos', residente: 'Domingo grátis para mexicanos e residentes', todos: 'Domingo grátis para todos' },
  timeLabel: 'Tempo recomendado',
  bestLabel: 'Melhor horário',
  best: { manana: 'De manhã', tarde: 'À tarde', cualquiera: 'Qualquer hora' },
  cardLabel: 'Pagamento com cartão',
  card: { si: 'Sim', no: 'Só dinheiro', parcial: 'Em algumas bilheterias' },
  cloakLabel: 'Guarda-volumes',
  cloak: { si: 'Sim', no: 'Não', parcial: 'Com limites' },
  takeMe: 'Leve-me até lá',
  copy: 'Copiar endereço',
  copied: 'Endereço copiado',
  didiHint: 'Para o DiDi, copie o endereço e cole no app.',
  whatsapp: 'Enviar pelo WhatsApp',
  shareText: (n) => `${n}: audioguia no seu idioma, com a Xolotli.`,
  planB: 'Plano B',
  planBSub: 'Se estiver fechado ou sobrar tempo',
  planBAudio: 'Com audioguia da Xolotli',
  planBPlace: 'Sem audioguia, mas vale a pena',
  guideTitle: 'Antes de sair',
  guideSub: 'Como se locomover, dinheiro, segurança e emergências',
  verified: (m) => `Dados verificados em ${m}`,
  stale: 'Estes dados têm mais de 3 meses; confirme antes de ir.',
  confirm: 'Confirme sempre no site oficial antes de ir.',
  buy: 'Comprar ingresso oficial',
};

const it: VisitaText = {
  openUntil: (h) => `Aperto oggi · fino alle ${h}`,
  closingSoon: (h) => `Chiude presto · alle ${h}`,
  opensLater: (h) => `Oggi apre alle ${h}`,
  closedNow: 'Oggi è già chiuso',
  closedToday: 'Chiuso oggi',
  opensNext: (d, h) => `Apre ${d} alle ${h}`,
  lastEntry: (h) => `Ultimo ingresso: ${h}`,
  hours: 'Orari',
  closedDay: 'Chiuso',
  prices: 'Biglietti',
  kinds: { nacional: 'Messicani', extranjero: 'Stranieri', residente: 'Residenti in Messico', estudiante: 'Studenti', nino: 'Bambini', gratis: 'Ingresso libero' },
  free: 'Gratis',
  freeSunday: { nacional: 'Domenica gratis per i messicani', residente: 'Domenica gratis per messicani e residenti', todos: 'Domenica gratis per tutti' },
  timeLabel: 'Tempo consigliato',
  bestLabel: 'Momento migliore',
  best: { manana: 'Al mattino', tarde: 'Nel pomeriggio', cualquiera: 'In qualsiasi momento' },
  cardLabel: 'Pagamento con carta',
  card: { si: 'Sì', no: 'Solo contanti', parcial: 'In alcune biglietterie' },
  cloakLabel: 'Deposito bagagli',
  cloak: { si: 'Sì', no: 'No', parcial: 'Con limiti' },
  takeMe: 'Portami lì',
  copy: 'Copia l’indirizzo',
  copied: 'Indirizzo copiato',
  didiHint: 'Per DiDi, copia l’indirizzo e incollalo nell’app.',
  whatsapp: 'Invia su WhatsApp',
  shareText: (n) => `${n}: audioguida nella tua lingua, con Xolotli.`,
  planB: 'Piano B',
  planBSub: 'Se è chiuso o ti avanza tempo',
  planBAudio: 'Con audioguida Xolotli',
  planBPlace: 'Senza audioguida, ma ne vale la pena',
  guideTitle: 'Prima di partire',
  guideSub: 'Spostarsi, soldi, sicurezza ed emergenze',
  verified: (m) => `Dati verificati a ${m}`,
  stale: 'Questi dati hanno più di 3 mesi; controllali prima di andare.',
  confirm: 'Controlla sempre il sito ufficiale prima di andare.',
  buy: 'Acquista il biglietto ufficiale',
};

const ja: VisitaText = {
  openUntil: (h) => `本日営業中 · ${h}まで`,
  closingSoon: (h) => `まもなく閉まります · ${h}`,
  opensLater: (h) => `本日は${h}から`,
  closedNow: '本日の営業は終了しました',
  closedToday: '本日は休み',
  opensNext: (d, h) => `${d} ${h}から`,
  lastEntry: (h) => `最終入場：${h}`,
  hours: '営業時間',
  closedDay: '休み',
  prices: '入場料',
  kinds: { nacional: 'メキシコ国民', extranjero: '外国人', residente: 'メキシコ居住者', estudiante: '学生', nino: '子ども', gratis: '入場無料' },
  free: '無料',
  freeSunday: { nacional: '日曜はメキシコ国民が無料', residente: '日曜はメキシコ国民と居住者が無料', todos: '日曜は誰でも無料' },
  timeLabel: 'おすすめの所要時間',
  bestLabel: 'おすすめの時間帯',
  best: { manana: '午前', tarde: '午後', cualquiera: 'いつでも' },
  cardLabel: 'カード払い',
  card: { si: '可', no: '現金のみ', parcial: '一部の窓口のみ' },
  cloakLabel: '手荷物預かり',
  cloak: { si: 'あり', no: 'なし', parcial: '制限あり' },
  takeMe: '連れて行って',
  copy: '住所をコピー',
  copied: '住所をコピーしました',
  didiHint: 'DiDiをお使いの場合は、住所をコピーしてアプリに貼りつけてください。',
  whatsapp: 'WhatsAppで送る',
  shareText: (n) => `${n}：Xolotliで、あなたの言葉の音声ガイドを。`,
  planB: 'プランB',
  planBSub: '閉まっていた時や、時間が余った時に',
  planBAudio: 'Xolotliの音声ガイドつき',
  planBPlace: '音声ガイドはありませんが、行く価値があります',
  guideTitle: '出かける前に',
  guideSub: '移動、お金、安全、緊急時',
  verified: (m) => `${m}に確認済み`,
  stale: 'この情報は3か月以上前のものです。出かける前に確認してください。',
  confirm: '出かける前に、必ず公式サイトで確認してください。',
  buy: '公式チケットを購入',
};

const TEXTS: Partial<Record<SupportedLanguage, VisitaText>> = { es, en, fr, pl, de, pt, it, ja };

export const visitaText = (lang: SupportedLanguage): VisitaText => TEXTS[lang] ?? en;
