import { formatPrice } from '../utils/price';
import React, { useMemo, useState } from 'react';
import {
  Accessibility,
  Backpack,
  CalendarDays,
  ChevronDown,
  ChevronRight,
  CircleHelp,
  Clock,
  Coffee,
  ExternalLink,
  Eye,
  Headphones,
  Info,
  Lightbulb,
  Map as MapIcon,
  MapPin,
  Route as RouteIcon,
  ShieldCheck,
  Smartphone,
  SlidersHorizontal,
  Sun,
  Ticket,
  WifiOff,
} from 'lucide-react';
import { SiteSummary, SiteManifest, SiteRoute, Room, PieceData, BeforeVisitItem } from '../types';
import { useLanguage } from '../utils/LanguageContext';
import { PASS_DAYS, PASS_MAX_DEVICES } from '../config/pass';
import { SPEECH_LOCALE } from '../i18n/languages';
import { getRoomShortLabel } from '../utils/roomLabel';
import { calculateRouteTimeMinutes, formatRouteDuration, formatRouteDurationShort } from '../utils/routeOptimizer';
import { localizeBeforeVisit } from '../i18n/content';
import { TopBar } from './ui/TopBar';
import { LanguageMenu, PassButton } from './ui/HeaderControls';
import { PieceImage } from './PieceImage';
import { OfflineTourBanner } from './OfflineTourBanner';
import { archivosAtlas } from '../utils/atlasPiloto';
import { portadaTexts } from '../i18n/portada';
import { IntroTour } from './IntroTour';
import { RoutePreviewSheet } from './RoutePreviewSheet';
import { PrepareVisit } from './PrepareVisit';
import { RouteListRow, routeCovers } from './RouteListRow';
import { esCaminata } from '../utils/caminata';
import { PrimeraParada, elegirPrimeraParada } from './PrimeraParada';
import { TodasLasParadas } from './TodasLasParadas';
import { FranjaOperador, Operador, EstadoRegalo } from './FranjaOperador';

export interface ContinueInfo {
  eyebrow: string;
  title: string;
  detail: string;
  imageFilename?: string;
  pieceId?: string;
  onContinue: () => void;
}

interface MuseumScreenProps {
  site: SiteSummary;
  manifest: SiteManifest | null;
  rooms: Room[];
  pieces: PieceData[];
  hasPass: boolean;
  floor: 'PB' | 'PA';
  onFloorChange: (f: 'PB' | 'PA') => void;
  continueInfo?: ContinueInfo | null;
  audioPieces: PieceData[];
  onBack: () => void;
  onOpenPaywall: () => void;
  /** Abre una obra por su id (las obras gratis del inicio). Sin esta función no se muestra ese bloque. */
  onOpenPiece?: (pieceId: string) => void;
  onSelectRoom: (room: Room) => void;
  onStartRoute: (route: SiteRoute) => void;
  /** Sin esta función no se ofrece "arma tu ruta" (los sitios al aire libre solo tienen sus rutas armadas). */
  onOpenWizard?: () => void;
  /** Sin plano (sitios nuevos sin mapa) no hay botón "ver plano". */
  onOpenMap?: () => void;
  /** Abre la pestaña de recorridos (para "ver todos"). */
  onOpenRoutes?: () => void;
  /** Sitio al aire libre: sin selector de pisos. */
  zones?: boolean;
  /** Empresa que da la guía a sus pasajeros: su logo va arriba de la foto. */
  operador?: Operador | null;
  /** Pase de regalo de esa empresa (null si no trae, o si este teléfono ya tiene la guía completa). */
  regalo?: EstadoRegalo | null;
  onActivarRegalo?: () => void;
}

/** Ordena las piezas de una sala como se recorren. */
export const byOrder = (a: PieceData, b: PieceData) => (a.orden_sugerido || 99) - (b.orden_sugerido || 99);

const minutesOf = (r: SiteRoute) => r.estimated_minutes || calculateRouteTimeMinutes(r.stops);
/** Duración dentro de una frase, sin que se parta entre dos líneas («7 h 30 min»). */
const inlineDuration = (m: number) => formatRouteDuration(m).replace(/ /g, '\u00a0');

/** Íconos de «Qué incluye el pase», en el mismo orden que los textos (museum.passItems). */
const PASS_ICONS: React.ElementType[] = [Headphones, Eye, RouteIcon, WifiOff, Smartphone];

