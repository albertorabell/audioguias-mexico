export interface SiteSummary {
  id: string;
  name: string;
  short_name: string;
  location: string;
  thumbnail: string;
  badge: string;
  path: string;
  description: string;
  /** Texto de presentación del sitio (varios párrafos separados por una línea en blanco). */
  intro?: string;
  highlights_count: number;
  total_stops: number;
  /** "preview" = sitio aún sin publicar: solo aparece en el inicio con ?preview en la dirección. */
  status?: 'active' | 'coming_soon' | 'preview';
  pass_price_mxn?: number;
  pass_price_usd?: number;
  /** Cómo se entra: pase de pago (paid), sin pase (free) o solo con un código (code). Sin dato = pase de pago. */
  access?: 'paid' | 'free' | 'code';
  /** Foto de portada (archivo en public/images/pieces) y la pieza a la que pertenece. */
  cover_image?: string;
  cover_piece_id?: string;
  /** Región de la portada (cdmx, edomex, morelos, yucatan…), tipo de sitio y orden: vienen de CONTROL. */
  region?: string;
  site_type?: 'museo' | 'zona_arqueologica' | 'recorrido_urbano' | 'santuario';
  order?: number;
}

export interface MapCoords {
  x: number; // 0 to 100 percentage
  y: number; // 0 to 100 percentage
}

export interface RoomPieceSummary {
  poi_id: string;
  title: string;
  is_premium: boolean;
  estimated_minutes: number;
  thumbnail: string;
  file: string;
  ranking?: number;
}

export interface RoomBase {
  room_id: string;
  numero_oficial: string;
  nombre_oficial: string;
  piso: 'PB' | 'PA';
  ala: string;
  frase_gancho: string;
  introduccion_narrativa: string;
  svg_id: string;
  aliases?: string[];
  /** Texto corto para identificar la sala, p. ej. "Eje 1". Si no existe se usa "Sala NN". */
  etiqueta?: string;

  // Campos de compatibilidad para el visor y catálogo
  id?: string;
  name?: string;
  culture?: string;
  tags?: string[];
  short_description?: string;
  floor?: number;
  featured_pieces?: string[];
  coords?: MapCoords;
  pieces_info?: RoomPieceSummary[];
}

export type Room = RoomBase & TranslatedRoomFields;

export interface PieceBase {
  piece_id: string;
  room_id: string;
  piso: 'PB' | 'PA';
  orden_sugerido: number;
  /** 1 = imprescindible, 2 = muy recomendable, 3 = complementaria. */
  prioridad?: number;
  titulo: string;
  frase_gancho: string;
  puente_narrativo: string;
  /** Cómo llegar a esta parada a pie (texto), desde qué parada (vacío = desde la entrada) y coordenadas para abrir el mapa. */
  como_llegar?: string;
  como_llegar_desde?: string;
  lat?: number;
  lng?: number;
  /** Nombre del lugar para buscarlo en el mapa cuando no hay coordenadas (p. ej. "Palacio de Bellas Artes, Ciudad de México"). */
  lugar_mapa?: string;
  guion_corto: string;
  guion_largo: string;
  retos_observacion: string[]; // Viene de celda separada por ' | '
  especificaciones: Record<string, string>; // Viene de celda 'Clave: Valor | Clave: Valor'
  faq_mito?: { pregunta: string; respuesta: string }; // Viene de celda '¿Pregunta? | Respuesta'
  map_x: number;
  map_y: number;
  image_filename: string;
  /** Crédito de la foto (opcional; columnas foto_autor, foto_licencia y foto_url del Sheets). */
  foto_autor?: string;
  foto_licencia?: string;
  foto_url?: string;
  is_free: boolean;
  /** Datos públicos derivados del texto de pago (el texto completo solo llega con pase): adelanto, cultura, palabras para buscar y idiomas con texto. */
  avance?: string;
  cultura?: string;
  indice?: string;
  idiomas_texto?: string[];
  audio_file_url?: string;
  /**
   * MP3 generados, por idioma y modo (corto = Express, largo = Inmersión).
   * path = libre/<idioma>/... o pago/<idioma>/... en el servidor de audio (R2); si premium es true se pide con el pase.
   */
  audio?: PieceAudio;

