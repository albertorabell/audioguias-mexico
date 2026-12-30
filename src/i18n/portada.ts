import type { SupportedLanguage } from './languages';

/**
 * Textos de la portada (pantalla de inicio): promesa, botón de muestra, franja de datos, regiones y pases combinados.
 * Un idioma sin traducción usa el español.
 */
export interface PortadaTexts {
  promesa: string;
  promesaSub: string;
  /** Ventajas (título, texto) debajo de la promesa */
  beneficios: [string, string][];
  muestra: string;
  muestraPausa: string;
  /** Qué se escucha en la muestra */
  muestraDe: string;
  /** Franja de datos */
  paradas: (n: number) => string;
  idiomas: string;
  sinSenal: string;
  desde: (precio: string) => string;
  /** Mientras el acceso es gratis: aviso de que pronto se cobrará */
  gratisAhora: string;
  /** Etiqueta corta junto al precio tachado mientras el acceso es gratis */
  gratisHoy: string;
  /** Insignia de un sitio que siempre es gratis */
  gratisSolo: string;
  /** Al terminar los 30 s de muestra */
  muestraContinuar: string;
  muestraExplorar: string;
  /** Al tocar un paquete: indica que abre sus sitios */
  paqueteVer: string;
  telefonos: (n: number) => string;
  /** Tarjetas */
  sitiosTitulo: string;
  pase: (precio: string) => string;
  /** Pases combinados */
  combosTitulo: string;
  combosTexto: string;
  combosIncluye: (n: number) => string;
  combosTodos: string;
  /** Cómo funciona (una sola vez) */
  comoTitulo: string;
  /** Etiqueta de las caminatas (tramos entre paradas) */
  caminata: string;
  /** Al terminar una parada gratis */
  gustoTitulo: string;
  /** Aviso de descarga en sitios al aire libre y recorridos urbanos (en los museos se usa el de «offline») */
  descargaAbierto: string;
  /** Descargar más de la ruta recomendada */
  descargaTodo: string;
  descargaRuta: string;
  /** Botón en la hoja de una ruta: bajar solo esa ruta */
  descargaEstaRuta: string;
  gustoBoton: string;
  /** Lista de recorridos: abrir y cerrar las paradas de cada uno */
  verParadas: string;
  ocultarParadas: string;
  /** Portada del sitio: desplegable con todas las paradas del sitio */
  todasParadas: (n: number) => string;
  ocultarTodasParadas: string;
  paradaVisitada: string;
  region: Record<string, string>;
  /** Portada nueva: lema sobre la foto, «¿A dónde vas?», secciones de guías y audioguías, y el audio de camino */
  lema: string;
  aDondeVas: string;
  guiasTitulo: string;
  audioTitulo: string;
  guiaEtiqueta: string;
  audioguia: string;
  leer: string;
  /** Tarjeta de la portada que lleva al calendario de eventos */
  calendarioTitulo: string;
  calendarioTexto: string;
  caminoEtiqueta: string;
  caminoTitulo: string;
  caminoTexto: string;
}