/** Precio en la moneda del idioma: pesos en español, dólares en los demás (si el sitio tiene precio en dólares). Vacío si no hay precio. */
function passPrice(site: SiteSummary, lang: string, locale: string): string {
  const usd = lang !== 'es' && site.pass_price_usd ? site.pass_price_usd : 0;
  const amount = usd || site.pass_price_mxn || 0;
  if (!amount) return '';
  return formatPrice(amount, usd ? 'USD' : 'MXN', locale);
}

/** Ícono de cada tema de «Antes de ir» (columna `tema` del Sheet). */
const TOPIC_ICONS: Record<string, React.ElementType> = {
  llegar: MapPin,
  horario: Clock,
  boletos: Ticket,
  cuando: CalendarDays,
  llevar: Backpack,
  clima: Sun,
  accesibilidad: Accessibility,
  servicios: Coffee,
  reglas: ShieldCheck,
  consejo: Lightbulb,
};

/** Párrafos (separados por una línea en blanco) y listas (líneas que empiezan con «- »). */
function RichText({ text }: { text: string }) {
  const blocks = text.split(/\n\s*\n/).map((b) => b.trim()).filter(Boolean);
  return (
    <>
      {blocks.map((block, i) => {
        const lines = block.split('\n').map((l) => l.trim()).filter(Boolean);
        if (lines.length && lines.every((l) => /^[-•]\s+/.test(l))) {
          return (
            <ul key={i} className="space-y-1.5">
              {lines.map((l, j) => (
                <li key={j} className="relative pl-4 before:content-[''] before:absolute before:left-0 before:top-[0.7em] before:w-1.5 before:h-1.5 before:rounded-full before:bg-ink-3">
                  {l.replace(/^[-•]\s+/, '')}
                </li>
              ))}
            </ul>
          );
        }
        return (
          <p key={i} className="whitespace-pre-line text-pretty">
            {block}
          </p>
        );
      })}
    </>
  );
}

/**
 * Inicio de un sitio (pestaña «Museo» o «Sitio»). De arriba abajo: portada con lo esencial del lugar, los recorridos
 * ordenados por duración, «Antes de ir» (si el Sheet lo trae), las salas o zonas, la presentación larga y el uso sin internet.
 */