  // Campos de compatibilidad con estructuras previas
  id?: string;
  title?: string;
  poi_id?: string;
  is_premium?: boolean;
  estimated_minutes?: number;
  tags?: string[];
  location?: {
    room_id?: string;
    room_name?: string;
    case_number?: string;
  };
  case_number?: string;
  map_coords?: MapCoords;
  summary_30s?: string;
  observation_challenges?: ObservationChallengeItem[];
  did_you_know?: string[];
  specs?: PieceSpecsObject | SpecItem[];
  faq?: PieceFaqItem[];
  identification?: {
    title: string;
    culture_period: string;
    room_zone: string;
    tags: string[];
    hero_image: string;
  };
  narrative?: {
    one_liner: string;
    short_desc: string;
    deep_desc: string;
  };
  audioguide?: {
    audio_script: string;
    audio_file_url: string;
  };
  visual_challenge?: VisualChallengeItem[];
  curiosities?: CuriosityItem[];
  faqs?: FaqItem[];
}

/** Traducciones opcionales (columnas del Sheets con sufijo de idioma, p. ej. guion_corto_en). */
export type TranslatedPieceFields = {
  [K in `${'titulo' | 'frase_gancho' | 'puente_narrativo' | 'como_llegar' | 'guion_corto' | 'guion_largo' | 'avance'}_${'es' | 'en' | 'fr' | 'pl' | 'de' | 'pt' | 'it' | 'ru' | 'ja'}`]?: string;
};

/** Traducciones opcionales de salas. El sufijo _es guarda el original cuando la app muestra otro idioma. */
export type TranslatedRoomFields = {
  [K in `${'nombre_oficial' | 'frase_gancho' | 'introduccion_narrativa' | 'etiqueta'}_${'es' | 'en' | 'fr' | 'pl' | 'de' | 'pt' | 'it' | 'ru' | 'ja'}`]?: string;
};

export type Piece = PieceBase & TranslatedPieceFields;

export interface PieceAudioFile {
  path: string;
  /** true = pieza de pago (carpeta pago/ del servidor de audio, pide el pase); false = pieza gratis (carpeta libre/). */
  premium: boolean;
  seconds?: number;
  /** Dónde empieza cada oración: [segundo, posición en el guion leído (texto visible, sin enlaces, espacios juntados)]. */
  frases?: [number, number][];
}

export type PieceAudio = Partial<Record<'es' | 'en' | 'fr' | 'pl' | 'de' | 'pt' | 'it' | 'ru' | 'ja', Partial<Record<'corto' | 'largo', PieceAudioFile>>>>;

export type PieceData = Piece;

export interface RouteStop {
  poi_id: string;
  piece_id?: string;
  id?: string;
  title: string;
  room_zone: string;
  file: string;
  map_coords?: MapCoords;
  estimated_minutes?: number;
  tags?: string[];
  room_id?: string;
  ranking?: number;
  orden_sala?: number;
  thumbnail?: string;
  is_premium?: boolean;
  piso?: 'PB' | 'PA';
}

export interface SiteRoute {
  id: string;
  name: string;
  duration: string;
  description: string;
  /** Una línea que dice de qué trata (columna `resumen` de RUTAS); sale bajo el nombre en la portada del sitio. */
  summary?: string;
  stops: RouteStop[];
  /** tiempo = según cuánto tengas; tema = por interés; completo = ver todo (varias visitas). */
  group?: 'tiempo' | 'tema' | 'completo' | 'alta';
  /** El recorrido que arranca el botón «Empezar recorrido» de la portada (columna `principal` de la pestaña RUTAS). */
  principal?: boolean;
  is_custom?: boolean;
  route_id?: string;
  title?: string;
  estimated_minutes?: number;
}

/** Tema del asistente «Armar a tu medida»: un conjunto de salas. */
export interface RouteTheme {
  id: string;
  room_ids: string[];
}

export interface SiteManifest {
  site_id: string;
  name: string;
  pass_price_mxn: number;
  pass_price_usd: number;
  floorplan_url?: string;
  rooms?: Room[];
  routes: SiteRoute[];
  themes?: RouteTheme[];
  /** "zones" = sitio al aire libre sin pisos (Teotihuacán): el plano se arma con zone_map y no hay selector de pisos ni "arma tu ruta". */
  layout?: 'zones';
  /** Dónde están las salas y las piezas cuando no son las globales del MNA. */
  rooms_path?: string;
  pieces_path?: string;
  zone_map?: ZoneMap;
  /** Mapa real sin internet con la posición de la persona (solo sitios al aire libre con coordenadas). */
  live_map?: LiveMapConfig;
  /** «Antes de ir»: cómo llegar, horarios, qué llevar… (pestaña ANTES_DE_IR del Sheet del sitio). */
  before_visit?: BeforeVisitItem[];
  /** «Prepara tu visita»: datos prácticos estructurados (pestañas FICHA, HORARIOS, ENTRADAS y PLAN_B de CONTROL). */
  visit?: SiteVisit;
  /** Hora de cierre del sitio («17:00»), para avisar si la ruta no alcanza. Confirmar siempre en el sitio oficial. */
  closing_time?: string;
}