const es: PortadaTexts = {
  promesa: "Entiende lo que estás viendo.",
  promesaSub: "Audioguías de museos y zonas arqueológicas, y guías para moverte y comer, en 8 idiomas y sin señal.",
  beneficios: [["Más de 400 paradas cuidadosamente documentadas", "Desde la Piedra del Sol hasta las pirámides de Teotihuacán y Chichén Itzá."], ["Tú decides el recorrido", "Elige una sala o una zona, o sigue una ruta ya armada. Pausa, salta o repite cuando quieras."], ["Funciona sin internet", "Descarga la guía antes de entrar y escúchala aunque no haya señal."], ["En 8 idiomas", "Español, inglés, francés, alemán, italiano, portugués y polaco."]],
  muestra: 'Escucha 30 segundos',
  muestraPausa: 'Pausar',
  muestraDe: 'La Piedra del Sol, en el Museo Nacional de Antropología',
  paradas: (n) => `${n} paradas explicadas`,
  idiomas: '8 idiomas',
  sinSenal: 'Sin señal',
  desde: (p) => `Desde ${p}`,
  gratisAhora: 'Por tiempo limitado, todos los recorridos son gratis.',
  gratisHoy: 'Gratis hoy',
  gratisSolo: 'Gratis',
  muestraContinuar: 'Continuar con la Piedra del Sol',
  muestraExplorar: 'Explorar el museo',
  paqueteVer: 'Ver sitios incluidos',
  telefonos: (n) => `${n} teléfonos`,
  sitiosTitulo: 'Elige tu sitio',
  pase: (p) => `Pase ${p}`,
  combosTitulo: 'Pases combinados',
  combosTexto: 'Un solo pago para varios sitios, más barato que por separado.',
  combosIncluye: (n) => `${n} sitios`,
  combosTodos: 'Todos los sitios',
  comoTitulo: 'Cómo funciona',
  caminata: 'Caminata',
  gustoTitulo: "¿Te gustó? Desbloquea el resto de las paradas",
  descargaAbierto: "En la zona y en las calles la señal suele ser débil. Descarga fotos y audios antes de salir.",
  descargaTodo: "Descargar todo el sitio",
  descargaRuta: "Descargar solo la ruta recomendada",
  descargaEstaRuta: "Descargar esta ruta",
  gustoBoton: "Ver el pase de 30 días",
  verParadas: "Ver paradas",
  ocultarParadas: "Ocultar paradas",
  todasParadas: (n: number) => `Mostrar todas las paradas (${n})`,
  ocultarTodasParadas: "Ocultar todas las paradas",
  paradaVisitada: "Ya escuchada",
  region: { cdmx: 'Ciudad de México', edomex: 'Estado de México', morelos: 'Morelos', yucatan: 'Yucatán' , quintana_roo: 'Quintana Roo' },
  lema: "Tu compañero de viaje por México",
  aDondeVas: "¿A dónde vas?",
  guiasTitulo: "Para leer antes de salir",
  audioTitulo: "Para escuchar en el lugar",
  guiaEtiqueta: "Guía · Lectura",
  audioguia: "Audioguía",
  leer: "Leer",
  calendarioTitulo: "Calendario de eventos en México",
  calendarioTexto: "Fiestas, desfiles y fechas clave para planear tu viaje",
  caminoEtiqueta: "Regalo · Audio para el camino",
  caminoTitulo: "De camino a Teotihuacán",
  caminoTexto: "Escúchalo en el autobús o en el Uber: llegas sabiendo qué vas a ver.",
};

