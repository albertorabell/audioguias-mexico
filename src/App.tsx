import { PlanGuide } from './components/PlanGuide';
import { computePlan } from './config/mnaGeo';
import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { QrCode, X } from 'lucide-react';
import { SiteSummary, SiteManifest, SiteRoute, PieceData, SiteLicense, Room } from './types';
import { getSiteLicense, activatePass, revokePass, hasActivePass, isFreeAccess, isFreeSite, setFreeAccess, setFreeSites, setPaySites, setCurrentSite } from './utils/license';
import { fetchAccessMode, readPaymentReturn, redeemPendingSession, refreshPendingPasses, RETRYABLE_ERRORS, capturePromoFromUrl, capturePassFromUrl, redeemCode, fetchAliado, confirmarAporte } from './utils/payments';
import { leerRegresoAporte } from './utils/aporteReglas';
import { aporteTexts } from './i18n/aporte';
import { marcarAportado } from './components/AporteCard';
import { PASS_HOURS, PASS_DAYS } from './config/pass';
import { Home } from './components/Home';
import { MuseumScreen, ContinueInfo, byOrder } from './components/MuseumScreen';
import { RoutesScreen, ActiveTour } from './components/RoutesScreen';
import { MapScreen } from './components/MapScreen';
import { getSitePlan } from './config/sitePlan';
import './config/plans';
import { SearchScreen } from './components/SearchScreen';
import { RoomView } from './components/RoomView';
import { PieceDetail, NextInfo } from './components/PieceDetail';
import { walkingMapsUrl } from './utils/maps';
import { RouteWizard } from './components/RouteWizard';
import { PaywallModal } from './components/PaywallModal';
import { TourCompletionView } from './components/TourCompletionView';
import { OfflineIndicator } from './components/OfflineIndicator';
import { ErrorBoundary } from './components/ErrorBoundary';
import { MiniReproductor } from './components/MiniReproductor';
import { TabBar, DockTab } from './components/ui/TabBar';
import { calculateRouteTimeMinutes } from './utils/routeOptimizer';
import { getAssetUrl, normalizePiece, findPiece } from './utils/urlHelper';
import { withCoordFixes } from './config/coordFixes';
import { leerRuta, rutaDe, canonicaDe } from './utils/rutas';
import { guardarParada, leerRegistro } from './utils/reanudar';
import { slugDeRuta, guardarAliado } from './utils/aliado';
import { slugOperador, rutaOperador, cargarOperador, operadorGuardado, codigoDeEmpresa } from './utils/operador';
import type { Operador, EstadoRegalo } from './components/FranjaOperador';
import { ttsPlayer } from './utils/ttsPlayer';
import { useBackClose } from './utils/useBackClose';
import { useLanguage } from './utils/LanguageContext';
import { isActiveLanguage } from './i18n/languages';
import { localizeSite, localizeRoute } from './i18n/content';
import { getRoomLabel } from './utils/roomLabel';
import { track, setAnalyticsSite, trafficSource, allySource, noteScreen, notePaywall } from './utils/analytics';
import { cachedPremiumText, clearPremiumText, loadPremiumText, mergePremiumText, PremiumTextMap } from './utils/premiumText';
import { resolvePieceAudio } from './utils/audioSource';

/** Con qué se navega dentro de la ficha de una pieza (anterior / siguiente): una sala o un recorrido. */
interface PieceNav {
  kind: 'room' | 'tour';
  ids: string[];
  index: number;
}

/**
 * Pantallas de la app. Se apilan: lo de arriba es lo que se ve y "regresar" quita la de arriba.
 *   home → pestaña del museo (salas · recorridos · mapa · buscar) → sala → pieza
 * Cada pantalla de pieza guarda con qué se navega, así al regresar se ve la pieza que estaba.
 */
type Screen =
  | { kind: 'home' }
  | { kind: 'tab'; tab: DockTab }
  | { kind: 'room'; roomId: string }
  | { kind: 'piece'; nav: PieceNav }
  | { kind: 'wizard' }
  | { kind: 'tourDone' };

const stopId = (s: { piece_id?: string; id?: string; poi_id?: string; file?: string }) => s.piece_id || s.id || s.poi_id || s.file || '';
const roomNumber = (r: Room) => parseInt(String(r.numero_oficial ?? r.room_id.match(/\d+/)?.[0] ?? '0'), 10) || 0;

const EMPTY_ROOMS: Room[] = [];
const EMPTY_PIECES: PieceData[] = [];

