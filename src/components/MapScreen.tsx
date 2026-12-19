import React, { Suspense, lazy, useMemo, useState } from 'react';
import { MapPin } from 'lucide-react';
import { Room, PieceData, ZoneMap, LiveMapConfig } from '../types';
import { useLanguage } from '../utils/LanguageContext';
import { TopBar } from './ui/TopBar';
import { PassButton } from './ui/HeaderControls';
import { FloorPlan } from './FloorPlan';
import { MuseumPlan } from './MuseumPlan';
import { SitePlanView } from './SitePlanView';
import { getSitePlan } from '../config/sitePlan';
import '../config/plans';
import { FloorSwitch } from './MuseumScreen';
import { ActiveTour } from './RoutesScreen';
import { ErrorBoundary } from './ErrorBoundary';
import type { LiveStop, LiveBuilding } from './LiveMap';
import { getBuildings, outlineCenter, planLang } from '../config/buildings';

// MapLibre pesa bastante: solo se descarga cuando alguien abre el mapa real.
const LiveMap = lazy(() => import('./LiveMap'));
// Piloto de mapas (MNA, Chalcatzingo, Uxmal): apagado por defecto. Se enciende con ?atlas=1 (y se apaga con ?atlas=0).
const AtlasPiloto = lazy(() => import('./atlas/AtlasPiloto').then((m) => ({ default: m.AtlasPiloto })));
const SITIOS_PILOTO_ATLAS = ['mna', 'chalcatzingo', 'uxmal'];
function atlasEncendido(): boolean {
  try {
    const q = new URLSearchParams(window.location.search).get('atlas');
    if (q === '1') window.sessionStorage.setItem('xolotli_atlas', '1');
    if (q === '0') window.sessionStorage.removeItem('xolotli_atlas');
    return window.sessionStorage.getItem('xolotli_atlas') === '1';
  } catch {
    return false;
  }
}

interface MapScreenProps {
  rooms: Room[];
  pieces: PieceData[];
  floor: 'PB' | 'PA';
  onFloorChange: (f: 'PB' | 'PA') => void;
  /** Sitio al aire libre: el plano se arma con las zonas de este mapa y no hay pisos. */
  zoneMap?: ZoneMap;
  hereRoomId?: string | null;
  tour: ActiveTour | null;
  hasPass: boolean;
  onOpenPaywall: () => void;
  onSelectRoom: (room: Room) => void;
  /** Mapa real con la posición de la persona (solo sitios al aire libre que lo tienen). */
  liveMap?: LiveMapConfig;
  onOpenPiece?: (pieceId: string) => void;
  /** Hay plano esquemático (zonas o plano de salas) además del mapa real. */
  hasScheme?: boolean;
  /** Sitio actual: si tiene plano propio (MNA) se usa en lugar de la cuadrícula. */
  siteId?: string;
  herePieceId?: string | null;
  /** Paradas de la ruta principal (la de «Empezar recorrido»): numeran los pines cuando no hay un recorrido en curso. */
  previewRouteIds?: string[];
  /** Abre la parada i de la ruta activa. */
  onOpenStop?: (index: number) => void;
}