const en: PortadaTexts = {
  promesa: "Understand what you are looking at.",
  promesaSub: "Audio guides for museums and archaeological sites, plus guides to getting around and eating, in 8 languages and offline.",
  beneficios: [["More than 400 carefully researched stops", "From the Sun Stone to the pyramids of Teotihuacan and Chichen Itza."], ["You choose the route", "Pick a room or a zone, or follow a ready-made tour. Pause, skip or replay whenever you like."], ["Works without internet", "Download the guide before you go in and listen even with no signal."], ["In 8 languages", "Spanish, English, French, German, Italian, Portuguese and Polish."]],
  muestra: 'Listen for 30 seconds',
  muestraPausa: 'Pause',
  muestraDe: 'The Sun Stone, at the National Museum of Anthropology',
  paradas: (n) => `${n} stops explained`,
  idiomas: '8 languages',
  sinSenal: 'Works offline',
  desde: (p) => `From ${p}`,
  gratisAhora: 'For a limited time, all tours are free.',
  gratisHoy: 'Free today',
  gratisSolo: 'Free',
  muestraContinuar: 'Continue with the Sun Stone',
  muestraExplorar: 'Explore the museum',
  paqueteVer: 'See included sites',
  telefonos: (n) => `${n} phones`,
  sitiosTitulo: 'Choose your site',
  pase: (p) => `Pass ${p}`,
  combosTitulo: 'Combined passes',
  combosTexto: 'One payment for several sites, cheaper than buying them one by one.',
  combosIncluye: (n) => `${n} sites`,
  combosTodos: 'All sites',
  comoTitulo: 'How it works',
  caminata: 'Walk',
  gustoTitulo: "Enjoyed it? Unlock the rest of the stops",
  descargaAbierto: "Signal is often weak on site and in the streets. Download photos and audio before you leave.",
  descargaTodo: "Download the whole site",
  descargaRuta: "Download only the recommended route",
  descargaEstaRuta: "Download this route",
  gustoBoton: "See the 30-day pass",
  verParadas: "See stops",
  ocultarParadas: "Hide stops",
  todasParadas: (n: number) => `Show all stops (${n})`,
  ocultarTodasParadas: "Hide all stops",
  paradaVisitada: "Already listened",
  region: { cdmx: 'Mexico City', edomex: 'State of Mexico', morelos: 'Morelos', yucatan: 'Yucatán' , quintana_roo: 'Quintana Roo' },
  lema: "Your travel companion in Mexico",
  aDondeVas: "Where are you going?",
  guiasTitulo: "Read before you go",
  audioTitulo: "Listen on site",
  guiaEtiqueta: "Guide · Read",
  audioguia: "Audio guide",
  leer: "Read",
  calendarioTitulo: "Mexico events calendar",
  calendarioTexto: "Festivals, parades and key dates to plan your trip",
  caminoEtiqueta: "Free · Audio for the ride",
  caminoTitulo: "On the way to Teotihuacán",
  caminoTexto: "Listen on the bus or in your Uber and arrive knowing what you are about to see.",
};

const fr: PortadaTexts = {
  promesa: "Comprenez ce que vous voyez.",
  promesaSub: "Des audioguides pour les musées et les sites archéologiques, et des guides pour se déplacer et manger, en 8 langues et hors ligne.",
  beneficios: [["Plus de 400 étapes soigneusement documentées", "De la Pierre du Soleil aux pyramides de Teotihuacan et de Chichén Itzá."], ["Vous choisissez le parcours", "Choisissez une salle ou une zone, ou suivez un parcours tout prêt. Pause, saut ou répétition à volonté."], ["Fonctionne sans internet", "Téléchargez le guide avant d’entrer et écoutez-le même sans réseau."], ["En 8 langues", "Espagnol, anglais, français, allemand, italien, portugais et polonais."]],
  muestra: 'Écouter 30 secondes',
  muestraPausa: 'Pause',
  muestraDe: 'La Pierre du Soleil, au Musée national d’anthropologie',
  paradas: (n) => `${n} étapes expliquées`,
  idiomas: '8 langues',
  sinSenal: 'Sans réseau',
  desde: (p) => `Dès ${p}`,
  gratisAhora: 'Pour une durée limitée, tous les parcours sont gratuits.',
  gratisHoy: 'Gratuit aujourd’hui',
  gratisSolo: 'Gratuit',
  muestraContinuar: 'Continuer avec la Pierre du Soleil',
  muestraExplorar: 'Explorer le musée',
  paqueteVer: 'Voir les sites inclus',
  telefonos: (n) => `${n} téléphones`,
  sitiosTitulo: 'Choisissez votre site',
  pase: (p) => `Pass ${p}`,
  combosTitulo: 'Pass combinés',
  combosTexto: 'Un seul paiement pour plusieurs sites, moins cher qu’à l’unité.',
  combosIncluye: (n) => `${n} sites`,
  combosTodos: 'Tous les sites',
  comoTitulo: 'Comment ça marche',
  caminata: 'Marche',
  gustoTitulo: "Ça vous a plu ? Débloquez les autres étapes",
  descargaAbierto: "Le réseau est souvent faible sur place et dans les rues. Téléchargez photos et audios avant de partir.",
  descargaTodo: "Télécharger tout le site",
  descargaRuta: "Télécharger seulement le parcours recommandé",
  descargaEstaRuta: "Télécharger ce parcours",
  gustoBoton: "Voir le pass de 30 jours",
  verParadas: "Voir les étapes",
  ocultarParadas: "Masquer les étapes",
  todasParadas: (n: number) => `Afficher toutes les étapes (${n})`,
  ocultarTodasParadas: "Masquer toutes les étapes",
  paradaVisitada: "Déjà écoutée",
  region: { cdmx: 'Mexico', edomex: 'État de Mexico', morelos: 'Morelos', yucatan: 'Yucatán' , quintana_roo: 'Quintana Roo' },
  lema: "Votre compagnon de voyage au Mexique",
  aDondeVas: "Où allez-vous ?",
  guiasTitulo: "À lire avant de partir",
  audioTitulo: "À écouter sur place",
  guiaEtiqueta: "Guide · Lecture",
  audioguia: "Audioguide",
  leer: "Lire",
  calendarioTitulo: "Calendrier des événements au Mexique",
  calendarioTexto: "Fêtes, défilés et dates clés pour préparer votre voyage",
  caminoEtiqueta: "Offert · Audio pour la route",
  caminoTitulo: "En route vers Teotihuacán",
  caminoTexto: "Écoutez-le dans le bus ou en Uber : vous arrivez en sachant ce que vous allez voir.",
};