export const MuseumScreen: React.FC<MuseumScreenProps> = ({
  site,
  manifest,
  rooms,
  pieces,
  hasPass,
  floor,
  onFloorChange,
  continueInfo,
  audioPieces,
  onBack,
  onOpenPaywall,
  onOpenPiece,
  onSelectRoom,
  onStartRoute,
  onOpenWizard,
  onOpenMap,
  onOpenRoutes,
  zones = false,
  operador = null,
  regalo = null,
  onActivarRegalo,
}) => {
  const { strings, currentLanguage } = useLanguage();
  const u = strings.ui;
  const m = u.museum;
  const [introOpen, setIntroOpen] = useState<boolean>(false);
  /** La ruta cuya hoja de vista previa está abierta: el primer toque solo la muestra, no la arranca. */
  const [previewRoute, setPreviewRoute] = useState<SiteRoute | null>(null);
  // La presentación larga muestra el primer párrafo; el resto se abre con «Seguir leyendo»
  const [introMore, setIntroMore] = useState<boolean>(false);
  const [openTopics, setOpenTopics] = useState<Set<number>>(() => new Set());

  const pieceById = useMemo(() => new Map(pieces.map((p) => [p.piece_id, p])), [pieces]);
  const piecesByRoom = useMemo(() => {
    const map = new Map<string, PieceData[]>();
    for (const p of pieces) {
      const list = map.get(p.room_id) || [];
      list.push(p);
      map.set(p.room_id, list);
    }
    for (const list of map.values()) list.sort(byOrder);
    return map;
  }, [pieces]);

  const countPB = rooms.filter((r) => r.piso === 'PB').length;
  const countPA = rooms.filter((r) => r.piso === 'PA').length;
  const showFloors = !zones && countPB > 0 && countPA > 0;

  const floorRooms = useMemo(
    () =>
      rooms
        .filter((r) => !showFloors || r.piso === floor)
        .sort((a, b) => (parseInt(String(a.numero_oficial), 10) || 0) - (parseInt(String(b.numero_oficial), 10) || 0)),
    [rooms, floor, showFloors]
  );
  const routes = useMemo(() => (manifest?.routes || []).filter((r) => r.stops?.length), [manifest]);

  /** Los recorridos del inicio: todos los del sitio (son de 2 a 6), del más corto al más largo, sin importar su grupo. */
  const shelf = useMemo(() => [...routes].sort((a, b) => minutesOf(a) - minutesOf(b)).slice(0, 6), [routes]);

  /** El recorrido del botón «Empezar recorrido»: el que el Sheet marca como principal, o el más corto. */
  const coverByRoute = useMemo(() => routeCovers(shelf, pieceById), [shelf, pieceById]);

  const mainRoute = useMemo(() => routes.find((r) => r.principal) || shelf[0], [routes, shelf]);

  // Descarga sin internet: por defecto solo la ruta recomendada (menos datos); un botón permite bajar todo el sitio
  const [descargaTodo, setDescargaTodo] = useState(false);
  // Ruta elegida en su hoja con «Descargar esta ruta»; si no hay, la recomendada
  const [rutaBajar, setRutaBajar] = useState<SiteRoute | null>(null);
  const pt = portadaTexts(currentLanguage);
  const abierto = site.site_type === 'zona_arqueologica' || site.site_type === 'recorrido_urbano' || site.site_type === 'santuario';
  const rutaDescarga = rutaBajar || mainRoute;
  const idsRuta = useMemo(() => new Set((rutaDescarga?.stops || []).map((st) => String(st.piece_id || st.id || st.poi_id || ''))), [rutaDescarga]);
  const piezasRuta = useMemo(() => pieces.filter((p) => idsRuta.has(p.piece_id)), [pieces, idsRuta]);
  const bajaTodo = descargaTodo || piezasRuta.length === 0;

  const range = useMemo(() => {
    const all = routes.map(minutesOf).filter((x) => x > 0);
    return all.length ? { min: Math.min(...all), max: Math.max(...all) } : null;
  }, [routes]);

  /** Foto de la portada: la del sitio, o la primera obra de un recorrido que tenga imagen. */
  const coverPiece = useMemo(() => {
    const byId = (id?: string) => (id ? pieceById.get(id) : undefined);
    const direct = byId(site.cover_piece_id) || pieces.find((p) => p.image_filename === site.cover_image);
    if (direct?.image_filename) return direct;
    for (const r of shelf) for (const s of r.stops) {
      const p = byId(s.piece_id || s.id || s.poi_id);
      if (p?.image_filename) return p;
    }
    return pieces.find((p) => p.image_filename);
  }, [site, pieces, pieceById, shelf]);

  const before = useMemo(
    () => (manifest?.before_visit || []).map((item) => localizeBeforeVisit(item, currentLanguage) as BeforeVisitItem),
    [manifest, currentLanguage]
  );

  // La descripción corta abre la página; la presentación larga va más abajo, en «Sobre el museo / el sitio»
  const lead = (site.description || '').trim();
  const introParagraphs = useMemo(() => {
    const text = (site.intro || '').trim();
    return text ? text.split(/\n\s*\n/).map((t) => t.trim()).filter(Boolean) : [];
  }, [site.intro]);

  const toggleTopic = (i: number) =>
    setOpenTopics((prev) => {
      const next = new Set(prev);
      if (next.has(i)) next.delete(i);
      else next.add(i);
      return next;
    });

  /** Obras que se pueden escuchar sin pase: la invitación a probar antes de comprar. Solo para quien aún no tiene pase. */
  const freePieces = useMemo(() => (hasPass || !onOpenPiece ? [] : pieces.filter((p) => p.is_free).sort(byOrder).slice(0, 8)), [pieces, hasPass, onOpenPiece]);

  /** Qué se compra y cómo: solo para quien aún no tiene pase y en sitios que se venden con pase (no los de código ni los gratis). */
  const porActivar = !!regalo && regalo.paso !== 'activado' && !(regalo.paso === 'error' && /^code_(exhausted|expired)$/.test(regalo.error));
  const showPass = !hasPass && !porActivar && site.access !== 'code' && site.access !== 'free';
  const price = passPrice(site, currentLanguage, SPEECH_LOCALE[currentLanguage]);

  // «Escucha la primera parada»: la primera del recorrido principal; si es de pago y no hay pase, la primera gratis
  const candidatasPrimera = useMemo(() => {
    const primera = mainRoute?.stops.map((st) => pieceById.get(st.piece_id || st.id || '')).find((p) => p && !esCaminata({ piece_id: p.piece_id }));
    return [primera, ...pieces.filter((p) => p.is_free).sort(byOrder).slice(0, 3), ...[...pieces].sort(byOrder).slice(0, 3)];
  }, [mainRoute, pieceById, pieces]);
  const hayPrimera = !continueInfo && !!elegirPrimeraParada(candidatasPrimera, currentLanguage, site.id);

  const jumpTo = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  const chip = 'shrink-0 h-10 px-3.5 rounded-full border border-line bg-surface inline-flex items-center gap-1.5 text-ui font-semibold text-ink cursor-pointer active:bg-raised whitespace-nowrap';
  const scrollToBefore = () => document.getElementById('before-visit')?.scrollIntoView({ behavior: 'smooth', block: 'start' });

  return (
    <div className="min-h-dvh bg-bg text-ink pb-tabbar">
      <TopBar
        onBack={onBack}
        backLabel={u.homeLabel}
        title={site.name}
        revealAfter={coverPiece ? 300 : 90}
        right={
          <>
            <LanguageMenu />
            <PassButton hasPass={hasPass} onClick={onOpenPaywall} />
          </>
        }
      />

      <main>
        {operador && <FranjaOperador operador={operador} regalo={regalo} onActivar={onActivarRegalo} />}
        {/* Portada: foto a todo lo ancho y, debajo, el nombre, dónde está y de qué trata */}
        <header id="site-hero">
          {coverPiece && (
            <div className="bg-raised">
              <PieceImage
                filename={coverPiece.image_filename}
                pieceId={coverPiece.piece_id}
                alt=""
                className="block w-full aspect-[16/9] max-h-[14rem] object-cover"
              />
            </div>
          )}
          <div className="px-5 pt-6">
            <h1 className="font-serif text-h1 font-medium tracking-[-0.02em] text-balance">{site.name}</h1>
            {(site.location || site.badge) && (
              <p className="mt-2 text-ui text-ink-3">
                {site.location}
                {site.location && site.badge && <br />}
                {site.badge}
              </p>
            )}
            {hayPrimera && <PrimeraParada candidatas={candidatasPrimera} siteId={site.id} onOpenPiece={onOpenPiece} />}
            {mainRoute && !continueInfo && (
              <div className="mt-5">
                <button type="button" id="btn-start-tour" onClick={() => setPreviewRoute(mainRoute)} className="btn-primary w-full">
                  {m.startTour}
                </button>
                <p className="mt-2 text-cap text-ink-3 text-center text-pretty">
                  {mainRoute.name} · {inlineDuration(minutesOf(mainRoute))}
                </p>
              </div>
            )}
            {freePieces.length > 0 && onOpenPiece && !continueInfo && !hayPrimera && (
              <button
                type="button"
                id="btn-try-free"
                onClick={() => onOpenPiece(freePieces[0].piece_id)}
                className="btn-secondary w-full mt-3"
              >
                {u.home.tryFree}
              </button>
            )}
            {lead && <p className="mt-6 font-serif text-[1.0625rem] leading-[1.6] text-ink-2 text-pretty">{lead}</p>}
            <p id="site-facts" className="mt-4 text-ui text-ink-2">
              {m.facts(u.worksCount(pieces.length), u.roomsCount(rooms.length))}
              {range && ` ${range.min === range.max ? m.routeOne(inlineDuration(range.min)) : m.routeRange(inlineDuration(range.min), inlineDuration(range.max))}`}
            </p>
            {/* Atajos: la portada es larga; estos botones llevan directo a cada parte */}
            <nav id="site-shortcuts" aria-label={m.shortcutsAria} className="mt-5 -mx-5 px-5 flex gap-2 overflow-x-auto [scrollbar-width:none]">
              {shelf.length > 0 && (
                <button type="button" id="btn-other-tour" onClick={() => jumpTo('time-chooser')} className={chip}>
                  <RouteIcon className="w-4 h-4 shrink-0" strokeWidth={2} />
                  {m.routesTitle}
                </button>
              )}
              <button type="button" id="btn-jump-rooms" onClick={() => jumpTo('rooms-section')} className={chip}>
                <MapPin className="w-4 h-4 shrink-0" strokeWidth={2} />
                {m.rooms}
              </button>
              {onOpenMap && (
                <button type="button" id="btn-jump-map" onClick={onOpenMap} className={chip}>
                  <MapIcon className="w-4 h-4 shrink-0" strokeWidth={2} />
                  {u.tabs.map}
                </button>
              )}
              {(before.length > 0 || manifest?.visit) && (
                <button type="button" id="btn-before-link" onClick={scrollToBefore} className={chip}>
                  <Info className="w-4 h-4 shrink-0" strokeWidth={2} />
                  {m.beforeTitle}
                </button>
              )}
            </nav>
          </div>
        </header>

        {continueInfo && (
          <section className="px-5 mt-8">
            <button
              type="button"
              id="btn-continue"
              onClick={continueInfo.onContinue}
              className="w-full text-left rounded-2xl bg-surface border border-jade/35 p-3 pr-4 flex items-center gap-3.5 cursor-pointer active:scale-[0.99] transition-transform"
            >
              <span className="w-14 h-14 rounded-xl overflow-hidden bg-raised shrink-0">
                <PieceImage filename={continueInfo.imageFilename} pieceId={continueInfo.pieceId} alt="" className="w-full h-full object-cover" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-cap font-semibold text-jade-ink">{continueInfo.eyebrow}</span>
                <span className="block text-[1.0625rem] font-bold text-ink truncate">{continueInfo.title}</span>
                <span className="block text-cap text-ink-3 truncate">{continueInfo.detail}</span>
              </span>
              <ChevronRight className="w-5 h-5 text-jade-ink shrink-0" />
            </button>
          </section>
        )}

        {/* Recorridos: una lista de horario, con la duración a la izquierda */}
        {shelf.length > 0 && (
          <section id="time-chooser" className="mt-10 px-5 scroll-mt-20" aria-labelledby="routes-title">
            <h2 id="routes-title" className="font-serif text-[1.625rem] leading-tight font-medium">
              {m.routesTitle}
            </h2>
            <p className="mt-1.5 text-cap text-ink-3 text-pretty">{m.routesSub}</p>
            {/* Una fila por recorrido, como la lista de sitios: foto, nombre, duración y paradas, y dos botones */}
            <ul className="mt-4 flex flex-col gap-3">
              {shelf.map((route, i) => (
                <RouteListRow
                  key={route.id}
                  id={i === 0 ? 'first-route-card' : undefined}
                  route={route}
                  duration={formatRouteDurationShort(minutesOf(route))}
                  stopsText={u.worksCount(route.stops.filter((st) => !esCaminata({ piece_id: st.piece_id || st.id || st.poi_id })).length)}
                  cover={coverByRoute.get(route.id)}
                  pieceById={pieceById}
                  startLabel={u.routes.start}
                  seeLabel={pt.verParadas}
                  hideLabel={pt.ocultarParadas}
                  onStart={onStartRoute}
                />
              ))}
              {onOpenPiece && <TodasLasParadas pieces={pieces} showLabel={pt.todasParadas(pieces.filter((p) => !esCaminata(p)).length)} hideLabel={pt.ocultarTodasParadas} visitedLabel={pt.paradaVisitada} onOpenPiece={onOpenPiece} />}
              {onOpenWizard && (
                <li>
                  <button
                    type="button"
                    id="btn-open-wizard"
                    onClick={onOpenWizard}
                    className="w-full min-h-[4.5rem] flex flex-row items-center gap-3 rounded-2xl border border-dashed border-jade-ink/40 p-4 text-left cursor-pointer row-press"
                  >
                    <SlidersHorizontal className="w-6 h-6 text-jade-ink shrink-0" strokeWidth={1.8} />
                    <span className="min-w-0 flex-1">
                      <span className="block text-[1rem] font-bold leading-snug text-ink">{m.buildOwn}</span>
                      <span className="mt-0.5 block text-cap text-ink-3">{m.buildOwnSub}</span>
                    </span>
                  </button>
                </li>
              )}
            </ul>
            {onOpenRoutes && routes.length > shelf.length && (
              <button
                type="button"
                id="btn-all-routes"
                onClick={onOpenRoutes}
                className="mt-2 -ml-1 h-11 px-1 inline-flex items-center gap-1 text-ui font-semibold text-jade-ink cursor-pointer rounded-lg"
              >
                {routes.some((r) => r.group === 'tema') ? m.allRoutes(routes.length) : m.allRoutesPlain(routes.length)}
                <ChevronRight className="w-4 h-4" />
              </button>
            )}
          </section>
        )}

        {/* Prueba gratis: las obras abiertas, para que se escuche cómo suena antes de comprar */}
        {freePieces.length > 0 && onOpenPiece && !porActivar && (
          <section id="free-pieces" className="mt-10 scroll-mt-20" aria-labelledby="free-title">
            <div className="px-5">
              <h2 id="free-title" className="font-serif text-[1.625rem] leading-tight font-medium text-balance">
                {m.freeTitle(freePieces.length)}
              </h2>
              <p className="mt-1.5 text-cap text-ink-3 text-pretty">{m.freeSub}</p>
            </div>
            <ul className="mt-4 flex gap-3 overflow-x-auto px-5 pb-1 snap-x snap-mandatory [scrollbar-width:none]">
              {freePieces.map((p) => (
                <li key={p.piece_id} className="snap-start shrink-0 w-[11.5rem]">
                  <button
                    type="button"
                    data-testid="free-piece-card"
                    onClick={() => onOpenPiece(p.piece_id)}
                    className="w-full text-left rounded-2xl bg-surface border border-line overflow-hidden cursor-pointer active:scale-[0.98] transition-transform"
                  >
                    <span className="relative block bg-raised">
                      <PieceImage filename={p.image_filename} pieceId={p.piece_id} alt="" className="block w-full aspect-[4/3] object-cover" />
                      <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-jade text-on-jade text-[0.75rem] font-bold">{u.free}</span>
                    </span>
                    <span className="block p-3">
                      <span className="block text-[1rem] font-bold leading-snug text-ink">{p.title}</span>
                      {p.frase_gancho && <span className="mt-1 block text-cap leading-[1.4] text-ink-3 line-clamp-2">{p.frase_gancho}</span>}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
            <div className="px-5 mt-3">
              <button type="button" id="btn-free-unlock" onClick={onOpenPaywall} className="min-h-11 px-1 -ml-1 inline-flex items-center gap-1.5 text-ui font-semibold text-jade-ink cursor-pointer rounded-lg text-left">
                {m.freeUnlock}
                <ChevronRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </section>
        )}

        {/* Qué incluye el pase: lo que se compra, cuánto cuesta y cómo se paga */}
        {showPass && (
          <section id="pass-info" className="mt-12 px-5" aria-labelledby="pass-title">
            <h2 id="pass-title" className="font-serif text-[1.625rem] leading-tight font-medium">
              {m.passTitle}
            </h2>
            <p className="mt-1.5 text-cap text-ink-3 text-pretty">{m.passLead(PASS_DAYS)}</p>
            {freePieces.length > 0 && (
              <button
                type="button"
                id="btn-pass-try-free"
                onClick={() => document.getElementById('free-pieces')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
                className="mt-2 -ml-1 min-h-11 px-1 inline-flex items-center gap-1.5 text-ui font-semibold text-jade-ink cursor-pointer rounded-lg text-left"
              >
                {m.passTryFree(u.worksCount(freePieces.length))}
                <ChevronRight className="w-4 h-4 -rotate-90" aria-hidden="true" />
              </button>
            )}
            <ul className="mt-4 border-t border-line">
              {m.passItems(u.worksCount(pieces.length), PASS_MAX_DEVICES).map((item, i) => {
                const Icon = PASS_ICONS[i] || Info;
                return (
                  <li key={i} className="flex items-start gap-3.5 py-4 border-b border-line">
                    <Icon className="w-5 h-5 mt-0.5 text-jade-ink shrink-0" strokeWidth={1.9} aria-hidden="true" />
                    <div className="min-w-0">
                      <p className="text-[1.0625rem] font-bold leading-snug text-ink">{item.title}</p>
                      <p className="mt-0.5 text-ui leading-[1.5] text-ink-2 text-pretty">{item.desc}</p>
                    </div>
                  </li>
                );
              })}
            </ul>
            <h3 className="mt-6 text-ui font-bold text-ink-2">{m.passHowTitle}</h3>
            <ol className="mt-2 space-y-2.5">
              {m.passHow.map((step, i) => (
                <li key={i} className="flex gap-3.5">
                  <span className="font-serif text-[1.25rem] leading-none text-jade-ink w-4 shrink-0 pt-0.5">{i + 1}</span>
                  <p className="text-ui leading-[1.5] text-ink-2 text-pretty">{step}</p>
                </li>
              ))}
            </ol>
            <button type="button" id="btn-pass-unlock" onClick={onOpenPaywall} className="btn-primary w-full mt-5">
              {m.passCta(price)}
            </button>
          </section>
        )}

        {previewRoute && (
          <RoutePreviewSheet
            route={previewRoute}
            closingTime={manifest?.closing_time}
            onStart={(r) => {
              setPreviewRoute(null);
              onStartRoute(r);
            }}
            onSeeStops={onOpenRoutes ? () => { setPreviewRoute(null); onOpenRoutes(); } : undefined}
            downloadLabel={pt.descargaEstaRuta}
            onDownload={(r) => {
              setRutaBajar(r);
              setDescargaTodo(false);
              setPreviewRoute(null);
              // Se lleva a la persona al botón de descarga, ya con esa ruta elegida
              window.setTimeout(() => document.getElementById('offline-tour-banner')?.scrollIntoView({ block: 'center', behavior: 'smooth' }), 50);
            }}
            onClose={() => setPreviewRoute(null)}
          />
        )}

        {/* Antes de ir: temas que se abren uno por uno */}
        {(before.length > 0 || manifest?.visit) && (
          <section id="before-visit" className="mt-12 px-5 scroll-mt-20" aria-labelledby="before-title">
            <h2 id="before-title" className="font-serif text-[1.625rem] leading-tight font-medium">
              {m.beforeTitle}
            </h2>
            {manifest?.visit && (
              <div className="mt-4">
                <PrepareVisit visit={manifest.visit} siteId={site.id} siteName={site.name} lang={currentLanguage} region={site.region} />
              </div>
            )}
            {before.length > 0 && <ul className="mt-5 border-t border-line">
              {before.map((item, i) => {
                const Icon = TOPIC_ICONS[item.topic] || Info;
                const open = openTopics.has(i);
                return (
                  <li key={`${item.topic}-${i}`} className="border-b border-line">
                    <button
                      type="button"
                      id={`before-topic-${i}`}
                      aria-expanded={open}
                      aria-controls={`before-panel-${i}`}
                      onClick={() => toggleTopic(i)}
                      className="w-full flex items-center gap-3.5 py-4 text-left cursor-pointer row-press"
                    >
                      <Icon className="w-5 h-5 text-jade-ink shrink-0" strokeWidth={1.9} aria-hidden="true" />
                      <span className="min-w-0 flex-1 text-[1.0625rem] font-bold leading-snug text-ink">{item.title}</span>
                      <ChevronDown className={`w-5 h-5 text-ink-3 shrink-0 transition-transform duration-200 ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
                    </button>
                    {open && (
                      <div id={`before-panel-${i}`} className="pl-[2.125rem] pb-5 -mt-1 space-y-3 text-[1rem] leading-[1.6] text-ink-2">
                        <RichText text={item.text} />
                        {item.link && (
                          <a
                            href={item.link}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 min-h-10 text-ui font-semibold text-jade-ink"
                          >
                            {item.link_label || m.moreInfo}
                            <ExternalLink className="w-4 h-4" aria-hidden="true" />
                          </a>
                        )}
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>}
          </section>
        )}

        {/* Salas o zonas: lista sencilla con su número */}
        <section id="rooms-section" className="mt-12 scroll-mt-20" aria-labelledby="rooms-title">
          <div className="px-5 flex items-baseline justify-between gap-3">
            <h2 id="rooms-title" className="font-serif text-[1.625rem] leading-tight font-medium">
              {m.rooms}
            </h2>
            {onOpenMap && (
              <button
                type="button"
                onClick={onOpenMap}
                className="h-10 -mr-2 px-2 inline-flex items-center gap-1.5 text-ui font-semibold text-jade-ink cursor-pointer rounded-full active:bg-raised"
              >
                <MapIcon className="w-4 h-4" strokeWidth={2} />
                {m.seeMap}
              </button>
            )}
          </div>

          {showFloors && (
            <div className="px-5 mt-3">
              <FloorSwitch floor={floor} onChange={onFloorChange} countPB={countPB} countPA={countPA} />
            </div>
          )}

          <ul className="mt-3 mx-5 border-t border-line md:grid md:grid-cols-2 md:gap-x-6" id="rooms-list">
            {floorRooms.map((room) => {
              const list = piecesByRoom.get(room.room_id) || [];
              return (
                <li key={room.room_id} className="border-b border-line">
                  <button type="button" onClick={() => onSelectRoom(room)} className="w-full flex items-center gap-4 py-3.5 text-left cursor-pointer row-press">
                    <span className="font-serif text-[1.25rem] leading-none text-ink-3 w-8 shrink-0 tabular-nums">{getRoomShortLabel(room)}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[1.0625rem] font-bold leading-snug text-ink">{room.nombre_oficial}</span>
                      <span className="block text-cap text-ink-3 mt-0.5">{u.worksCount(list.length)}</span>
                    </span>
                    <ChevronRight className="w-5 h-5 text-ink-3 shrink-0" aria-hidden="true" />
                  </button>
                </li>
              );
            })}
          </ul>
        </section>

        {/* Sobre el sitio: la presentación larga */}
        {introParagraphs.length > 0 && (
          <section className="mt-12 px-5" aria-labelledby="about-title">
            <h2 id="about-title" className="font-serif text-[1.625rem] leading-tight font-medium">
              {m.aboutTitle}
            </h2>
            <div id="site-intro" className="mt-4 space-y-4">
              {(introMore ? introParagraphs : introParagraphs.slice(0, 1)).map((text, i) => (
                <p key={i} className="text-[1rem] leading-[1.6] text-ink-2 text-pretty">
                  {text}
                </p>
              ))}
            </div>
            {introParagraphs.length > 1 && (
              <button
                type="button"
                id="btn-intro-more"
                aria-expanded={introMore}
                aria-controls="site-intro"
                onClick={() => setIntroMore((v) => !v)}
                className="mt-2 -ml-1 h-10 px-1 text-ui font-semibold text-jade-ink cursor-pointer rounded-lg"
              >
                {introMore ? m.readLess : m.readMore}
              </button>
            )}
          </section>
        )}

        <section className="px-5 mt-12">
          <OfflineTourBanner
            key={bajaTodo ? 'todo' : `ruta-${rutaDescarga?.id ?? ''}`}
            siteId={site.id}
            dataUrls={[site.path, manifest?.rooms_path, manifest?.pieces_path, ...archivosAtlas(site.id)].filter((u): u is string => !!u)}
            pieces={bajaTodo ? pieces : piezasRuta}
            audioPieces={bajaTodo ? audioPieces : audioPieces.filter((p) => idsRuta.has(p.piece_id))}
            routeTitle={bajaTodo ? undefined : rutaDescarga?.name}
            notCachedText={abierto ? pt.descargaAbierto : undefined}
          />
          {mainRoute && piezasRuta.length > 0 && piezasRuta.length < pieces.length && (
            <button type="button" id="btn-download-scope" onClick={() => setDescargaTodo((v) => !v)} className="mt-2 -ml-1 h-10 px-1 text-ui font-semibold text-jade-ink cursor-pointer rounded-lg">
              {descargaTodo ? pt.descargaRuta : pt.descargaTodo}
            </button>
          )}
          {!zones && (
            <button
              type="button"
              id="btn-open-intro"
              onClick={() => setIntroOpen(true)}
              className="mt-3 -ml-1 h-10 px-1 inline-flex items-center gap-1.5 text-ui font-semibold text-jade-ink cursor-pointer rounded-lg"
            >
              <CircleHelp className="w-4 h-4" strokeWidth={2} />
              {strings.intro.openLabel}
            </button>
          )}
        </section>
      </main>

      {!zones && <IntroTour open={introOpen} onClose={() => setIntroOpen(false)} onConfigureRoute={onOpenWizard ?? (() => {})} />}
    </div>
  );
};

export const FloorSwitch: React.FC<{
  floor: 'PB' | 'PA';
  onChange: (f: 'PB' | 'PA') => void;
  countPB?: number;
  countPA?: number;
}> = ({ floor, onChange, countPB, countPA }) => {
  const u = useLanguage().strings.ui;
  const opts: { id: 'PB' | 'PA'; label: string; sub: string; n?: number }[] = [
    { id: 'PB', label: u.floors.PB, sub: u.floors.PBsub, n: countPB },
    { id: 'PA', label: u.floors.PA, sub: u.floors.PAsub, n: countPA },
  ];
  return (
    <div id="floor-switch" role="tablist" aria-label={u.floors.aria} className="grid grid-cols-2 p-1 rounded-2xl bg-surface border border-line">
      {opts.map((o) => {
        const on = floor === o.id;
        return (
          <button
            key={o.id}
            type="button"
            role="tab"
            aria-selected={on}
            id={`floor-${o.id}`}
            onClick={() => onChange(o.id)}
            className={`min-h-12 px-3 rounded-xl text-left cursor-pointer transition-colors ${
              on ? 'bg-raised text-ink shadow-sm' : 'text-ink-3'
            }`}
          >
            <span className="block text-ui font-bold leading-tight">{o.label}</span>
            <span className="block text-[0.75rem] leading-tight mt-0.5">
              {o.sub}
              {o.n ? ` · ${u.roomsCount(o.n)}` : ''}
            </span>
          </button>
        );
      })}
    </div>
  );
};

export default MuseumScreen;