/** Un día de horario: abre, cierra y último acceso (HH:MM, 24 h) y una nota con sus traducciones (`nota`, `nota_en`…, como en la hoja). */
export interface VisitHours {
  open: string;
  close: string;
  last?: string;
  [nota: string]: string | undefined;
}
export interface VisitPrice {
  kind: 'nacional' | 'extranjero' | 'residente' | 'estudiante' | 'nino' | 'gratis';
  mxn: number;
  free_sunday?: 'nacional' | 'residente' | 'todos';
  [nota: string]: string | number | undefined;
}
export interface VisitPlanB {
  kind: 'audioguia' | 'lugar';
  /** Solo con audioguía: el sitio de Xolotli al que lleva. */
  site_id?: string;
  lat?: number;
  lng?: number;
  /** nombre, nombre_en…, nota, nota_en… */
  [text: string]: string | number | undefined;
}
export interface SiteVisit {
  lat?: number;
  lng?: number;
  address?: string;
  tz?: string;
  duration?: { min: number; max: number };
  best_time?: 'manana' | 'tarde' | 'cualquiera';
  card?: 'si' | 'no' | 'parcial';
  cloakroom?: 'si' | 'no' | 'parcial';
  buy_url?: string;
  /** lun…dom → horario, o null si ese día está cerrado. */
  hours?: Record<'lun' | 'mar' | 'mie' | 'jue' | 'vie' | 'sab' | 'dom', VisitHours | null>;
  prices?: VisitPrice[];
  plan_b?: VisitPlanB[];
  /** Fecha AAAA-MM-DD del dato más viejo de la ficha. */
  verified_on?: string;
}

/** Un tema de «Antes de ir». `topic` elige el ícono; el texto admite párrafos (línea en blanco) y listas (líneas con «- »). */
export interface BeforeVisitItem {
  topic: string;
  title: string;
  text: string;
  link?: string;
  link_label?: string;
  [key: string]: string | undefined;
}

export interface LiveMapConfig {
  /** Archivo .pmtiles dentro de public/ (por ejemplo maps/teotihuacan.pmtiles). */
  pmtiles: string;
  /** [longitud, latitud] del centro. */
  center: [number, number];
  zoom: number;
  /** [oeste, sur, este, norte] del pedazo de mapa guardado. */
  bounds: [number, number, number, number];
  maxZoom?: number;
  /** true = el mapa en vivo solo se ve abriendo la app con ?preview (en prueba). */
  solo_prueba?: boolean;
  /** true = solo llevan nombre visible las paradas del recorrido en curso (sitios con muchas paradas juntas). */
  labels_route_only?: boolean;
  /** Si la persona está más lejos que esto del centro, se avisa que no está en el sitio. */
  near_meters?: number;
  /** true = el mapa muestra los nombres de las calles (necesita las letras en public/fonts). */
  labels?: boolean;
}

/** Cómo se acomodan las zonas en el plano de un sitio al aire libre. Los valores son room_id. */
export interface ZoneMap {
  /** Columna central, de norte (arriba) a sur (abajo). */
  center: string[];
  west: string[];
  east: string[];
  /** Fila de abajo, de izquierda a derecha. */
  south: string[];
  top_label?: Partial<Record<'es' | 'en' | 'fr' | 'pl' | 'de' | 'pt' | 'it', string>>;
  bottom_label?: Partial<Record<'es' | 'en' | 'fr' | 'pl' | 'de' | 'pt' | 'it', string>>;
}

export interface VisualChallengeItem {
  id: string;
  title: string;
  clue: string;
}

export interface CuriosityItem {
  id: string;
  fact: string;
}

export interface SpecItem {
  label: string;
  value: string;
}

export interface FaqItem {
  question: string;
  answer: string;
}

export interface ObservationChallengeItem {
  titulo: string;
  descripcion: string;
}

export interface PieceSpecsObject {
  material?: string;
  provenance?: string;
  weight?: string;
  age?: string;
  period?: string;
  culture?: string;
  dimensions?: string;
}

export interface PieceFaqItem {
  question: string;
  answer: string;
}

export interface SiteLicense {
  site_id: string;
  expires_at: number;
  device_id: string;
  /** Clave firmada por el servidor de pagos (solo existe si el pase se compró de verdad). */
  token?: string;
  /** Código corto del pase, para activarlo en un segundo dispositivo. */
  code?: string;
  /** Sitios que abre este pase: los ids, o ["todos"]. Si falta, solo abre el suyo (`site_id`). */
  covers?: string[];
  /** false = comprado pero todavía sin empezar (empieza con el primer audio de pago); `expires_at` es entonces solo una cota. */
  activated?: boolean;
  /** Duración del pase en días desde el primer audio de pago. */
  days?: number;
}