const pl: PortadaTexts = {
  promesa: "Zrozum, na co patrzysz.",
  promesaSub: "Audioprzewodniki po muzeach i stanowiskach archeologicznych oraz przewodniki o poruszaniu się i jedzeniu, w 7 językach i bez internetu.",
  beneficios: [["Ponad 400 starannie opracowanych przystanków", "Od Kamienia Słońca po piramidy Teotihuacan i Chichén Itzá."], ["Ty wybierasz trasę", "Wybierz salę lub strefę albo gotową trasę. Zatrzymaj, pomiń lub powtórz, kiedy chcesz."], ["Działa bez internetu", "Pobierz przewodnik przed wejściem i słuchaj nawet bez zasięgu."], ["W 7 językach", "Hiszpański, angielski, francuski, niemiecki, włoski, portugalski i polski."]],
  muestra: 'Posłuchaj 30 sekund',
  muestraPausa: 'Pauza',
  muestraDe: 'Kamień Słońca w Narodowym Muzeum Antropologii',
  paradas: (n) => `${n} omówionych przystanków`,
  idiomas: '8 języków',
  sinSenal: 'Bez zasięgu',
  desde: (p) => `Od ${p}`,
  gratisAhora: 'Przez ograniczony czas wszystkie trasy są bezpłatne.',
  gratisHoy: 'Dziś za darmo',
  gratisSolo: 'Bezpłatne',
  muestraContinuar: 'Dalej: Kamień Słońca',
  muestraExplorar: 'Zwiedzaj muzeum',
  paqueteVer: 'Zobacz zawarte miejsca',
  telefonos: (n) => `${n} telefony`,
  sitiosTitulo: 'Wybierz miejsce',
  pase: (p) => `Karnet ${p}`,
  combosTitulo: 'Karnety łączone',
  combosTexto: 'Jedna opłata za kilka miejsc, taniej niż osobno.',
  combosIncluye: (n) => `Miejsca: ${n}`,
  combosTodos: 'Wszystkie miejsca',
  comoTitulo: 'Jak to działa',
  caminata: 'Spacer',
  gustoTitulo: "Podobało się? Odblokuj pozostałe przystanki",
  descargaAbierto: "Na miejscu i na ulicach zasięg bywa słaby. Pobierz zdjęcia i nagrania przed wyjściem.",
  descargaTodo: "Pobierz całe miejsce",
  descargaRuta: "Pobierz tylko polecaną trasę",
  descargaEstaRuta: "Pobierz tę trasę",
  gustoBoton: "Zobacz karnet na 30 dni",
  verParadas: "Zobacz przystanki",
  ocultarParadas: "Ukryj przystanki",
  todasParadas: (n: number) => `Pokaż wszystkie przystanki (${n})`,
  ocultarTodasParadas: "Ukryj wszystkie przystanki",
  paradaVisitada: "Już wysłuchane",
  region: { cdmx: 'Miasto Meksyk', edomex: 'Stan Meksyk', morelos: 'Morelos', yucatan: 'Jukatan' , quintana_roo: 'Quintana Roo' },
  lema: "Twój towarzysz podróży po Meksyku",
  aDondeVas: "Dokąd jedziesz?",
  guiasTitulo: "Do przeczytania przed wyjściem",
  audioTitulo: "Do słuchania na miejscu",
  guiaEtiqueta: "Przewodnik · Lektura",
  audioguia: "Audioprzewodnik",
  leer: "Czytaj",
  calendarioTitulo: "Kalendarz wydarzeń w Meksyku",
  calendarioTexto: "Święta, parady i ważne daty do zaplanowania podróży",
  caminoEtiqueta: "Gratis · Audio na drogę",
  caminoTitulo: "W drodze do Teotihuacán",
  caminoTexto: "Posłuchaj w autobusie albo w Uberze, a dotrzesz na miejsce, wiedząc, co zobaczysz.",
};