export default function App() {
  const { strings: t, currentLanguage, localizePiece, localizeRoom, setSiteKind, setSiteName, setLanguage } = useLanguage();
  const u = t.ui;

  // ---------- Navegación ----------
  // Cada pantalla apilada tiene una entrada en el historial del navegador con su profundidad ({ depth }),
  // así el botón "atrás" del teléfono y el de la app hacen lo mismo y nunca se desfasan.
  const [stack, setStackState] = useState<Screen[]>([{ kind: 'home' }]);
  const stackRef = useRef(stack);
  const setStack = useCallback((next: Screen[]) => {
    stackRef.current = next;
    setStackState(next);
  }, []);
  const screen = stack[stack.length - 1];
  // Conteo anónimo de pantallas vistas (inicio, salas, mapa, ficha...): sirve para saber qué se usa y qué no.
  const screenName = screen.kind === 'tab' ? screen.tab : screen.kind === 'home' ? 'inicio' : screen.kind === 'room' ? 'sala' : screen.kind === 'piece' ? 'ficha' : screen.kind === 'wizard' ? 'asistente' : 'fin_recorrido';
  useEffect(() => {
    track('screen_view', { k: screenName });
    noteScreen(screenName);
  }, [screenName]);
  const scrollMemo = useRef<number[]>([]);
  const prevDepth = useRef(1);
  /** Al regresar varias pantallas de golpe (cambiar de pestaña, ir al inicio) se espera a que el navegador llegue. */
  const rewindRef = useRef<{ depth: number; stack: Screen[] } | null>(null);

  const push = useCallback(
    (s: Screen) => {
      const cur = stackRef.current;
      scrollMemo.current[cur.length - 1] = window.scrollY;
      setStack([...cur, s]);
      try {
        // Si hay una ventana abierta encima (por ejemplo la de una pieza enlazada), su entrada del historial se convierte en la
        // de la nueva pantalla: así "atrás" regresa a la pantalla de abajo de una sola vez
        const overlay = (window.history.state as { overlay?: boolean } | null)?.overlay;
        if (overlay) window.history.replaceState({ depth: cur.length + 1 }, '');
        else window.history.pushState({ depth: cur.length + 1 }, '');
      } catch {
        /* sin historial */
      }
    },
    [setStack]
  );

  /** Cambia la pantalla de arriba sin agregar otra (por ejemplo, del asistente al recorrido). */
  const replaceTop = useCallback(
    (s: Screen, opts: { keepScroll?: boolean } = {}) => {
      setStack([...stackRef.current.slice(0, -1), s]);
      if (!opts.keepScroll) window.scrollTo(0, 0);
    },
    [setStack]
  );

  const goBack = useCallback(() => {
    if (stackRef.current.length > 1) window.history.back();
  }, []);

  /** Regresa a una pantalla de abajo de la pila, quitando también sus entradas del historial. */
  const rewindTo = useCallback(
    (target: Screen[]) => {
      const cur = stackRef.current;
      const steps = cur.length - target.length;
      scrollMemo.current = scrollMemo.current.slice(0, target.length - 1);
      if (steps <= 0) {
        setStack(target);
        window.scrollTo(0, 0);
        return;
      }
      rewindRef.current = { depth: target.length, stack: target };
      window.history.go(-steps);
      // Por si el navegador no avisa (no debería pasar): se aplica igual
      window.setTimeout(() => {
        if (rewindRef.current) {
          const r = rewindRef.current;
          rewindRef.current = null;
          setStack(r.stack);
        }
      }, 600);
    },
    [setStack]
  );

  useEffect(() => {
    // Un QR o enlace con ?c=CODIGO deja guardado el código de descuento para cuando se abra la ventana de pago
    capturePromoFromUrl();
    // Enlace o QR de un hotel (xolotli.com/h/<slug>): se guarda su descuento y la dirección vuelve a la portada
    const aliadoSlug = slugDeRuta(window.location.pathname);
    if (aliadoSlug) {
      try {
        window.history.replaceState(window.history.state, '', `/${window.location.search}${window.location.hash}`);
      } catch {
        /* sin acceso a la dirección */
      }
      void fetchAliado(aliadoSlug).then((a) => {
        if (a) guardarAliado(a);
      });
    }
    track('app_open', { l: currentLanguage, k: trafficSource() });
    if (allySource()) track('ally_visit', { k: allySource() });
    // Visitante nuevo: solo una marca en este navegador (sin identificador); permite ver cuántas personas llegan por primera vez
    try {
      if (!localStorage.getItem('audioguias_visto')) {
        localStorage.setItem('audioguias_visto', '1');
        track('visitor_new', { l: currentLanguage });
      }
    } catch {
      /* sin almacenamiento: no se cuenta como nuevo */
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    try {
      // La app decide a qué altura queda cada pantalla al regresar (el navegador no debe moverla por su cuenta)
      window.history.scrollRestoration = 'manual';
      window.history.replaceState({ depth: 1 }, '');
    } catch {
      /* navegador sin estas opciones */
    }
    const onPop = (e: PopStateEvent) => {
      const depth = Math.max(1, Number((e.state as { depth?: number } | null)?.depth) || 1);
      const rw = rewindRef.current;
      if (rw) {
        if (depth <= rw.depth) {
          rewindRef.current = null;
          setStack(rw.stack);
        }
        return;
      }
      const cur = stackRef.current;
      // Solo se quitan pantallas; "adelante" o cerrar una ventana encima no cambian la pila
      if (depth < cur.length) setStack(cur.slice(0, depth));
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, [setStack]);

  // Al entrar a una pantalla se empieza arriba; al regresar se vuelve a donde estabas
  useLayoutEffect(() => {
    const depth = stack.length;
    if (depth > prevDepth.current) window.scrollTo(0, 0);
    else if (depth < prevDepth.current) window.scrollTo(0, scrollMemo.current[depth - 1] || 0);
    prevDepth.current = depth;
  }, [stack]);

  const [focusSearch, setFocusSearch] = useState(false);
  const goTab = useCallback(
    (tab: DockTab) => {
      const cur = stackRef.current;
      const top = cur[cur.length - 1];
      if (top.kind === 'tab' && top.tab === tab) return;
      if (tab === 'teclado') setFocusSearch(true);
      const target: Screen[] = [cur[0], { kind: 'tab', tab }];
      if (cur.length <= 2) {
        scrollMemo.current = scrollMemo.current.slice(0, 1);
        setStack(target);
        window.scrollTo(0, 0);
      } else {
        rewindTo(target);
      }
    },
    [rewindTo, setStack]
  );

  const [paywallOpen, setPaywallOpen] = useState(false);
  const openPaywall = useCallback(() => {
    track('paywall_open');
    notePaywall();
    setPaywallOpen(true);
  }, []);
  // Pase combinado elegido en la portada: la ventana de compra lo muestra primero
  const [paywallCombo, setPaywallCombo] = useState<string | null>(null);
  const closePaywall = useCallback(() => {
    setPaywallOpen(false);
    setPaywallCombo(null);
  }, []);
  // La ventana de pago se cierra también con el botón "atrás" del teléfono
  useBackClose(paywallOpen, closePaywall);

  // ---------- Datos ----------
  const [rawSites, setSites] = useState<SiteSummary[]>([]);
  const [selectedSite, setSelectedSite] = useState<SiteSummary | null>(null);
  const [rawManifest, setManifest] = useState<SiteManifest | null>(null);
  /** Salas y piezas del sitio abierto cuando no es el MNA (Teotihuacán las carga al entrar). Con el MNA queda en null. */
  const [siteData, setSiteData] = useState<{ siteId: string; rooms: Room[]; pieces: PieceData[] } | null>(null);
  const [isLoadingSites, setIsLoadingSites] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const paymentCheckedRef = useRef(false);
  const [paymentNotice, setPaymentNotice] = useState<{ kind: 'info' | 'success' | 'error'; text: string; /** Sitio del pase recién comprado: el aviso ofrece activar el segundo teléfono. */ paseDe?: string } | null>(null);
  const [currentLicense, setCurrentLicense] = useState<SiteLicense | null>(null);
  const [licenseVersion, setLicenseVersion] = useState(0);

  // Un pase comprado empieza con el primer audio de pago: al abrir la app y al volver a ella se actualiza su vencimiento real
  useEffect(() => {
    const refresh = () => {
      refreshPendingPasses().then((changed) => {
        if (changed) setLicenseVersion((v) => v + 1);
      });
    };
    refresh();
    const onVisible = () => {
      if (document.visibilityState === 'visible') refresh();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, []);
  const [floor, setFloor] = useState<'PB' | 'PA'>('PB');
  /** Última pieza vista (para "sigue donde te quedaste" y "estás aquí" en el plano). */
  const [lastNav, setLastNav] = useState<PieceNav | null>(null);
  const [tour, setTour] = useState<ActiveTour | null>(null);
  const [doneRoute, setDoneRoute] = useState<SiteRoute | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const selectingRef = useRef(false);

  // Con cobro solo en algunos sitios, los demás se enseñan como gratis (en la portada y en su pantalla)
  const sites = useMemo(
    () => rawSites.map((s) => localizeSite(!isFreeAccess() && isFreeSite(s.id) ? { ...s, access: 'free' as const } : s, currentLanguage)),
    [rawSites, currentLanguage, licenseVersion]
  );
  const activeRawRooms = siteData && siteData.siteId === selectedSite?.id ? siteData.rooms : EMPTY_ROOMS;
  const activeRawPieces = siteData && siteData.siteId === selectedSite?.id ? siteData.pieces : EMPTY_PIECES;
  const rooms = useMemo(() => activeRawRooms.map((r) => localizeRoom(r)), [activeRawRooms, localizeRoom]);
  // Los textos de pago llegan aparte, solo con pase (ver utils/premiumText.ts)
  const [privateText, setPrivateText] = useState<PremiumTextMap | null>(null);
  const [textState, setTextState] = useState<'none' | 'loading' | 'ok' | 'error'>('none');
  const [textReload, setTextReload] = useState(0);
  const fullPieces = useMemo(() => withCoordFixes(mergePremiumText(activeRawPieces, privateText)), [activeRawPieces, privateText]);
  const pieces = useMemo(() => fullPieces.map((p) => localizePiece(p)), [fullPieces, localizePiece]);
  const manifest = useMemo(() => {
    if (!rawManifest) return null;
    const known = new Set(activeRawPieces.map((p) => p.piece_id));
    const routes = rawManifest.routes?.map((r) => {
      const local = localizeRoute(r, currentLanguage);
      // Solo las paradas que existen en pieces.json (una parada que ya no existe no debe trabar el recorrido)
      return known.size ? { ...local, stops: local.stops.filter((s) => known.has(stopId(s))) } : local;
    });
    return { ...rawManifest, routes };
  }, [rawManifest, activeRawPieces, currentLanguage]);
  const site = useMemo(() => (selectedSite ? localizeSite(selectedSite, currentLanguage) : null), [selectedSite, currentLanguage]);
  const siteNames = useMemo(() => Object.fromEntries(sites.map((s) => [s.id.toLowerCase(), s.name])), [sites]);

  useEffect(() => {
    (async () => {
      setIsLoadingSites(true);
      try {
        const res = await fetch(getAssetUrl('data/sites.json'));
        if (!res.ok) throw new Error(`Error ${res.status}`);
        const list: SiteSummary[] = await res.json();
        // Los sitios marcados como gratis en la hoja no piden pase
        setFreeSites(list.filter((s) => s.access === 'free').map((s) => s.id), list.filter((s) => s.access === 'code').map((s) => s.id));
        setSites(list);
        setLicenseVersion((v) => v + 1);
      } catch (err) {
        console.error('Error fetching sites:', err);
        setErrorMessage(t.app.sitesLoadError);
      } finally {
        setIsLoadingSites(false);
      }
    })();
  }, []);

  // Regreso de la página de pago de Stripe (o un pago pendiente): se confirma y se activa el pase
  useEffect(() => {
    if (paymentCheckedRef.current) return;
    paymentCheckedRef.current = true;
    // Segundo teléfono: el QR o enlace del pase trae el código y se activa solo
    const passCode = capturePassFromUrl();
    if (passCode) {
      setPaymentNotice({ kind: 'info', text: t.paywall.notice.confirming });
      redeemCode(passCode, '').then((r) => {
        if (r.ok) {
          setLicenseVersion((v) => v + 1);
          setPaymentNotice({ kind: 'success', text: t.paywall.notice.codeOk });
        } else {
          setPaymentNotice({ kind: 'error', text: t.paywall.errors[r.error] });
        }
      });
      return;
    }
    // Regreso de «Paga lo que valió»: se agradece (no hay pase que activar)
    const aporte = leerRegresoAporte(window.location.search);
    if (aporte) {
      window.history.replaceState(window.history.state, '', `${window.location.pathname}${aporte.resto}${window.location.hash}`);
      const x = aporteTexts(currentLanguage);
      if (aporte.estado === 'cancelado') setPaymentNotice({ kind: 'info', text: x.cancelado });
      else if (aporte.sesion) {
        const sitio = leerRuta(window.location.pathname)?.sitio;
        void confirmarAporte(aporte.sesion).then((r) => {
          if (!r.ok) return;
          if (sitio) marcarAportado(sitio);
          setPaymentNotice({ kind: 'success', text: x.gracias });
        });
      }
      return;
    }
    const returned = readPaymentReturn();
    if (returned?.status === 'cancelled') {
      setPaymentNotice({ kind: 'info', text: t.paywall.notice.cancelled });
      return;
    }
    if (returned) setPaymentNotice({ kind: 'info', text: t.paywall.notice.confirming });
    (async () => {
      const result = await redeemPendingSession(returned?.status === 'paid' ? returned.sessionId : undefined);
      if (!result) {
        setPaymentNotice(null);
        return;
      }
      if (result.ok) {
        setLicenseVersion((v) => v + 1);
        const days = Math.round((result.data.expires_at - Date.now()) / 86400000) || PASS_DAYS;
        setPaymentNotice({ kind: 'success', text: t.paywall.notice.success(days), paseDe: result.data.code ? result.data.site_id : undefined });
      } else if (returned || !RETRYABLE_ERRORS.includes(result.error)) {
        setPaymentNotice({ kind: 'error', text: t.paywall.errors[result.error] });
      } else {
        setPaymentNotice(null);
      }
    })();
  }, []);

  // Modo de pruebas: se pregunta al servidor si todo es gratis. Sin respuesta (sin internet) se deja como estaba.
  useEffect(() => {
    let alive = true;
    void fetchAccessMode().then((modo) => {
      if (!alive || !modo) return;
      // Con todo gratis, la lista de sitios de pago no aplica: se deja la que había para no pintar dos veces
      const otraLista = !modo.free && setPaySites(modo.paySites);
      if (modo.free !== isFreeAccess()) setFreeAccess(modo.free);
      else if (!otraLista) return;
      setLicenseVersion((v) => v + 1);
    });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    setCurrentLicense(selectedSite ? getSiteLicense(selectedSite.id) : null);
  }, [selectedSite, licenseVersion]);
  useEffect(() => {
    setAnalyticsSite(selectedSite?.id);
  }, [selectedSite]);
  // El sitio abierto: en un sitio gratis no se muestra nada del pase (botón «Pase», «Probar gratis», «Desbloquear»)
  setCurrentSite(selectedSite?.id);
  const hasPass = selectedSite ? hasActivePass(selectedSite.id) : false;

  // Con pase: se piden los textos de pago del idioma (primero lo guardado, para que aparezcan al instante). Sin pase: se borran.
  const passToken = useMemo(() => (selectedSite ? getSiteLicense(selectedSite.id)?.token : undefined), [selectedSite, licenseVersion]);
  const siteIdForText = selectedSite?.id;
  useEffect(() => {
    if (!siteIdForText) {
      // Pantalla de inicio: todavía no hay museo elegido. No se borra nada (la copia guardada sirve al abrir el museo).
      setPrivateText(null);
      setTextState('none');
      return;
    }
    if (!hasPass) {
      setPrivateText(null);
      setTextState('none');
      void clearPremiumText(siteIdForText);
      return;
    }
    if (!passToken) {
      setTextState('error'); // pase de prueba sin clave del servidor: no hay de dónde traer los textos
      return;
    }
    let alive = true;
    setTextState('loading');
    (async () => {
      const cached = await cachedPremiumText(currentLanguage, siteIdForText);
      if (alive && cached) {
        setPrivateText(cached);
        setTextState('ok');
      }
      const r = await loadPremiumText(currentLanguage, passToken, siteIdForText);
      if (!alive) return;
      if (r.status === 'ok') {
        setPrivateText(r.map);
        setTextState('ok');
      } else if (r.status === 'denied') {
        // El servidor ya no reconoce esta clave (venció o se canceló por un reembolso)
        revokePass(siteIdForText);
        setCurrentLicense(null);
        setPrivateText(null);
        setTextState('none');
        setLicenseVersion((v) => v + 1);
      } else if (!cached) {
        setTextState('error');
      }
    })();
    return () => {
      alive = false;
    };
  }, [siteIdForText, hasPass, passToken, currentLanguage, textReload]);

  // ---------- Derivados ----------
  const piecesByRoom = useMemo(() => {
    const m = new Map<string, PieceData[]>();
    for (const p of pieces) m.set(p.room_id, [...(m.get(p.room_id) || []), p]);
    for (const list of m.values()) list.sort(byOrder);
    return m;
  }, [pieces]);
  const roomById = useMemo(() => new Map(rooms.map((r) => [r.room_id, r])), [rooms]);
  /** Orden de visita: planta baja y luego planta alta, por número. Solo salas con obras. */
  const roomOrder = useMemo(
    () =>
      [...rooms]
        .filter((r) => (piecesByRoom.get(r.room_id) || []).length > 0)
        .sort((a, b) => (a.piso === b.piso ? roomNumber(a) - roomNumber(b) : a.piso === 'PB' ? -1 : 1)),
    [rooms, piecesByRoom]
  );
  const pieceIndex = useMemo(() => new Map(pieces.map((p) => [p.piece_id, p])), [pieces]);
  const pieceById = useCallback((id: string): PieceData | undefined => pieceIndex.get(id) || findPiece(pieces, id), [pieceIndex, pieces]);

  /** El recorrido en curso, con los textos en el idioma elegido (si es uno de los armados del museo). */
  const tourRoute: SiteRoute | null = useMemo(
    () => (tour ? manifest?.routes?.find((r) => r.id === tour.route.id) || tour.route : null),
    [tour, manifest]
  );
  const activeTour: ActiveTour | null = tour && tourRoute ? { route: tourRoute, index: tour.index } : null;

  const nav = screen.kind === 'piece' ? screen.nav : lastNav;
  const currentPieceId = nav ? nav.ids[nav.index] : null;
  const currentPiece = currentPieceId ? pieceById(currentPieceId) || null : null;
  const currentRoom = currentPiece ? roomById.get(currentPiece.room_id) || null : null;
  const roomTitle = (r: Room) => `${getRoomLabel(r)} · ${r.nombre_oficial}`;

  /** Muestra otra pieza: en la misma pantalla si ya se está en una pieza, o abriendo la pantalla de pieza. */
  const showPiece = useCallback(
    (next: PieceNav, how: 'auto' | 'replace' | 'push' = 'auto') => {
      setLastNav(next);
      const top = stackRef.current[stackRef.current.length - 1];
      if (how === 'push') push({ kind: 'piece', nav: next });
      else if (top.kind === 'piece' || how === 'replace') replaceTop({ kind: 'piece', nav: next });
      else push({ kind: 'piece', nav: next });
    },
    [push, replaceTop]
  );

  const roomNavFor = useCallback(
    (pieceId: string): PieceNav | null => {
      const p = pieceById(pieceId);
      if (!p) return null;
      const ids = (piecesByRoom.get(p.room_id) || [p]).map((x) => x.piece_id);
      return { kind: 'room', ids, index: Math.max(0, ids.indexOf(p.piece_id)) };
    },
    [pieceById, piecesByRoom]
  );

  // ---------- Acciones ----------
  /** Se tocó un paquete en la portada: se abre el primer sitio que incluye y, si hay cobro, su compra con ese paquete al frente. */
  const handleSelectCombo = async (comboId: string, sitios: string[] | 'todos') => {
    const activos = rawSites.filter((s) => s.status !== 'coming_soon' && (s.status === 'active' || !s.status));
    const elegido = sitios === 'todos' ? activos[0] : activos.find((s) => sitios.includes(s.id.toLowerCase()));
    if (!elegido) return;
    await handleSelectSite(elegido);
    // Con acceso gratis no hay nada que comprar: se llega a los sitios y listo
    if (!isFreeAccess() && !isFreeSite(elegido.id) && !hasActivePass(elegido.id)) {
      setPaywallCombo(comboId);
      openPaywall();
    }
  };

  /** Botón del aviso «Pago confirmado»: abre la ventana del pase, donde está el QR para el segundo teléfono. */
  const mostrarSegundoTelefono = async (paseDe: string) => {
    setPaymentNotice(null);
    const conPase = (id: string) => !!getSiteLicense(id)?.code;
    if (!selectedSite || !conPase(selectedSite.id)) {
      const sitio = rawSites.find((s) => s.id.toLowerCase() === paseDe.toLowerCase()) || rawSites.find((s) => s.status !== 'coming_soon' && conPase(s.id));
      if (!sitio) return;
      await handleSelectSite(sitio);
    }
    setPaywallOpen(true);
  };

  const handleSelectSite = async (s: SiteSummary) => {
    if (s.status === 'coming_soon' || selectingRef.current) return;
    selectingRef.current = true;
    setErrorMessage(null);
    ttsPlayer.stop();
    try {
      const res = await fetch(getAssetUrl(s.path));
      if (!res.ok) throw new Error(`Error ${res.status}`);
      const data: SiteManifest = await res.json();
      // Sitios con sus propios datos (Teotihuacán): sus zonas y piezas se cargan al entrar
      let extra: { siteId: string; rooms: Room[]; pieces: PieceData[] } | null = null;
      if (data.rooms_path && data.pieces_path) {
        const [roomsRes, piecesRes] = await Promise.all([fetch(getAssetUrl(data.rooms_path)), fetch(getAssetUrl(data.pieces_path))]);
        if (!roomsRes.ok || !piecesRes.ok) throw new Error(`Error ${roomsRes.status}/${piecesRes.status}`);
        const roomList: Room[] = await roomsRes.json();
        const pieceList: PieceData[] = await piecesRes.json();
        extra = { siteId: s.id, rooms: [...roomList].sort((a, b) => roomNumber(a) - roomNumber(b)), pieces: pieceList.map((p) => normalizePiece(p)) };
      }
      if (selectedSite?.id !== s.id) {
        // Otro sitio: no se arrastra el recorrido ni la última pieza del anterior
        setTour(null);
        setLastNav(null);
        setFloor('PB');
      }
      setSiteData(extra);
      setSelectedSite(s);
      setManifest(data);
      push({ kind: 'tab', tab: 'salas' });
    } catch (err) {
      console.error('Error loading site manifest:', err);
      setErrorMessage(t.app.siteLoadError);
    } finally {
      selectingRef.current = false;
    }
  };

  // Enlace directo a un sitio: /sitio/mna, /sitio/mna/<parada> (direcciones reales) o el formato viejo ?sitio=MNA (lo siguen usando las páginas de guía y los QR ya impresos).
  // Se abre una sola vez al cargar; la marca vieja se quita de la dirección.
  const enlaceDirectoUsado = useRef(false);
  const paradaPedida = useRef('');
  const enlaceAbriendo = useRef(false);
  // Empresa que da la guía a sus pasajeros (xolotli.com/con/<empresa>): su logo sale en la pantalla del sitio
  const [operador, setOperador] = useState<Operador | null>(() => operadorGuardado());
  // Mientras se abre la página de una empresa no se enseña la portada general (sería lo primero que vería)
  // Pase de regalo que trae el enlace de la empresa: lo activa el pasajero con un botón (abrir la página no lo gasta)
  const [pasoRegalo, setPasoRegalo] = useState<EstadoRegalo>({ paso: 'listo' });
  const [abriendoEmpresa, setAbriendoEmpresa] = useState(() => !!slugOperador(window.location.pathname));
  // Mapa de páginas de guía (data/guias.json): solo se pide si la visita llega por una dirección /sitio/… (la ve Google)
  const [mapaGuias, setMapaGuias] = useState<{ sitios?: Record<string, string>; paradas?: Record<string, string> } | null>(null);
  useEffect(() => {
    if (!leerRuta(window.location.pathname)) return;
    fetch(getAssetUrl('data/guias.json'))
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => {
        if (j && typeof j === 'object' && j.sitios) setMapaGuias(j);
      })
      .catch(() => {});
  }, []);
  useEffect(() => {
    if (enlaceDirectoUsado.current || rawSites.length === 0) return;
    enlaceDirectoUsado.current = true;
    const url = new URL(window.location.href);
    const ruta = leerRuta(url.pathname);
    const pedido = ruta?.sitio || url.searchParams.get('sitio');
    // El idioma del enlace vale con o sin sitio (las portadas /en/, /fr/… abren la app con /?idioma=en) y queda guardado
    const idioma = url.searchParams.get('idioma');
    if (isActiveLanguage(idioma)) setLanguage(idioma);
    if (idioma !== null || pedido) {
      url.searchParams.delete('sitio');
      url.searchParams.delete('idioma');
      window.history.replaceState(window.history.state, '', url);
    }
    const empresa = slugOperador(url.pathname);
    if (empresa) {
      enlaceAbriendo.current = true;
      void (async () => {
        const op = await cargarOperador(empresa, codigoDeEmpresa(url.search));
        const suSitio = op && rawSites.find((s) => s.id.toLowerCase() === op.sitio.toLowerCase() && s.status !== 'coming_soon');
        if (op && suSitio) {
          setOperador(op);
          await handleSelectSite(suSitio);
        } else {
          window.history.replaceState(window.history.state, '', '/');
        }
        enlaceAbriendo.current = false;
        setAbriendoEmpresa(false);
      })();
      return;
    }
    if (!pedido) return;
    const sitio = rawSites.find((s) => s.id.toLowerCase() === pedido.toLowerCase() && s.status !== 'coming_soon');
    if (sitio) {
      paradaPedida.current = ruta?.parada || '';
      enlaceAbriendo.current = true;
      void handleSelectSite(sitio).finally(() => {
        enlaceAbriendo.current = false;
      });
    } else if (ruta) {
      // Sitio que no existe o aún no se publica: se queda en el inicio, con la dirección limpia
      window.history.replaceState(window.history.state, '', '/');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rawSites]);

  // Si el enlace traía una parada (/sitio/mna/<parada>), se abre en cuanto los datos del sitio estén cargados
  useEffect(() => {
    const id = paradaPedida.current;
    if (!id || !selectedSite || !siteData || siteData.siteId !== selectedSite.id) return;
    paradaPedida.current = '';
    // Si venía en un recorrido (la página se recargó, por ejemplo al abrir la cámara), se sigue en ese recorrido
    const reg = leerRegistro();
    if (reg && reg.r && reg.p === id && reg.s.toLowerCase() === selectedSite.id.toLowerCase()) {
      const ruta = manifest?.routes?.find((r) => r.id === reg.r);
      const i = ruta ? ruta.stops.findIndex((st) => stopId(st) === id) : -1;
      if (ruta && i >= 0) {
        openTourStop(ruta, i);
        return;
      }
    }
    const next = roomNavFor(id);
    if (next) showPiece(next);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [siteData, selectedSite]);

  const operadorDelSitio = operador && selectedSite && operador.sitio.toLowerCase() === selectedSite.id.toLowerCase() ? operador : null;

  // Se ofrece solo si trae código y este teléfono no tiene ya la guía completa (por un pase o porque hoy es gratis)
  const regalo: EstadoRegalo | null = !operadorDelSitio?.codigo ? null : pasoRegalo.paso === 'activado' ? pasoRegalo : hasPass ? null : pasoRegalo;
  const activarRegalo = useCallback(() => {
    if (!operadorDelSitio?.codigo) return;
    setPasoRegalo({ paso: 'activando' });
    void redeemCode(operadorDelSitio.codigo, operadorDelSitio.sitio).then((r) => {
      if (r.ok) setLicenseVersion((v) => v + 1);
      setPasoRegalo(r.ok ? { paso: 'activado' } : { paso: 'error', error: r.error });
    });
  }, [operadorDelSitio]);
  // Con un pase de regalo por activar, los candados llevan al botón de la empresa y no a la ventana de compra
  const regaloPendiente = !!regalo && (regalo.paso === 'listo' || regalo.paso === 'activando');
  const pedirPase = useCallback(() => {
    if (!regaloPendiente) return openPaywall();
    goTab('salas');
    window.scrollTo({ top: 0 });
  }, [regaloPendiente, openPaywall, goTab]);

  // La dirección de la barra sigue a la pantalla: inicio = /, un sitio = /sitio/<sitio>, una parada = /sitio/<sitio>/<parada>.
  // Cada pantalla apilada tiene su entrada en el historial, así "atrás" también regresa a la dirección anterior.
  // La etiqueta canónica va con la misma dirección, para que Google sepa cuál es la «oficial» de cada página.
  useEffect(() => {
    // Hasta que el catálogo carga (y mientras se abre un enlace directo) no se toca la dirección: ahí viene la del enlace
    if (rawSites.length === 0 || enlaceAbriendo.current) return;
    const pieza = screen.kind === 'piece' ? screen.nav.ids[screen.nav.index] || '' : '';
    if (pieza && selectedSite) guardarParada(selectedSite.id, screen.kind === 'piece' && screen.nav.kind === 'tour' ? tour?.route.id || '' : '', pieza);
    const oficial = screen.kind === 'home' || !selectedSite ? '/' : rutaDe(selectedSite.id, pieza);
    // Con el logo de una empresa, la pantalla del sitio conserva su dirección: así se puede compartir o recargar
    const ruta = !pieza && oficial !== '/' && operadorDelSitio ? rutaOperador(operadorDelSitio.slug) : oficial;
    if (window.location.pathname !== ruta) {
      try {
        // El código de la empresa solo acompaña a su página: ahí sirve para compartirla; en las demás direcciones estorba
        const params = new URLSearchParams(window.location.search);
        if (operadorDelSitio?.codigo && ruta === rutaOperador(operadorDelSitio.slug)) params.set('pase', operadorDelSitio.codigo);
        else params.delete('pase');
        const busqueda = params.toString();
        window.history.replaceState(window.history.state, '', `${ruta}${busqueda ? `?${busqueda}` : ''}${window.location.hash}`);
      } catch {
        /* sin historial */
      }
    }
    const canonica = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (canonica) canonica.href = canonicaDe(oficial, mapaGuias);
    // Las pantallas de la app no compiten en Google con las guías (que son las que deben salir en los resultados)
    let robots = document.querySelector<HTMLMetaElement>('meta[name="robots"]');
    if (!robots) {
      robots = document.createElement('meta');
      robots.name = 'robots';
      document.head.appendChild(robots);
    }
    robots.content = ruta === '/' ? 'index, follow' : 'noindex, follow';
  }, [screen, selectedSite, rawSites, mapaGuias, operadorDelSitio]);

  /** Abre una pieza dentro de su sala (anterior / siguiente recorren la sala). */
  const openPieceInRoom = useCallback(
    (pieceId: string) => {
      const next = roomNavFor(pieceId);
      if (!next) {
        setErrorMessage(t.app.pieceNotFound);
        return;
      }
      showPiece(next);
    },
    [roomNavFor, showPiece, t]
  );

  /** Abre una pieza enlazada desde un texto: encima de la pantalla actual, para poder volver con "atrás" a donde se leía. */
  const openLinkedPiece = useCallback(
    (pieceId: string) => {
      const next = roomNavFor(pieceId);
      if (!next) {
        setErrorMessage(t.app.pieceNotFound);
        return;
      }
      showPiece(next, 'push');
    },
    [roomNavFor, showPiece, t]
  );

  /** Abre la parada i de un recorrido. */
  const openTourStop = useCallback(
    (route: SiteRoute, i: number, how: 'auto' | 'replace' = 'auto') => {
      setTour({ route, index: i });
      // En qué parada de la ruta va la gente (para ver dónde se quedan): nombre de la ruta + número de parada
      track('route_stop', { p: String(route.id || '').toLowerCase().replace(/[^a-z0-9_]/g, '_').slice(0, 60), k: String(i + 1) });
      showPiece({ kind: 'tour', ids: route.stops.map(stopId), index: i }, how);
    },
    [showPiece]
  );

  const startRoute = (route: SiteRoute) => {
    if (!route.stops?.length) return;
    const top = stackRef.current[stackRef.current.length - 1];
    setDoneRoute(null);
    track('route_start', { p: String(route.id || '').toLowerCase().replace(/[^a-z0-9_]/g, '_').slice(0, 60) });
    openTourStop(route, 0, top.kind === 'wizard' ? 'replace' : 'auto');
  };

  const nextRoomAfter = (roomId: string): Room | null => {
    const i = roomOrder.findIndex((r) => r.room_id === roomId);
    return i >= 0 && i + 1 < roomOrder.length ? roomOrder[i + 1] : null;
  };

  const goNext = () => {
    if (!nav) return;
    if (nav.index + 1 < nav.ids.length) {
      showPiece({ ...nav, index: nav.index + 1 });
      if (nav.kind === 'tour' && tour) setTour({ ...tour, index: nav.index + 1 });
      return;
    }
    if (nav.kind === 'room' && currentPiece) {
      const nr = nextRoomAfter(currentPiece.room_id);
      const first = nr ? (piecesByRoom.get(nr.room_id) || [])[0] : null;
      const next = first ? roomNavFor(first.piece_id) : null;
      if (!nr || !next) return;
      // Si abajo estaba la sala anterior, se cambia por la nueva (al regresar se ve la sala en la que estás)
      const cur = stackRef.current;
      const below = cur[cur.length - 2];
      setLastNav(next);
      if (below?.kind === 'room' && below.roomId === currentPiece.room_id) {
        setStack([...cur.slice(0, -2), { kind: 'room', roomId: nr.room_id }, { kind: 'piece', nav: next }]);
        window.scrollTo(0, 0);
      } else {
        replaceTop({ kind: 'piece', nav: next });
      }
      return;
    }
    if (nav.kind === 'tour' && tourRoute) {
      ttsPlayer.stop();
      track('tour_done');
      setDoneRoute(tourRoute);
      endTour();
      replaceTop({ kind: 'tourDone' });
    }
  };

  const goPrev = () => {
    if (!nav || nav.index === 0) return;
    showPiece({ ...nav, index: nav.index - 1 });
    if (nav.kind === 'tour' && tour) setTour({ ...tour, index: nav.index - 1 });
  };

  /** Termina el recorrido; si la última pieza vista era del recorrido, se sigue navegando por su sala. */
  const endTour = () => {
    setTour(null);
    if (lastNav?.kind === 'tour') {
      const id = lastNav.ids[lastNav.index];
      const rn = id ? roomNavFor(id) : null;
      setLastNav(rn);
    }
  };

  const openRoom = (room: Room) => push({ kind: 'room', roomId: room.room_id });

  const nextInfo: NextInfo | null = useMemo(() => {
    if (!nav || !currentPiece) return null;
    const total = nav.ids.length;
    if (nav.index + 1 < total) {
      const np = pieceById(nav.ids[nav.index + 1]);
      if (!np) return null;
      const nr = roomById.get(np.room_id);
      return {
        kind: 'piece',
        eyebrow: nav.kind === 'tour' ? u.piece.nextStop(nav.index + 2, total) : u.piece.nextOf(nav.index + 2, total),
        title: np.titulo,
        detail: nav.kind === 'tour' && nr ? roomTitle(nr) : np.frase_gancho,
        imageFilename: np.image_filename,
        pieceId: np.piece_id,
        howTo: np.como_llegar && np.como_llegar_desde === currentPiece.piece_id ? np.como_llegar : '',
        mapsUrl: walkingMapsUrl(np),
      };
    }
    if (nav.kind === 'tour') return { kind: 'finish', eyebrow: u.piece.lastStop, title: u.piece.finishTour };
    const nr = nextRoomAfter(currentPiece.room_id);
    if (!nr) return null;
    const first = (piecesByRoom.get(nr.room_id) || [])[0];
    return {
      kind: 'room',
      eyebrow: u.piece.nextRoom,
      title: roomTitle(nr),
      detail: u.worksCount((piecesByRoom.get(nr.room_id) || []).length),
      imageFilename: first?.image_filename,
      pieceId: first?.piece_id,
    };
  }, [nav, currentPiece, pieceById, roomById, piecesByRoom, roomOrder, u]);

  // Primera parada de un recorrido: cómo llegar a ella (el texto solo vale si está escrito "desde la entrada", es decir, sin parada de origen)
  const arrival = useMemo(() => {
    if (!nav || nav.kind !== 'tour' || nav.index !== 0 || !currentPiece) return null;
    const text = currentPiece.como_llegar && !currentPiece.como_llegar_desde ? currentPiece.como_llegar : '';
    const mapsUrl = walkingMapsUrl(currentPiece);
    return text || mapsUrl ? { text, mapsUrl } : null;
  }, [nav, currentPiece]);

  // «Cómo llegar» con mini-mapa (solo el MNA, que tiene plano propio)
  const planGeo = useMemo(
    () => ((selectedSite?.id || '').toLowerCase() === 'mna' ? computePlan(pieces, new Map(rooms.map((r) => [r.room_id, roomNumber(r)]))) : null),
    [selectedSite?.id, pieces, rooms]
  );
  const renderGuide = useCallback(
    (kind: 'arrive' | 'next', toId: string) => {
      if (!planGeo || !nav || !currentPiece) return null;
      let fromId: string | null;
      if (kind === 'arrive') {
        if (nav.index > 0) fromId = nav.ids[nav.index - 1];
        else if (nav.kind === 'tour') fromId = null;
        else return null;
      } else fromId = currentPiece.piece_id;
      return <PlanGuide id={kind === 'arrive' ? 'guide-arrive' : 'guide-next'} kind={kind} geo={planGeo} rooms={rooms} fromId={fromId} toId={toId} />;
    },
    [planGeo, nav, currentPiece, rooms]
  );

  const continueInfo: ContinueInfo | null = useMemo(() => {
    if (activeTour) {
      const p = pieceById(stopId(activeTour.route.stops[activeTour.index] || {}));
      return {
        eyebrow: u.museum.yourTour,
        title: activeTour.route.name,
        detail: u.routes.progress(activeTour.index + 1, activeTour.route.stops.length) + (p ? ` · ${p.titulo}` : ''),
        imageFilename: p?.image_filename,
        pieceId: p?.piece_id,
        onContinue: () => openTourStop(activeTour.route, activeTour.index),
      };
    }
    if (lastNav && currentPiece) {
      return {
        eyebrow: u.museum.continueWhere,
        title: currentPiece.titulo,
        detail: currentRoom ? roomTitle(currentRoom) : '',
        imageFilename: currentPiece.image_filename,
        pieceId: currentPiece.piece_id,
        onContinue: () => showPiece(lastNav),
      };
    }
    return null;
  }, [activeTour, lastNav, currentPiece, currentRoom, pieceById, openTourStop, showPiece, u]);

  // Muestra gratis para la ventana de pago: el guion corto de la primera parada gratis que tenga MP3 en este idioma
  const paywallSample = useMemo(() => {
    if (!selectedSite) return null;
    for (const p of pieces) {
      if (!p.is_free) continue;
      const a = resolvePieceAudio(p, currentLanguage, 'expres', selectedSite.id);
      if (a && !a.premium) return { url: a.url, title: p.title || p.piece_id || '' };
    }
    return null;
  }, [pieces, currentLanguage, selectedSite]);
  const offlineAudioPieces = useMemo(() => (hasPass ? pieces : pieces.filter((p) => p.is_free)), [pieces, hasPass]);

  const activeTab: DockTab | null = useMemo(() => {
    for (let i = stack.length - 1; i >= 0; i--) {
      const s = stack[i];
      if (s.kind === 'tab') return s.tab;
    }
    return null;
  }, [stack]);
  const showTabBar = !!selectedSite && (screen.kind === 'tab' || screen.kind === 'room');

  const handleSimulatePurchase = () => {
    if (!selectedSite) return;
    setCurrentLicense(activatePass(selectedSite.id, PASS_HOURS));
  };
  const handleRevokePass = () => {
    if (!selectedSite) return;
    revokePass(selectedSite.id);
    setCurrentLicense(null);
  };

  // ---------- Pantallas ----------
  /** Foto de la tarjeta del museo en el inicio (siempre del MNA, aunque se haya abierto otro sitio). */
  // La portada sale de sites.json (cover_piece_id): el inicio ya no descarga las piezas del museo, se cargan al entrar.
  const homeCover = useMemo(() => {
    const main = rawSites.find((s) => s.status !== 'coming_soon');
    const id = main?.cover_piece_id;
    return id ? ({ piece_id: id, image_filename: main?.cover_image || `${id}.webp` } as PieceData) : null;
  }, [rawSites]);
  const isZones = manifest?.layout === 'zones';
  // En Teotihuacán la interfaz habla de zonas y paradas; en el inicio y en el museo, de salas y obras
  const siteWords = isZones && screen.kind !== 'home';
  useLayoutEffect(() => {
    setSiteKind(siteWords ? 'site' : 'museum');
  }, [siteWords, setSiteKind]);
  // Los sitios que salen solos de la hoja CONTROL (todos menos el MNA y Teotihuacán) muestran su propio nombre en la barra
  const ownName = isZones && selectedSite && selectedSite.id !== 'TEOTIHUACAN' ? site?.name || selectedSite.name : null;
  useLayoutEffect(() => {
    setSiteName(ownName);
  }, [ownName, setSiteName]);
  /** Sin plano (zone_map) no hay pestaña ni botón de mapa. */
  // Mapa en vivo marcado "solo_prueba": solo aparece abriendo la app con ?preview
  const verPrevia = typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('preview');
  const liveMap = manifest?.live_map && (!manifest.live_map.solo_prueba || verPrevia) ? manifest.live_map : undefined;
  // Ruta principal del sitio (la marcada en el Sheet o la más corta): numera los pines del mapa antes de empezar un recorrido
  const previewRouteIds = useMemo(() => {
    const rs = manifest?.routes || [];
    const mins = (r: { estimated_minutes?: number }) => (typeof r.estimated_minutes === 'number' ? r.estimated_minutes : 9999);
    const main = rs.find((r) => (r as { principal?: boolean }).principal) || [...rs].sort((a, b) => mins(a) - mins(b))[0];
    return (main?.stops || []).map((st) => String(st.piece_id || st.id || st.poi_id || ''));
  }, [manifest]);
  // Al entrar a un sitio se baja su mapa sin internet en segundo plano (queda guardado; ver vite.config.ts). No con «ahorro de datos».
  const mapaPmtiles = liveMap?.pmtiles;
  useEffect(() => {
    if (!mapaPmtiles || typeof window === 'undefined') return;
    const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    if (conn?.saveData) return;
    const t = window.setTimeout(() => { fetch(new URL(mapaPmtiles.replace(/^\.?\/*/, '/'), window.location.origin).href).catch(() => {}); }, 4000);
    return () => window.clearTimeout(t);
  }, [mapaPmtiles]);
  const hasMap = !isZones || !!manifest?.zone_map || !!liveMap;
  let content: React.ReactNode = null;
  if (abriendoEmpresa && screen.kind === 'home' && !errorMessage) {
    content = (
      <div className="min-h-dvh grid place-items-center" aria-busy="true">
        <img src={getAssetUrl('icon.svg')} alt="Xolotli" width={96} height={96} className="animate-pulse" />
      </div>
    );
  } else if (screen.kind === 'home' || !site) {
    const mna = rawSites.find((s) => s.status !== 'coming_soon');
    content = (
      <Home
        sites={sites}
        onSelectSite={handleSelectSite}
        onSelectCombo={handleSelectCombo}
        onSelectPiece={(s, pieceId) => {
          paradaPedida.current = pieceId;
          void handleSelectSite(s);
        }}
        isLoading={isLoadingSites}
        stats={{ rooms: mna?.total_stops || 0, works: mna?.highlights_count || 0, free: 0 }}
        coverPiece={homeCover}
      />
    );
  } else if (screen.kind === 'tab') {
    if (screen.tab === 'salas') {
      content = (
        <MuseumScreen
          site={site}
          manifest={manifest}
          rooms={rooms}
          pieces={pieces}
          hasPass={hasPass}
          floor={floor}
          onFloorChange={setFloor}
          continueInfo={continueInfo}
          audioPieces={offlineAudioPieces}
          onBack={goBack}
          onOpenPaywall={pedirPase}
          onOpenPiece={openPieceInRoom}
          onSelectRoom={openRoom}
          onStartRoute={startRoute}
          onOpenWizard={isZones ? undefined : () => push({ kind: 'wizard' })}
          onOpenMap={hasMap ? () => goTab('mapa') : undefined}
          onOpenRoutes={() => goTab('recorridos')}
          zones={isZones}
          operador={operadorDelSitio}
          regalo={regalo}
          onActivarRegalo={activarRegalo}
        />
      );
    } else if (screen.tab === 'recorridos') {
      content = (
        <RoutesScreen
          routes={manifest?.routes || []}
          tour={activeTour}
          pieces={pieces}
          rooms={rooms}
          hasPass={hasPass}
          onOpenPaywall={pedirPase}
          onContinueTour={() => activeTour && openTourStop(activeTour.route, activeTour.index)}
          onOpenStop={(i) => activeTour && openTourStop(activeTour.route, i)}
          onStartRoute={startRoute}
          onEndTour={endTour}
          onOpenWizard={isZones ? undefined : () => push({ kind: 'wizard' })}
        />
      );
    } else if (screen.tab === 'mapa') {
      content = (
        <MapScreen
          rooms={rooms}
          pieces={pieces}
          floor={floor}
          onFloorChange={setFloor}
          zoneMap={isZones ? manifest?.zone_map : undefined}
          hereRoomId={currentPiece?.room_id || null}
          tour={activeTour}
          hasPass={hasPass}
          onOpenPaywall={pedirPase}
          onSelectRoom={openRoom}
          liveMap={liveMap}
          hasScheme={!isZones || !!manifest?.zone_map || !!getSitePlan(selectedSite?.id)}
          onOpenPiece={openPieceInRoom}
          siteId={selectedSite?.id}
          herePieceId={currentPiece?.piece_id || null}
          onOpenStop={(i) => activeTour && openTourStop(activeTour.route, i)}
          previewRouteIds={previewRouteIds}
        />
      );
    } else {
      content = (
        <SearchScreen
          pieces={pieces}
          rooms={rooms}
          hasPass={hasPass}
          query={searchQuery}
          onQueryChange={setSearchQuery}
          autoFocus={focusSearch}
          onFocused={() => setFocusSearch(false)}
          onSelectPiece={openPieceInRoom}
          onSelectRoom={openRoom}
        />
      );
    }
  } else if (screen.kind === 'room') {
    const room = roomById.get(screen.roomId);
    const below = stack[stack.length - 2];
    content = room ? (
      <RoomView
        room={room}
        pieces={piecesByRoom.get(room.room_id) || []}
        hasPass={hasPass}
        currentPieceId={currentPiece?.room_id === room.room_id ? currentPiece.piece_id : null}
        onBack={goBack}
        backLabel={below?.kind === 'tab' ? tabLabel(below.tab, u) : undefined}
        onOpenPaywall={pedirPase}
        onSelectPiece={openPieceInRoom}
      />
    ) : null;
  } else if (screen.kind === 'wizard') {
    content = (
      <RouteWizard
        manifest={manifest!}
        rooms={rooms}
        pieces={pieces}
        onBack={goBack}
        onStartRoute={startRoute}
      />
    );
  } else if (screen.kind === 'tourDone') {
    const route = doneRoute;
    content = (
      <TourCompletionView
        routeName={route?.name || t.app.defaultRouteName}
        totalStops={route?.stops.length || 0}
        estimatedMinutes={route ? route.estimated_minutes || calculateRouteTimeMinutes(route.stops) : 0}
        stops={route?.stops || []}
        onExploreRooms={() => goTab('salas')}
        onChooseRoute={() => goTab('recorridos')}
        onGoHome={() => rewindTo([{ kind: 'home' }])}
        onRepeatTour={route ? () => openTourStop(route, 0, 'replace') : undefined}
      />
    );
  } else if (screen.kind === 'piece') {
    if (currentPiece && nav) {
      const inTour = nav.kind === 'tour' && !!tourRoute;
      const siblings = inTour ? piecesByRoom.get(currentPiece.room_id) || [] : [];
      const below = stack[stack.length - 2];
      content = (
        <PieceDetail
          key="piece"
          piece={currentPiece}
          siteId={selectedSite?.id}
          onPassStarted={() => {
            if (selectedSite) setCurrentLicense(getSiteLicense(selectedSite.id));
            setLicenseVersion((v) => v + 1);
          }}
          hasPass={hasPass}
          textState={textState}
          onRetryText={() => setTextReload((v) => v + 1)}
          onOpenPaywall={pedirPase}
          onBack={goBack}
          onOpenSearch={() => goTab('teclado')}
          onOpenMap={hasMap ? () => goTab('mapa') : undefined}
          contextTitle={inTour && tourRoute ? tourRoute.name : currentRoom ? roomTitle(currentRoom) : site.name}
          positionLabel={inTour ? u.piece.stopPosition(nav.index + 1, nav.ids.length) : u.piece.position(nav.index + 1, nav.ids.length)}
          onContextClick={() => {
            if (inTour) goTab('recorridos');
            else if (currentRoom) {
              // Si se llegó desde esa misma sala, se regresa a ella en vez de abrirla otra vez
              if (below?.kind === 'room' && below.roomId === currentRoom.room_id) goBack();
              else openRoom(currentRoom);
            }
          }}
          onPrev={nav.index > 0 ? goPrev : undefined}
          onNext={nextInfo ? goNext : undefined}
          next={nextInfo}
          arrival={arrival}
          renderGuide={renderGuide}
          siblings={siblings}
          onSelectSibling={(id) => {
            const next = roomNavFor(id);
            if (next) showPiece(next, 'replace');
          }}
          resolvePiece={(id) => pieceIndex.get(id)}
          onOpenLinkedPiece={openLinkedPiece}
        />
      );
    } else {
      content = (
        <div className="min-h-dvh flex flex-col items-center justify-center gap-4 p-10 text-center">
          <p className="text-[1.0625rem] font-semibold">{t.app.pieceNotFound}</p>
          <button type="button" onClick={() => goTab('salas')} className="btn-secondary">
            {t.app.backToRooms}
          </button>
        </div>
      );
    }
  }

  return (
    <ErrorBoundary>
      <div className="min-h-dvh w-full bg-bg text-ink sm:bg-[radial-gradient(circle_at_50%_0%,var(--c-raised),var(--c-bg)_60%)]">
        <OfflineIndicator />
        <div className="relative w-full max-w-[var(--app-w)] mx-auto min-h-dvh bg-bg sm:border-x sm:border-line">
          {(paymentNotice || errorMessage) && (
            <div className="fixed top-[calc(env(safe-area-inset-top,0px)+0.5rem)] inset-x-0 z-[60] px-3 pointer-events-none">
              {paymentNotice && (
                <div
                  role="status"
                  data-testid="payment-notice"
                  className={`pointer-events-auto max-w-[calc(var(--app-w)-24px)] mx-auto mb-2 p-3.5 pr-1.5 rounded-2xl border flex items-start gap-3 shadow-2xl shadow-black/40 bg-raised animate-fadeIn ${
                    paymentNotice.kind === 'success' ? 'border-jade/60' : paymentNotice.kind === 'error' ? 'border-tezontle/60' : 'border-line-strong'
                  }`}
                >
                  <div className="flex-1 pt-0.5">
                    <p className="text-ui font-semibold text-ink">{paymentNotice.text}</p>
                    {paymentNotice.paseDe && (
                      <button
                        id="btn-segundo-telefono"
                        type="button"
                        onClick={() => void mostrarSegundoTelefono(paymentNotice.paseDe!)}
                        className="mt-2.5 min-h-11 px-4 rounded-full inline-flex items-center gap-2 text-ui font-semibold border border-line-strong text-ink cursor-pointer active:bg-surface"
                      >
                        <QrCode className="w-4 h-4 shrink-0" />
                        <span>{t.paywall.notice.segundo}</span>
                      </button>
                    )}
                  </div>
                  <button type="button" onClick={() => setPaymentNotice(null)} aria-label={t.app.dismissAria} className="btn-icon -my-2 text-ink-3 shrink-0">
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}
              {errorMessage && (
                <div className="pointer-events-auto max-w-[calc(var(--app-w)-24px)] mx-auto p-3.5 pr-1.5 rounded-2xl border border-tezontle/60 bg-raised flex items-start gap-3 shadow-2xl shadow-black/40 animate-fadeIn">
                  <span className="flex-1 text-ui font-semibold text-ink pt-0.5">{errorMessage}</span>
                  <button type="button" onClick={() => setErrorMessage(null)} aria-label={t.app.dismissAria} className="btn-icon -my-2 text-ink-3 shrink-0">
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          )}

          {content}

          {showTabBar && <MiniReproductor onOpenPiece={openPieceInRoom} />}
          {showTabBar && <TabBar activeTab={activeTab} onSelectTab={goTab} tourActive={!!tour} showMap={hasMap} />}

          {selectedSite && manifest && (
            <PaywallModal
              key={selectedSite.id}
              isOpen={paywallOpen}
              onClose={closePaywall}
              siteName={site?.name || selectedSite.name}
              siteId={selectedSite.id}
              passPriceMxn={selectedSite.pass_price_mxn ?? manifest.pass_price_mxn}
              passPriceUsd={selectedSite.pass_price_usd ?? manifest.pass_price_usd}
              access={selectedSite.access}
              hasPass={hasPass}
              passSite={currentLicense?.site_id}
              siteNames={siteNames}
              passExpiresAt={currentLicense?.expires_at}
              passPending={currentLicense?.activated === false}
              passDays={currentLicense?.days}
              passCode={currentLicense?.code}
              onPassChanged={() => setCurrentLicense(getSiteLicense(selectedSite.id))}
              onSimulatePurchase={handleSimulatePurchase}
              onRevokePass={handleRevokePass}
              sample={paywallSample}
              featuredCombo={paywallCombo}
            />
          )}
        </div>
      </div>
    </ErrorBoundary>
  );
}

function tabLabel(tab: DockTab, u: { tabs: { museum: string; routes: string; map: string; search: string } }): string {
  return tab === 'salas' ? u.tabs.museum : tab === 'recorridos' ? u.tabs.routes : tab === 'mapa' ? u.tabs.map : u.tabs.search;
}