/** Pestaña "Mapa": plano esquemático con salas grandes y legibles, "estás aquí" y las paradas del recorrido. */
export const MapScreen: React.FC<MapScreenProps> = ({ rooms, pieces, floor, onFloorChange, zoneMap, hereRoomId, tour, hasPass, onOpenPaywall, onSelectRoom, liveMap, onOpenPiece, hasScheme, siteId, herePieceId, onOpenStop, previewRouteIds }) => {
  const { strings, currentLanguage } = useLanguage();
  const u = strings.ui;
  const lang = planLang(currentLanguage);

  const roomOfPiece = useMemo(() => new Map(pieces.map((p) => [p.piece_id, p.room_id])), [pieces]);
  const worksByRoom = useMemo(() => {
    const m = new Map<string, number>();
    for (const p of pieces) m.set(p.room_id, (m.get(p.room_id) || 0) + 1);
    return m;
  }, [pieces]);
  const stopsByRoom = useMemo(() => {
    const m = new Map<string, number[]>();
    tour?.route.stops.forEach((s, i) => {
      if (i < tour.index) return;
      const rid = s.room_id || roomOfPiece.get(s.piece_id || s.id || '') || '';
      if (!rid) return;
      m.set(rid, [...(m.get(rid) || []), i + 1]);
    });
    return m;
  }, [tour, roomOfPiece]);

  const scheme = hasScheme ?? !!zoneMap;
  const sitePlan = getSitePlan(siteId);
  const hasPlan = !zoneMap && ((siteId || '').toLowerCase() === 'mna' || !!sitePlan);
  // Edificios con plano interior: sus paradas se ven en el plano, no una por una en el mapa real
  const buildingList = useMemo(() => getBuildings(siteId), [siteId]);
  const insideOf = useMemo(() => {
    const out: Record<string, string> = {};
    for (const b of buildingList) {
      const ids = b.pieces === 'plan' ? (sitePlan ? Object.keys(sitePlan.pins) : pieces.map((p) => p.piece_id)) : b.pieces;
      for (const id of ids) if (!out[id]) out[id] = b.id;
    }
    return out;
  }, [buildingList, sitePlan, pieces]);
  const allInside = pieces.length > 0 && pieces.every((p) => insideOf[p.piece_id]);
  // Si hay mapa real (OpenStreetMap) se abre primero; el plano queda en la otra pestaña. Si todas las paradas están dentro de un edificio (MNA), el plano es lo principal.
  const [view, setView] = useState<'live' | 'scheme'>(hasPlan && (allInside || !liveMap) ? 'scheme' : 'live');
  const [focusArea, setFocusArea] = useState<string | null>(null);
  const enterBuilding = (id: string) => {
    const b = buildingList.find((x) => x.id === id);
    setFocusArea(b?.area || null);
    setView('scheme');
    if (typeof window !== 'undefined') window.scrollTo({ top: 0 });
  };
  // Sin esquema (Centro Histórico) solo hay mapa real
  const showLive = !!liveMap && (view === 'live' || !scheme);
  const stopId = (s: { piece_id?: string; id?: string; poi_id?: string }) => s.piece_id || s.id || s.poi_id || '';
  const routeIds = useMemo(() => (tour ? tour.route.stops.map(stopId) : previewRouteIds || []), [tour, previewRouteIds]);
  const liveStops = useMemo<LiveStop[]>(() => {
    const idx = new Map<string, number>(routeIds.map((id, i): [string, number] => [id, i]));
    return pieces
      .filter((p) => !insideOf[p.piece_id] && typeof p.lat === 'number' && typeof p.lng === 'number')
      .map((p) => {
        const i = idx.get(p.piece_id);
        return { id: p.piece_id, title: p.titulo, lat: p.lat as number, lng: p.lng as number, tourNum: i === undefined ? undefined : i + 1, done: tour && i !== undefined ? i < tour.index : false };
      });
  }, [pieces, routeIds, tour, insideOf]);
  const liveBuildings = useMemo<LiveBuilding[]>(() => {
    const idx = new Map<string, number>(routeIds.map((id, i): [string, number] => [id, i]));
    return buildingList.map((b) => {
      const ids = pieces.filter((p) => insideOf[p.piece_id] === b.id).map((p) => p.piece_id);
      const nums = ids.map((id) => idx.get(id)).filter((i): i is number => i !== undefined && (!tour || i >= tour.index)).map((i) => i + 1).sort((a, c) => a - c);
      const stops = pieces.filter((p) => insideOf[p.piece_id] === b.id).sort((a, c) => (a.orden_sugerido || 0) - (c.orden_sugerido || 0)).map((p) => { const i = idx.get(p.piece_id); return { id: p.piece_id, title: p.titulo, num: i === undefined ? p.orden_sugerido : i + 1 }; });
      return { id: b.id, name: b.name[lang], outline: b.outline && b.outline.length >= 3 ? b.outline : [], center: b.outline && b.outline.length >= 3 ? outlineCenter(b.outline) : b.center!, count: ids.length, tourNums: nums, stops, hasPlan: hasPlan && (b.pieces === 'plan' || !!b.area || !sitePlan || b.pieces.some((id) => !!sitePlan.pins[id])) };
    }).filter((b) => b.count > 0);
  }, [buildingList, pieces, insideOf, routeIds, tour, lang, hasPlan, sitePlan]);
  const missingCoords = useMemo(() => pieces.some((p) => !insideOf[p.piece_id] && (typeof p.lat !== 'number' || typeof p.lng !== 'number')), [pieces, insideOf]);
  const currentId = tour ? routeIds[tour.index] : undefined;

  const hereRoom = rooms.find((r) => r.room_id === hereRoomId);
  const countPB = rooms.filter((r) => r.piso === 'PB').length;
  const countPA = rooms.filter((r) => r.piso === 'PA').length;

  // Piloto de mapas: solo si está encendido, el sitio es de la prueba y se puede abrir una ficha. Abrir una ficha pasa por la misma regla de acceso de siempre; nunca reproduce audio.
  const usarAtlas = useMemo(() => atlasEncendido(), []) && !!siteId && SITIOS_PILOTO_ATLAS.includes(siteId.toLowerCase()) && !!onOpenPiece;
  const pedirFicha = (id: string) => {
    if (!pieces.some((p) => p.piece_id === id)) return;
    const coincidencias = routeIds.map((x, i) => (x === id ? i : -1)).filter((i) => i >= 0);
    if (tour && coincidencias.length === 1 && onOpenStop) {
      onOpenStop(coincidencias[0]);
      return;
    }
    onOpenPiece?.(id);
  };

  const vistaActual = (<>
        {liveMap && scheme && (
          <div role="tablist" className="grid grid-cols-2 p-1 rounded-2xl bg-surface border border-line mb-4">
            {([['live', u.map.liveTab], ['scheme', u.map.schemeTab]] as const).map(([id, label]) => (
              <button
                key={id}
                type="button"
                role="tab"
                id={`map-view-${id}`}
                aria-selected={view === id}
                onClick={() => setView(id)}
                className={`min-h-11 rounded-xl text-ui font-bold cursor-pointer transition-colors ${view === id ? 'bg-raised text-ink shadow-sm' : 'text-ink-3'}`}
              >
                {label}
              </button>
            ))}
          </div>
        )}
        {showLive && liveMap && (
          <ErrorBoundary fallback={<p className="text-ui text-ink-2 px-1">{u.map.hint}</p>}>
            <Suspense fallback={<div className="h-[62vh] min-h-[360px] rounded-2xl bg-surface border border-line" />}>
              <LiveMap config={liveMap} stops={liveStops} routeIds={routeIds} currentId={currentId} onOpenStop={(id) => onOpenPiece?.(id)} buildings={liveBuildings} insideOf={insideOf} onEnterBuilding={hasPlan ? enterBuilding : undefined} />
            </Suspense>
            {missingCoords && <p className="mt-3 px-1 text-cap text-ink-3">{u.map.noCoords}</p>}
          </ErrorBoundary>
        )}
        {!showLive && !zoneMap && !sitePlan && countPB > 0 && countPA > 0 && <FloorSwitch floor={floor} onChange={onFloorChange} countPB={countPB} countPA={countPA} />}
        {!zoneMap && !sitePlan && hereRoom && hereRoom.piso !== floor && (
          <button
            type="button"
            onClick={() => onFloorChange(hereRoom.piso)}
            className="mt-3 w-full h-11 rounded-full border border-jade/40 text-ui font-semibold text-jade-ink inline-flex items-center justify-center gap-2 cursor-pointer active:bg-raised"
          >
            <MapPin className="w-4 h-4" />
            {u.map.youAreOn(hereRoom.piso)}
          </button>
        )}
        {!showLive && (<>
        {hasPlan && sitePlan ? (
          <div className="mt-4">
            <SitePlanView focusArea={focusArea} plan={sitePlan} pieces={pieces} floor={floor} onFloorChange={onFloorChange} herePieceId={herePieceId} tour={tour} hasPass={hasPass} onOpenPaywall={onOpenPaywall} onOpenPiece={onOpenPiece} onOpenStop={onOpenStop} />
          </div>
        ) : hasPlan ? (
          <div className="mt-4">
            <MuseumPlan rooms={rooms} pieces={pieces} floor={floor} hereRoomId={hereRoomId} herePieceId={herePieceId} tour={tour} onSelectRoom={onSelectRoom} onOpenPiece={onOpenPiece} onOpenStop={onOpenStop} hasPass={hasPass} onOpenPaywall={onOpenPaywall} />
          </div>
        ) : (<>
        <div className="mt-4">
          <FloorPlan
            rooms={rooms}
            floor={floor}
            zoneMap={zoneMap}
            hereRoomId={hereRoomId}
            stopsByRoom={stopsByRoom}
            worksByRoom={worksByRoom}
            onSelectRoom={onSelectRoom}
          />
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 px-1 text-cap text-ink-3">
          <span className="inline-flex items-center gap-2">
            <span className="w-5 h-5 rounded-full bg-jade text-on-jade flex items-center justify-center">
              <MapPin className="w-3 h-3" strokeWidth={2.5} />
            </span>
            {u.map.youAreHere}
          </span>
          {tour && (
            <span className="inline-flex items-center gap-2">
              <span className="w-5 h-5 rounded-full border-2 border-jade text-jade-ink text-[0.625rem] font-bold flex items-center justify-center">1</span>
              {u.map.tourStop}
            </span>
          )}
        </div>
        </>)}
        {!hasPlan && <p className="mt-3 px-1 text-cap text-ink-3">{u.map.hint}</p>}
        </>)}
  </>);

  return (
    <div className="min-h-dvh bg-bg text-ink pb-tabbar">
      <TopBar title={u.map.title} right={<PassButton hasPass={hasPass} onClick={onOpenPaywall} />} />
      <main className="px-4 pt-4">
        {usarAtlas ? (
          <Suspense fallback={<div className="h-[62vh] min-h-[360px] rounded-2xl bg-surface border border-line" />}>
            <AtlasPiloto
              siteId={siteId as string}
              language={currentLanguage}
              pieceId={currentId || herePieceId}
              baseUrl={import.meta.env.BASE_URL + 'atlas/'}
              onRequestOpen={pedirFicha}
              fallback={vistaActual}
              loading={<div className="h-[62vh] min-h-[360px] rounded-2xl bg-surface border border-line" />}
            />
          </Suspense>
        ) : vistaActual}
      </main>
    </div>
  );
};

export default MapScreen;