const de: PortadaTexts = {
  promesa: "Versteh, was du siehst.",
  promesaSub: "Audioguides für Museen und archäologische Stätten, dazu Guides zum Unterwegssein und Essen, in 8 Sprachen und offline.",
  beneficios: [["Mehr als 400 sorgfältig recherchierte Stationen", "Vom Sonnenstein bis zu den Pyramiden von Teotihuacan und Chichén Itzá."], ["Du bestimmst die Route", "Wähle einen Raum oder Bereich oder folge einer fertigen Tour. Pausieren, überspringen oder wiederholen, wann du willst."], ["Funktioniert ohne Internet", "Lade den Guide vor dem Eintritt herunter und hör ihn auch ohne Empfang."], ["In 8 Sprachen", "Spanisch, Englisch, Französisch, Deutsch, Italienisch, Portugiesisch und Polnisch."]],
  muestra: '30 Sekunden anhören',
  muestraPausa: 'Pause',
  muestraDe: 'Der Sonnenstein im Nationalmuseum für Anthropologie',
  paradas: (n) => `${n} erklärte Stationen`,
  idiomas: '8 Sprachen',
  sinSenal: 'Ohne Empfang',
  desde: (p) => `Ab ${p}`,
  gratisAhora: 'Für kurze Zeit sind alle Rundgänge kostenlos.',
  gratisHoy: 'Heute kostenlos',
  gratisSolo: 'Kostenlos',
  muestraContinuar: 'Weiter mit dem Sonnenstein',
  muestraExplorar: 'Das Museum erkunden',
  paqueteVer: 'Enthaltene Orte ansehen',
  telefonos: (n) => `${n} Handys`,
  sitiosTitulo: 'Wähle deinen Ort',
  pase: (p) => `Pass ${p}`,
  combosTitulo: 'Kombi-Pässe',
  combosTexto: 'Eine Zahlung für mehrere Orte, günstiger als einzeln.',
  combosIncluye: (n) => `${n} Orte`,
  combosTodos: 'Alle Orte',
  comoTitulo: 'So funktioniert es',
  caminata: 'Fußweg',
  gustoTitulo: "Gefallen? Schalte die übrigen Stationen frei",
  descargaAbierto: "Vor Ort und in den Straßen ist der Empfang oft schwach. Lade Fotos und Audios vor dem Losgehen herunter.",
  descargaTodo: "Den ganzen Ort herunterladen",
  descargaRuta: "Nur die empfohlene Route herunterladen",
  descargaEstaRuta: "Diese Route herunterladen",
  gustoBoton: "30-Tage-Pass ansehen",
  verParadas: "Stationen ansehen",
  ocultarParadas: "Stationen ausblenden",
  todasParadas: (n: number) => `Alle Stationen anzeigen (${n})`,
  ocultarTodasParadas: "Alle Stationen ausblenden",
  paradaVisitada: "Schon gehört",
  region: { cdmx: 'Mexiko-Stadt', edomex: 'Bundesstaat México', morelos: 'Morelos', yucatan: 'Yucatán' , quintana_roo: 'Quintana Roo' },
  lema: "Dein Reisebegleiter durch Mexiko",
  aDondeVas: "Wohin geht die Reise?",
  guiasTitulo: "Vor dem Losgehen lesen",
  audioTitulo: "Vor Ort anhören",
  guiaEtiqueta: "Guide · Lesen",
  audioguia: "Audioguide",
  leer: "Lesen",
  calendarioTitulo: "Veranstaltungskalender Mexiko",
  calendarioTexto: "Feste, Umzüge und wichtige Termine für deine Reiseplanung",
  caminoEtiqueta: "Geschenk · Audio für die Fahrt",
  caminoTitulo: "Unterwegs nach Teotihuacán",
  caminoTexto: "Hör es im Bus oder im Uber: So weißt du schon bei der Ankunft, was dich erwartet.",
};

const pt: PortadaTexts = {
  promesa: "Entenda o que você está vendo.",
  promesaSub: "Audioguias de museus e zonas arqueológicas, e guias para se deslocar e comer, em 8 idiomas e sem internet.",
  beneficios: [["Mais de 400 paradas cuidadosamente documentadas", "Da Pedra do Sol às pirâmides de Teotihuacán e Chichén Itzá."], ["Você escolhe o roteiro", "Escolha uma sala ou uma zona, ou siga um roteiro pronto. Pause, pule ou repita quando quiser."], ["Funciona sem internet", "Baixe o guia antes de entrar e ouça mesmo sem sinal."], ["Em 8 idiomas", "Espanhol, inglês, francês, alemão, italiano, português e polonês."]],
  muestra: 'Ouça 30 segundos',
  muestraPausa: 'Pausar',
  muestraDe: 'A Pedra do Sol, no Museu Nacional de Antropologia',
  paradas: (n) => `${n} paradas explicadas`,
  idiomas: '8 idiomas',
  sinSenal: 'Sem sinal',
  desde: (p) => `A partir de ${p}`,
  gratisAhora: 'Por tempo limitado, todos os roteiros são grátis.',
  gratisHoy: 'Grátis hoje',
  gratisSolo: 'Grátis',
  muestraContinuar: 'Continuar com a Pedra do Sol',
  muestraExplorar: 'Explorar o museu',
  paqueteVer: 'Ver locais incluídos',
  telefonos: (n) => `${n} celulares`,
  sitiosTitulo: 'Escolha seu local',
  pase: (p) => `Passe ${p}`,
  combosTitulo: 'Passes combinados',
  combosTexto: 'Um único pagamento para vários locais, mais barato que separados.',
  combosIncluye: (n) => `${n} locais`,
  combosTodos: 'Todos os locais',
  comoTitulo: 'Como funciona',
  caminata: 'Caminhada',
  gustoTitulo: "Gostou? Desbloqueie as demais paradas",
  descargaAbierto: "No local e nas ruas o sinal costuma ser fraco. Baixe fotos e áudios antes de sair.",
  descargaTodo: "Baixar o local inteiro",
  descargaRuta: "Baixar só o roteiro recomendado",
  descargaEstaRuta: "Baixar este roteiro",
  gustoBoton: "Ver o passe de 30 dias",
  verParadas: "Ver paradas",
  ocultarParadas: "Ocultar paradas",
  todasParadas: (n: number) => `Mostrar todas as paradas (${n})`,
  ocultarTodasParadas: "Ocultar todas as paradas",
  paradaVisitada: "Já ouvida",
  region: { cdmx: 'Cidade do México', edomex: 'Estado do México', morelos: 'Morelos', yucatan: 'Iucatã' , quintana_roo: 'Quintana Roo' },
  lema: "Seu companheiro de viagem pelo México",
  aDondeVas: "Para onde você vai?",
  guiasTitulo: "Para ler antes de sair",
  audioTitulo: "Para ouvir no local",
  guiaEtiqueta: "Guia · Leitura",
  audioguia: "Audioguia",
  leer: "Ler",
  calendarioTitulo: "Calendário de eventos no México",
  calendarioTexto: "Festas, desfiles e datas importantes para planejar sua viagem",
  caminoEtiqueta: "Presente · Áudio para o caminho",
  caminoTitulo: "A caminho de Teotihuacán",
  caminoTexto: "Ouça no ônibus ou no Uber e chegue sabendo o que vai ver.",
};

const it: PortadaTexts = {
  promesa: "Capisci quello che stai guardando.",
  promesaSub: "Audioguide per musei e siti archeologici, e guide per muoverti e mangiare, in 8 lingue e senza connessione.",
  beneficios: [["Oltre 400 tappe accuratamente documentate", "Dalla Pietra del Sole alle piramidi di Teotihuacan e Chichén Itzá."], ["Scegli tu il percorso", "Scegli una sala o una zona, o segui un percorso già pronto. Pausa, salta o ripeti quando vuoi."], ["Funziona senza internet", "Scarica la guida prima di entrare e ascoltala anche senza rete."], ["In 8 lingue", "Spagnolo, inglese, francese, tedesco, italiano, portoghese e polacco."]],
  muestra: 'Ascolta 30 secondi',
  muestraPausa: 'Pausa',
  muestraDe: 'La Pietra del Sole, al Museo Nazionale di Antropologia',
  paradas: (n) => `${n} tappe spiegate`,
  idiomas: '8 lingue',
  sinSenal: 'Senza campo',
  desde: (p) => `Da ${p}`,
  gratisAhora: 'Per un periodo limitato, tutti i percorsi sono gratuiti.',
  gratisHoy: 'Gratis oggi',
  gratisSolo: 'Gratis',
  muestraContinuar: 'Continua con la Pietra del Sole',
  muestraExplorar: 'Esplora il museo',
  paqueteVer: 'Vedi i siti inclusi',
  telefonos: (n) => `${n} telefoni`,
  sitiosTitulo: 'Scegli il tuo sito',
  pase: (p) => `Pass ${p}`,
  combosTitulo: 'Pass combinati',
  combosTexto: 'Un solo pagamento per più siti, più conveniente che separati.',
  combosIncluye: (n) => `${n} siti`,
  combosTodos: 'Tutti i siti',
  comoTitulo: 'Come funziona',
  caminata: 'Camminata',
  gustoTitulo: "Ti è piaciuto? Sblocca le altre tappe",
  descargaAbierto: "Sul posto e per strada il campo è spesso debole. Scarica foto e audio prima di uscire.",
  descargaTodo: "Scarica tutto il sito",
  descargaRuta: "Scarica solo il percorso consigliato",
  descargaEstaRuta: "Scarica questo percorso",
  gustoBoton: "Vedi il pass da 30 giorni",
  verParadas: "Vedi le tappe",
  ocultarParadas: "Nascondi le tappe",
  todasParadas: (n: number) => `Mostra tutte le tappe (${n})`,
  ocultarTodasParadas: "Nascondi tutte le tappe",
  paradaVisitada: "Già ascoltata",
  region: { cdmx: 'Città del Messico', edomex: 'Stato del Messico', morelos: 'Morelos', yucatan: 'Yucatán' , quintana_roo: 'Quintana Roo' },
  lema: "Il tuo compagno di viaggio in Messico",
  aDondeVas: "Dove vai?",
  guiasTitulo: "Da leggere prima di uscire",
  audioTitulo: "Da ascoltare sul posto",
  guiaEtiqueta: "Guida · Lettura",
  audioguia: "Audioguida",
  leer: "Leggi",
  calendarioTitulo: "Calendario degli eventi in Messico",
  calendarioTexto: "Feste, sfilate e date importanti per organizzare il viaggio",
  caminoEtiqueta: "In regalo · Audio per il viaggio",
  caminoTitulo: "In viaggio verso Teotihuacán",
  caminoTexto: "Ascoltalo in autobus o in Uber: arrivi sapendo cosa vedrai.",
};

const ja: PortadaTexts = {
  promesa: '目の前のものを、ほんとうに理解する。',
  promesaSub: '博物館と遺跡の音声ガイド、そして移動と食事のためのガイド。8言語、オフラインでも使えます。',
  beneficios: [['400以上のスポットを丁寧に解説', '太陽の石から、テオティワカンやチチェン・イッツァのピラミッドまで。'], ['ルートは自分で選べます', '展示室やエリアを選ぶか、用意されたルートにしたがいます。一時停止、スキップ、くり返しも自由です。'], ['インターネットなしで使えます', '入る前にガイドをダウンロードしておけば、電波がなくても聞けます。'], ['8つの言語で', 'スペイン語、英語、フランス語、ドイツ語、イタリア語、ポルトガル語、ポーランド語、日本語。']],
  muestra: '30秒聞いてみる',
  muestraPausa: '一時停止',
  muestraDe: '太陽の石（国立人類学博物館）',
  paradas: (n) => `解説つきスポット${n}か所`,
  idiomas: '8言語',
  sinSenal: '電波なしでもOK',
  desde: (p) => `${p}から`,
  gratisAhora: '期間限定で、すべてのツアーが無料です。',
  gratisHoy: '本日無料',
  gratisSolo: '無料',
  muestraContinuar: '太陽の石の続きを聞く',
  muestraExplorar: '博物館を見てみる',
  paqueteVer: '含まれる場所を見る',
  telefonos: (n) => `${n}台`,
  sitiosTitulo: '行き先を選ぶ',
  pase: (p) => `パス ${p}`,
  combosTitulo: 'セットパス',
  combosTexto: '1回の支払いで複数の場所を。別々に買うよりおトクです。',
  combosIncluye: (n) => `${n}か所`,
  combosTodos: 'すべての場所',
  comoTitulo: 'ご利用の流れ',
  caminata: '徒歩',
  gustoTitulo: '気に入りましたか？残りのスポットを開放しましょう',
  descargaAbierto: '現地や移動中は、電波が弱いことがよくあります。出かける前に写真と音声をダウンロードしておきましょう。',
  descargaTodo: '場所全体をダウンロード',
  descargaRuta: 'おすすめルートだけをダウンロード',
  descargaEstaRuta: 'このルートをダウンロード',
  gustoBoton: '30日間パスを見る',
  verParadas: 'スポットを見る',
  ocultarParadas: 'スポットを隠す',
  todasParadas: (n: number) => `すべてのスポットを表示（${n}）`,
  ocultarTodasParadas: 'すべてのスポットを隠す',
  paradaVisitada: '聞き終えました',
  region: { cdmx: 'メキシコシティ', edomex: 'メキシコ州', morelos: 'モレロス州', yucatan: 'ユカタン州', quintana_roo: 'キンタナ・ロー州' },
  lema: 'メキシコの旅の相棒',
  aDondeVas: 'どこへ行きますか？',
  guiasTitulo: '出かける前に読むガイド',
  audioTitulo: '現地で聞く音声ガイド',
  guiaEtiqueta: 'ガイド · 読みもの',
  audioguia: '音声ガイド',
  leer: '読む',
  calendarioTitulo: 'メキシコのイベントカレンダー',
  calendarioTexto: '祭り、パレード、大切な日付。旅の計画にどうぞ。',
  caminoEtiqueta: 'プレゼント · 移動中に聞く音声',
  caminoTitulo: 'テオティワカンへの道のり',
  caminoTexto: 'バスやUberの中で聞いてください。着くころには、何を見るのかがわかっています。',
};

const TEXTOS: Partial<Record<SupportedLanguage, PortadaTexts>> = { es, en, fr, pl, de, pt, it, ja };

export const portadaTexts = (lang: SupportedLanguage): PortadaTexts => TEXTOS[lang] || es;
