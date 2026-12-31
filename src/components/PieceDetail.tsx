import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, Check, ChevronDown, ChevronRight, CircleHelp, Lock, Maximize2, Search, X, AudioLines, Smartphone, Flag, Footprints, Map as MapIcon } from 'lucide-react';
import { Piece, PieceData, SpecItem, PieceSpecsObject } from '../types';
import { PieceImage } from './PieceImage';
import { ImageZoomModal } from './ImageZoomModal';
import { ttsPlayer, TTSState } from '../utils/ttsPlayer';
import { getAssetUrl } from '../utils/urlHelper';
import { useLanguage } from '../utils/LanguageContext';
import { scriptLanguage } from '../i18n/content';
import { resolvePieceAudio } from '../utils/audioSource';
import { startPassOnRead } from '../utils/payments';
import { useBackClose } from '../utils/useBackClose';
import { TopBar } from './ui/TopBar';
import { PassButton } from './ui/HeaderControls';
import { PieceDock } from './PieceDock';
import { PieceTour, pieceTourSeen, markPieceTourSeen } from './PieceTour';
import { guardarPosicion, olvidarPosicion, posicionPara } from '../utils/reanudar';
import { TextSizeControl } from './ui/TextSizeControl';
import { TextoIluminado } from './TextoIluminado';
import { LinkedText } from './LinkedText';
import { PiecePeek } from './PiecePeek';
import { ReviewCard, anotarParadaOida, paradasOidas, tocaResenaParcial } from './ReviewCard';
import { AporteCard } from './AporteCard';
import { APORTE_TRAS } from '../utils/aporteReglas';
import { getAnalyticsSite } from '../utils/analytics';
import { PieceFeedback } from './PieceFeedback';
import { aDigitos } from '../utils/numerosPantalla.js';
import { portadaTexts } from '../i18n/portada';
import { consumeKeepAudio, keepAudioOnLeave } from '../utils/audioKeep';
import { marcarVisitada } from '../utils/visitadas';
import { autorDeFoto, enlaceLicencia } from '../utils/licenciaFoto';
import { track, noteAudio, setAudioProbe, noteFirstAudio, noteAudioPiece } from '../utils/analytics';

setAudioProbe(() => ttsPlayer.getState().isPlaying);

export interface NextInfo {
  kind: 'piece' | 'room' | 'finish';
  eyebrow: string;
  title: string;
  detail?: string;
  imageFilename?: string;
  pieceId?: string;
  /** Cómo caminar desde la parada actual hasta esta (texto del Sheet; vacío si no se conoce desde aquí). */
  howTo?: string;
  /** Enlace para abrir el camino a pie en el mapa del teléfono (solo si la parada tiene coordenadas). */
  mapsUrl?: string;
}

/** Cómo llegar a una parada: texto a pie y botón al mapa. Sin ninguno de los dos no se muestra. */
function HowToGet({ title, text, mapsUrl, id }: { title: string; text?: string; mapsUrl?: string; id: string }) {
  const { strings } = useLanguage();
  const u = (strings as any).ui;
  if (!text && !mapsUrl) return null;
  return (
    <div id={id} className="mt-4 rounded-2xl bg-raised border border-line p-4">
      <p className="flex items-center gap-2 text-cap font-semibold text-jade-ink">
        <Footprints className="w-4 h-4" strokeWidth={2.25} />
        {title}
      </p>
      {text && <p className="mt-2 text-ui leading-relaxed text-ink">{text.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')}</p>}
      {mapsUrl && (
        <a href={mapsUrl} target="_blank" rel="noopener noreferrer" className="btn-secondary w-full mt-3">
          {u.piece.mapsBtn}
        </a>
      )}
    </div>
  );
}

interface PieceDetailProps {
  piece: Piece;
  /** Sitio de la pieza: decide con qué pase se pide el MP3 de pago. Si falta se asume el MNA. */
  siteId?: string;
  /** El pase acababa de empezar al abrir a leer una parada de pago: hay que releerlo. */
  onPassStarted?: () => void;
  hasPass: boolean;
  /** Estado de los textos de pago: cargando, listos o con error (sin pase no se piden). */
  textState?: 'none' | 'loading' | 'ok' | 'error';
  onRetryText?: () => void;
  onOpenPaywall: () => void;
  onBack: () => void;
  onOpenSearch: () => void;
  /** Si el sitio tiene mapa: abre el mapa SIN detener el audio. */
  onOpenMap?: () => void;
  /** Dónde está la persona: "Sala 06 · Mexica" o el nombre del recorrido. */
  contextTitle: string;
  /** "3 de 11" o "Parada 3 de 8". */
  positionLabel: string;
  onContextClick?: () => void;
  onPrev?: () => void;
  onNext?: () => void;
  next?: NextInfo | null;
  /** Primera parada del recorrido: cómo llegar a ella antes de empezar. */
  arrival?: { text?: string; mapsUrl?: string } | null;
  /** Tarjeta «cómo llegar» con mini-mapa (solo sitios con plano propio): hasta esta pieza o hasta la siguiente. */
  renderGuide?: (kind: 'arrive' | 'next', toId: string) => React.ReactNode;
  /** Otras piezas de la misma sala (se muestran solo dentro de un recorrido). */
  siblings?: PieceData[];
  onSelectSibling?: (pieceId: string) => void;
  /** Busca otra pieza por su id exacto (para los enlaces dentro de los textos). */
  resolvePiece?: (pieceId: string) => PieceData | undefined;
  /** Abre una pieza enlazada en su propia pantalla (con "atrás" se vuelve a esta). */
  onOpenLinkedPiece?: (pieceId: string) => void;
}

type Mode = 'expres' | 'inmersion';
const MODE_KEY = 'audioguias_modo';
const readMode = (): Mode => {
  try {
    return localStorage.getItem(MODE_KEY) === 'inmersion' ? 'inmersion' : 'expres';
  } catch {
    return 'expres';
  }
};

const LABEL_RE = /^\s*(mito|realidad|myth|reality|mythe|réalité|mit|rzeczywistość)\s*:\s*/i;
const stripLabel = (s: string) => s.replace(LABEL_RE, '');

const REANUDAR: Record<string, (t: string) => string> = {
  es: (t) => `Continuar desde ${t}`,
  en: (t) => `Resume from ${t}`,
  fr: (t) => `Reprendre à ${t}`,
  pl: (t) => `Wznów od ${t}`,
  de: (t) => `Weiter ab ${t}`,
  pt: (t) => `Continuar de ${t}`,
  it: (t) => `Riprendi da ${t}`,
  ja: (t) => `${t}から再開`,
};

const fmtClock = (sec: number) => {
  const s = Math.max(0, Math.round(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

/**
 * Ficha de una pieza, pensada como la cédula de un museo: foto, título, la explicación (corta o completa,
 * lo que se lee es lo que se escucha), qué buscar en la vitrina, mito y realidad, ficha técnica y qué sigue.
 */
export const PieceDetail: React.FC<PieceDetailProps> = ({
  piece,
  siteId,
  onPassStarted,
  hasPass,
  textState = 'none',
  onRetryText,
  onOpenPaywall,
  onBack,
  onOpenSearch,
  onOpenMap,
  contextTitle,
  positionLabel,
  onContextClick,
  onPrev,
  onNext,
  next,
  arrival,
  renderGuide,
  siblings = [] as PieceData[],
  onSelectSibling,
  resolvePiece,
  onOpenLinkedPiece,
}) => {
  const { strings, currentLanguage } = useLanguage();
  const tp = strings.piece;
  const u = strings.ui;

  const [mode, setModeState] = useState<Mode>(readMode);
  const [tts, setTts] = useState<TTSState>(ttsPlayer.getState());
  const [finished, setFinished] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [zoomOpen, setZoomOpen] = useState(false);
  // La guía de esta pantalla se abre sola la primera vez que se abre una obra
  // La guía de uso ya no se abre sola (no debe estorbar el primer audio): la primera vez solo se ofrece con un aviso pequeño
  const [tourOpen, setTourOpen] = useState(false);
  const [tourHint, setTourHint] = useState<boolean>(() => !pieceTourSeen());
  // "Atrás" del teléfono cierra la foto ampliada en vez de salir de la pieza
  useBackClose(zoomOpen, () => setZoomOpen(false));
  const [found, setFound] = useState<Record<number, boolean>>({});
  // Pieza que se está viendo en la ventanita (enlace dentro del texto); null = cerrada
  const [peekId, setPeekId] = useState<string | null>(null);

  const pieceId = piece.piece_id || piece.id || '';
  const titulo = piece.titulo || piece.title || tp.defaultTitle;
  const fraseGancho = piece.frase_gancho || '';
  const puente = piece.puente_narrativo || '';
  // Sin pase la pieza no trae el guion: solo el adelanto público. Con pase, los textos llegan del servidor.
  const textMissing = !piece.guion_corto && !piece.summary_30s;
  const guionCorto = piece.guion_corto || piece.summary_30s || piece.avance || fraseGancho || strings.player.defaultPieceSummary;
  const guionLargo = piece.guion_largo || piece.audioguide?.audio_script || guionCorto;
  const imageFilename = piece.image_filename || piece.identification?.hero_image || '';
  const isFree = piece.is_free !== undefined ? piece.is_free : !piece.is_premium;
  const locked = !isFree && !hasPass;
  // Abrir a leer una parada de pago también cuenta como empezar el pase, igual que escucharla (lo dicen la compra y los términos)
  useEffect(() => {
    if (isFree || !hasPass || textMissing || !siteId) return;
    let vivo = true;
    startPassOnRead(siteId).then((changed) => {
      if (vivo && changed) onPassStarted?.();
    });
    return () => {
      vivo = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pieceId, isFree, hasPass, textMissing, siteId]);
  const readLang = scriptLanguage(piece, currentLanguage);
  // Números en cifras SOLO para mostrar (el texto de voz y los MP3 siguen con los números en letras)
  const pant = (t: string): string => (readLang === 'es' ? aDigitos(t) : t);
  const pantEs = (t: string): string => (currentLanguage === 'es' ? aDigitos(t) : t);

  const audio = useMemo(
    () => ({
      expres: resolvePieceAudio(piece, currentLanguage, 'expres', siteId),
      inmersion: resolvePieceAudio(piece, currentLanguage, 'inmersion', siteId),
    }),
    [piece, currentLanguage, hasPass, siteId]
  );
  const seconds = {
    expres: audio.expres?.seconds || ttsPlayer.calculateDuration(guionCorto),
    inmersion: audio.inmersion?.seconds || ttsPlayer.calculateDuration(guionLargo),
  };
  const durationLabel = (s: number) => (s < 60 ? u.seconds(s) : u.minutes(Math.max(1, Math.round(s / 60))));
  const sameText = guionLargo.trim() === guionCorto.trim();
  // «Hay más»: solo si la versión larga existe y es otra (la misma condición que tenía el interruptor)
  const canExpand = !sameText;
  const extraLabel = durationLabel(Math.max(30, seconds.inmersion - seconds.expres));
  // Los enlaces solo se ofrecen cuando el texto completo está aquí (con pase) y la pieza enlazada existe
  const linksOn = !textMissing && !!resolvePiece;
  const canOpenLink = (id: string) => id !== pieceId && !!resolvePiece?.(id);

  // Para contar cada error de audio una sola vez (el aviso se repite en cada cambio de estado)
  const lastErrorTracked = useRef('');
  // Estado del audio de ESTA pieza
  useEffect(() => {
    const unsubscribe = ttsPlayer.subscribe((_, state) => {
      setTts(state);
      if (state.errorMessage) {
        setErrorMessage(state.errorMessage);
        if (lastErrorTracked.current !== state.errorMessage) track('audio_error', { p: pieceId, l: currentLanguage });
        lastErrorTracked.current = state.errorMessage;
      } else lastErrorTracked.current = '';
    });
    return () => {
      unsubscribe();
    };
  }, []);

  // Al cambiar de pieza (o salir) se detiene el audio y se vuelve arriba
  useEffect(() => {
    setFinished(false);
    setErrorMessage(null);
    setFound({});
    setPeekId(null);
    track('piece_view', { p: pieceId, l: currentLanguage });
    return () => {
      // Al ir al mapa el audio sigue sonando (con el mini reproductor); en cualquier otro caso se detiene
      if (!consumeKeepAudio()) ttsPlayer.stop();
      // Cuánto alcanzó a sonar el audio de esta ficha (por tramos de 25 %), sin guardar nada del teléfono
      const h = heard.current;
      if (h.started) {
        const q = h.max >= 0.97 ? 100 : h.max >= 0.75 ? 75 : h.max >= 0.5 ? 50 : 25;
        track('audio_stop', { p: pieceId, l: currentLanguage, k: String(q) });
        noteAudio(h.max);
      }
      heard.current = { started: false, max: 0 };
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pieceId]);

  // Lo más lejos que llegó el audio de esta ficha (0 a 1); solo vive en memoria
  const heard = useRef({ started: false, max: 0 });
  const isThis = !finished && tts.pieceId === pieceId && (tts.isPlaying || tts.isPaused);
  const isPlaying = isThis && tts.isPlaying;
  if (isThis && tts.duration > 0) heard.current.max = Math.max(heard.current.max, tts.currentTime / tts.duration);
  const started = isThis;
  // Guardar el segundo del audio (cada ~3 s) para poder continuar si la página se recarga
  useEffect(() => {
    if (isThis && tts.isHtmlAudio) guardarPosicion(pieceId, mode, tts.currentTime);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [Math.floor(tts.currentTime / 3), isThis, tts.isPaused]);
  // Opinión a media visita: después de 4 paradas escuchadas en este sitio aparece al final de la ficha (nunca bloquea)
  const [pedirResena, setPedirResena] = useState(() => tocaResenaParcial(getAnalyticsSite() || ''));
  useEffect(() => {
    if (!isPlaying) return;
    const site = getAnalyticsSite() || '';
    anotarParadaOida(site, pieceId);
    if (!pedirResena && tocaResenaParcial(site)) setPedirResena(true);
  }, [isPlaying, pieceId, pedirResena]);

  // Quien ya logró escuchar no necesita el aviso de la guía de uso (sigue disponible en el botón de ayuda)
  useEffect(() => {
    if (isPlaying && tourHint) {
      setTourHint(false);
      markPieceTourSeen();
    }
  }, [isPlaying, tourHint]);
  const reanudarEn = !isThis && !finished && audio[mode] ? posicionPara(pieceId, mode, seconds[mode]) : 0;
  const timeLabel = started ? `${fmtClock(tts.currentTime)} / ${fmtClock(tts.duration)}` : durationLabel(seconds[mode]);

  // Tras cambiar de versión, el audio de la nueva arranca solo
  const playAfterMode = useRef(false);
  const setMode = (m: Mode) => {
    if (m === mode) return;
    // Si estaba sonando, la otra versión arranca sola: cambiar de versión no debe dejar a la persona en silencio
    if (isPlaying) playAfterMode.current = true;
    if (isThis) ttsPlayer.stop();
    setFinished(false);
    setModeState(m);
    try {
      localStorage.setItem(MODE_KEY, m);
    } catch {
      /* sin almacenamiento */
    }
  };

  // «Escuchar la versión completa» al terminar la corta: cambia de versión y arranca sola
  const playFull = () => {
    playAfterMode.current = true;
    setFinished(false);
    setMode('inmersion');
  };
  useEffect(() => {
    if (playAfterMode.current) {
      playAfterMode.current = false;
      togglePlay(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode]);

  /** `fresh` = arrancar desde el principio aunque el estado del audio anterior aún no se haya limpiado (cambio de versión). */
  const togglePlay = (fresh = false, startAt = 0) => {
    if (locked) {
      track('paywall_block', { p: pieceId, l: currentLanguage });
      onOpenPaywall();
      return;
    }
    if (!fresh && isPlaying) {
      ttsPlayer.pause();
      return;
    }
    // Con pase pero sin texto (cargando o sin internet): solo suena si hay un MP3; la voz del teléfono no debe leer el adelanto
    if (textMissing && !audio[mode]) {
      setErrorMessage(textState === 'loading' ? u.piece.textLoading : u.piece.textError);
      return;
    }
    if (!fresh && isThis && tts.isPaused) {
      ttsPlayer.resume();
      return;
    }
    setErrorMessage(null);
    setFinished(false);
    ttsPlayer.clearErrorMessage();
    // Si no se pudo leer (sin voz, error) no cuenta como escuchada
    const onEnd = () => {
      if (!ttsPlayer.getState().errorMessage) {
        setFinished(true);
        heard.current.max = 1;
        olvidarPosicion(pieceId);
        track('audio_end', { p: pieceId, l: currentLanguage, m: mode === 'expres' ? 'corto' : 'largo' });
        if (isFree) track('free_end', { p: pieceId, l: currentLanguage });
      }
    };
    heard.current.started = true;
    // Solo cuenta como escuchada cuando el audio de verdad empieza a sonar (tocar el botón no basta: la red o la voz pueden fallar)
    const kind = audio[mode]?.url ? 'mp3' : 'voz';
    let contado = false;
    let off: (() => void) | null = null;
    const stop = () => {
      if (off) off();
      else contado = true;
    };
    off = ttsPlayer.subscribe((playing, st) => {
      if (contado || !playing || st.pieceId !== pieceId || st.errorMessage) return;
      contado = true;
      stop();
      noteFirstAudio();
      noteAudioPiece(pieceId);
      marcarVisitada(pieceId);
      track('audio_play', { p: pieceId, l: currentLanguage, m: mode === 'expres' ? 'corto' : 'largo', k: kind });
    });
    if (contado) off();
    // Si no llegó a sonar en 20 s se deja de esperar (queda como intento sin contar)
    window.setTimeout(() => stop(), 20000);
    ttsPlayer.play(mode === 'expres' ? guionCorto : guionLargo, titulo, onEnd, {
      roomName: contextTitle,
      artworkUrl: imageFilename ? getAssetUrl(`images/pieces/${imageFilename}`) : undefined,
      pieceId,
      mode,
      audioUrl: audio[mode]?.url,
      lang: readLang,
      ...(startAt > 0 ? { startAt } : {}),
    });
  };

  // Pantalla bloqueada y audífonos: «parada anterior / siguiente» (la pieza nueva empieza sola cuando está lista)
  useEffect(() => {
    ttsPlayer.setTrackHandlers({ previous: onPrev || null, next: onNext || null });
    return () => ttsPlayer.setTrackHandlers({});
  }, [onPrev, onNext]);

  useEffect(() => {
    if (locked) {
      ttsPlayer.consumeAutoplayRequest(); // sin pase no se arranca nada solo
      return;
    }
    if (textMissing && !audio[mode]) return; // espera a que llegue el texto
    if (ttsPlayer.consumeAutoplayRequest()) togglePlay();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pieceId, locked, textMissing]);

  const retos: string[] = useMemo(() => {
    if (piece.retos_observacion?.length) return piece.retos_observacion.filter(Boolean);
    if (piece.observation_challenges?.length)
      return piece.observation_challenges.map((oc) => (oc.titulo ? `${oc.titulo}: ${oc.descripcion}` : oc.descripcion));
    return [];
  }, [piece.retos_observacion, piece.observation_challenges]);
  const foundCount = Object.values(found).filter(Boolean).length;

  const specs = useMemo<[string, string][]>(() => {
    if (piece.especificaciones && typeof piece.especificaciones === 'object') {
      const entries = Object.entries(piece.especificaciones)
        .filter(([k, v]) => k && v !== undefined && v !== null && String(v).trim() !== '')
        .map(([k, v]) => [k, String(v)] as [string, string]);
      if (entries.length) return entries;
    }
    if (Array.isArray(piece.specs)) return (piece.specs as SpecItem[]).filter((s) => s.label && s.value).map((s) => [s.label, s.value]);
    if (piece.specs) {
      const o = piece.specs as PieceSpecsObject;
      const res: [string, string][] = [];
      if (o.culture) res.push([tp.specLabels.culture, o.culture]);
      if (o.period || o.age) res.push([tp.specLabels.period, o.period || o.age || '']);
      if (o.material) res.push([tp.specLabels.material, o.material]);
      if (o.dimensions || o.weight) res.push([tp.specLabels.dimensions, o.dimensions || o.weight || '']);
      if (o.provenance) res.push([tp.specLabels.provenance, o.provenance]);
      return res.filter(([, v]) => Boolean(v));
    }
    return [];
  }, [piece.especificaciones, piece.specs, tp]);

  const mito = useMemo(() => {
    if (piece.faq_mito?.pregunta && piece.faq_mito?.respuesta) return piece.faq_mito;
    if (piece.faq?.length) return { pregunta: piece.faq[0].question, respuesta: piece.faq[0].answer };
    return null;
  }, [piece.faq_mito, piece.faq]);

  const hasAudioFile = !!audio[mode];
  const otherSiblings = siblings.filter((p) => p.piece_id !== pieceId);

  return (
    <div className="min-h-dvh bg-bg text-ink pb-dock">
      <TopBar
        id="museum-top-header"
        hideTheme
        onBack={onBack}
        eyebrow={positionLabel}
        title={contextTitle}
        onTitleClick={onContextClick}
        right={
          <>
            <button type="button" id="btn-piece-help" onClick={() => setTourOpen(true)} aria-label={strings.intro.pieceOpenLabel} className="btn-icon text-ink-2 max-[399px]:hidden">
              <CircleHelp className="w-5 h-5" strokeWidth={1.9} />
            </button>
            {onOpenMap && (
              <button type="button" id="btn-piece-map" onClick={() => { keepAudioOnLeave(); onOpenMap(); }} aria-label={strings.ui.tabs.map} className="btn-icon text-ink-2">
                <MapIcon className="w-5 h-5" strokeWidth={1.9} />
              </button>
            )}
            <button type="button" id="btn-nav-quick-search" onClick={onOpenSearch} aria-label={strings.chrome.nav.searchAria} className="btn-icon text-ink-2">
              <Search className="w-5 h-5" strokeWidth={1.9} />
            </button>
            <PassButton hasPass={hasPass} onClick={onOpenPaywall} />
          </>
        }
      />

      {tourHint && !tourOpen && (
        <div className="mx-4 mt-2 flex items-center gap-2 rounded-full border border-line bg-raised pl-3 pr-1 py-1 text-cap text-ink-2 w-fit max-w-[calc(100%-2rem)]">
          <CircleHelp className="w-4 h-4 shrink-0" strokeWidth={1.9} />
          <button type="button" id="btn-piece-help-hint" onClick={() => { setTourHint(false); setTourOpen(true); }} className="font-semibold text-ink underline-offset-2 hover:underline cursor-pointer">
            {strings.intro.openLabel}
          </button>
          <button type="button" aria-label={strings.intro.close} onClick={() => { setTourHint(false); markPieceTourSeen(); }} className="h-8 w-8 inline-flex items-center justify-center rounded-full cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {errorMessage && (
        <div role="alert" className="sticky top-[calc(env(safe-area-inset-top,0px)+3.75rem)] z-20 mx-4 mt-3 p-3.5 rounded-2xl bg-raised border border-tezontle/50 flex items-start gap-3 shadow-xl shadow-black/30 animate-fadeIn">
          <AlertCircle className="w-5 h-5 text-tezontle shrink-0 mt-0.5" />
          <p className="flex-1 text-ui leading-snug text-ink">{errorMessage}</p>
          <button
            type="button"
            onClick={() => {
              setErrorMessage(null);
              ttsPlayer.clearErrorMessage();
            }}
            aria-label={tp.closeNotice}
            className="btn-icon -m-2 text-ink-3"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <article id="piece-detail-container">
        <figure className="relative">
          <div className="relative w-full aspect-[4/3] max-h-[52dvh] bg-raised overflow-hidden">
            <PieceImage
              filename={imageFilename}
              pieceId={pieceId}
              alt={titulo}
              pieceTitle={titulo}
              onClick={() => setZoomOpen(true)}
              className="w-full h-full object-cover"
            />
            <button
              type="button"
              onClick={() => setZoomOpen(true)}
              aria-label={tp.zoomAria}
              className="absolute right-3 bottom-3 w-11 h-11 rounded-full bg-black/55 text-white backdrop-blur-md flex items-center justify-center cursor-pointer active:scale-95"
            >
              <Maximize2 className="w-[1.1rem] h-[1.1rem]" />
            </button>
            {locked && (
              <button
                type="button"
                onClick={onOpenPaywall}
                className="absolute left-3 top-3 h-8 px-3 rounded-full bg-oro text-on-oro text-cap font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Lock className="w-3.5 h-3.5" strokeWidth={2.5} />
                {u.piece.paidAudio}
              </button>
            )}
          </div>
          {piece.foto_autor && (
            <figcaption className="px-5 pt-1.5 text-right text-[0.75rem] text-ink-3">
              {tp.photoBy}{' '}
              {piece.foto_url && /^https?:\/\//i.test(piece.foto_url) ? (
                <a href={piece.foto_url} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">
                  {autorDeFoto(piece.foto_autor)}
                </a>
              ) : (
                autorDeFoto(piece.foto_autor)
              )}
              {piece.foto_licencia ? ' · ' : ''}
              {piece.foto_licencia && enlaceLicencia(piece.foto_licencia) ? (
                <a href={enlaceLicencia(piece.foto_licencia)} target="_blank" rel="noopener noreferrer license" className="underline underline-offset-2">
                  {piece.foto_licencia}
                </a>
              ) : (
                piece.foto_licencia
              )}
            </figcaption>
          )}
        </figure>

        <header className="px-5 pt-5">
          <h1 className="font-serif text-[2.125rem] leading-[1.06] font-medium tracking-[-0.02em] text-balance">{titulo}</h1>
          {fraseGancho && fraseGancho !== guionCorto && (
            <p className="mt-3 font-serif italic text-[1.1875rem] leading-snug text-ink-2 text-pretty">{pantEs(fraseGancho)}</p>
          )}
        </header>

        {renderGuide && (
          <div className="px-5">{renderGuide('arrive', piece.piece_id)}</div>
        )}

        {arrival && (
          <div className="px-5">
            <HowToGet id="how-to-start" title={u.piece.startTitle} text={arrival.text} mapsUrl={arrival.mapsUrl} />
          </div>
        )}

        {/* Versión: lo que se lee es lo que se escucha */}
        <section className="px-5 mt-6" aria-label={u.piece.versionAria}>
          <p className="mt-3 text-cap text-ink-3 flex items-center gap-1.5">
            {hasAudioFile ? <AudioLines className="w-4 h-4 text-jade-ink" /> : <Smartphone className="w-4 h-4" />}
            {hasAudioFile ? tp.realAudio : tp.voiceIn(strings.common.languageNames[readLang])}
          </p>
          {finished && isFree && !hasPass && (
            <div id="finished-buy" className="mt-4 rounded-2xl bg-oro/15 border border-oro/50 p-4">
              <p className="text-[1.0625rem] font-bold leading-snug text-ink">{portadaTexts(currentLanguage).gustoTitulo}</p>
              <button type="button" id="btn-finished-pass" onClick={onOpenPaywall} className="btn-primary w-full mt-3">
                {portadaTexts(currentLanguage).gustoBoton}
              </button>
            </div>
          )}
          {finished && mode === 'expres' && canExpand && (
            <div id="finished-more" className="mt-4 rounded-2xl bg-jade/15 border border-jade/50 p-4">
              <p className="text-[1.0625rem] font-bold leading-snug text-ink">{u.piece.moreAfterTitle}</p>
              <button type="button" id="btn-finished-full" onClick={playFull} className="btn-primary w-full mt-3">
                {u.piece.moreAfterButton(extraLabel)}
              </button>
              {onNext && (
                <button
                  type="button"
                  id="btn-finished-next"
                  onClick={onNext}
                  className="mt-1 w-full min-h-11 inline-flex items-center justify-center text-ui font-semibold text-jade-ink cursor-pointer rounded-full active:bg-raised"
                >
                  {u.piece.moreAfterNext}
                </button>
              )}
            </div>
          )}
        </section>

        <section id="piece-text" className="px-5 mt-5">
          <div className="mb-2 flex items-center justify-between gap-2">
            {reanudarEn > 0 ? (
              <button
                type="button"
                id="btn-resume-audio"
                onClick={() => togglePlay(true, reanudarEn)}
                className="min-h-11 px-4 rounded-full bg-raised border border-line text-ui font-semibold text-jade-ink cursor-pointer active:scale-[0.98]"
              >
                ▶ {(REANUDAR[currentLanguage] || REANUDAR.es)(fmtClock(reanudarEn))}
              </button>
            ) : (
              <span />
            )}
            <TextSizeControl />
          </div>
          <p className="font-serif text-read text-ink whitespace-pre-line text-pretty">
            <TextoIluminado text={pant(mode === 'expres' ? guionCorto : guionLargo)} progress={tts.progress} active={isThis && !textMissing} canOpen={canOpenLink} onOpen={linksOn ? setPeekId : undefined} />
          </p>
          {canExpand && mode === 'expres' && (
            <button
              type="button"
              id="btn-text-more"
              onClick={() => setMode('inmersion')}
              className="mt-2 -ml-1 min-h-11 px-1 inline-flex items-center gap-1 text-ui font-semibold text-jade-ink cursor-pointer rounded-lg text-left"
            >
              {u.piece.moreSub(extraLabel)}
              <ChevronDown className="w-4 h-4 shrink-0" aria-hidden="true" />
            </button>
          )}
          {textMissing && !hasPass && (
            <div id="texto-con-pase" className="mt-5 rounded-2xl bg-surface border border-line p-4">
              <p className="flex items-center gap-2 text-ui font-bold text-ink">
                <Lock className="w-4 h-4 text-oro-ink shrink-0" strokeWidth={2.5} />
                {u.piece.lockedTitle}
              </p>
              <p className="mt-1.5 text-cap text-ink-3">{u.piece.lockedBody}</p>
              <button type="button" id="btn-unlock-text" onClick={onOpenPaywall} className="btn-primary w-full mt-3.5">
                {u.piece.unlock}
              </button>
            </div>
          )}
          {textMissing && hasPass && textState === 'loading' && (
            <p role="status" className="mt-4 text-cap text-ink-3">
              {u.piece.textLoading}
            </p>
          )}
          {textMissing && hasPass && textState === 'error' && (
            <div role="alert" className="mt-4 rounded-2xl bg-raised border border-tezontle/50 p-4">
              <p className="text-ui text-ink">{u.piece.textError}</p>
              {onRetryText && (
                <button type="button" onClick={onRetryText} className="btn-secondary w-full mt-3">
                  {u.piece.retry}
                </button>
              )}
            </div>
          )}
          {readLang !== currentLanguage && (
            <p className="mt-3 text-cap text-oro-ink" data-testid="script-lang-note">
              {strings.player.scriptOnlySpanish}
            </p>
          )}
          {puente && (
            <p className="mt-6 pl-4 border-l-2 border-jade/60 font-serif italic text-[1.0625rem] leading-relaxed text-ink-2">{pantEs(puente)}</p>
          )}
        </section>

        {retos.length > 0 && (
          <section id="retos-observacion-card" className="px-5 mt-12" aria-labelledby="retos-title">
            <div className="flex items-baseline justify-between gap-3">
              <h2 id="retos-title" className="font-serif text-h3 font-medium">
                {u.piece.lookTitle}
              </h2>
              <span className={`text-cap font-semibold tabular-nums ${foundCount === retos.length ? 'text-jade-ink' : 'text-ink-3'}`}>
                {u.piece.foundOf(foundCount, retos.length)}
              </span>
            </div>
            <p className="mt-1 text-cap text-ink-3">{u.piece.lookHint}</p>
            <ul className="mt-3 space-y-2">
              {retos.map((reto, i) => {
                const on = !!found[i];
                return (
                  <li key={i}>
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={on}
                      onClick={() => {
                        try {
                          navigator.vibrate?.(30);
                        } catch {
                          /* sin vibración */
                        }
                        setFound((f) => ({ ...f, [i]: !f[i] }));
                      }}
                      className={`w-full text-left flex items-start gap-3 p-3.5 rounded-2xl border cursor-pointer transition-colors ${
                        on ? 'bg-jade/10 border-jade/40' : 'bg-surface border-line active:bg-raised'
                      }`}
                    >
                      <span
                        className={`mt-0.5 w-6 h-6 rounded-lg shrink-0 flex items-center justify-center transition-colors ${
                          on ? 'bg-jade text-on-jade' : 'border-2 border-line-strong'
                        }`}
                      >
                        {on && <Check className="w-4 h-4" strokeWidth={3} />}
                      </span>
                      <span className={`text-[1rem] leading-snug ${on ? 'text-ink-2' : 'text-ink'}`}>{pantEs(reto)}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        {mito && (
          <section id="faq-mito-block" className="px-5 mt-12" aria-labelledby="mito-title">
            <h2 id="mito-title" className="font-serif text-h3 font-medium">
              {u.piece.mythTitle}
            </h2>
            <div className="mt-4 rounded-2xl bg-surface border border-line overflow-hidden">
              <div className="p-4">
                <p className="text-cap font-bold text-tezontle">{u.piece.mythSaid}</p>
                <p className="mt-1 text-[1.0625rem] leading-snug text-ink">{pantEs(stripLabel(mito.pregunta))}</p>
              </div>
              <div className="p-4 border-t border-line">
                <p className="text-cap font-bold text-jade-ink">{u.piece.mythReal}</p>
                <p className="mt-1 text-[1rem] leading-relaxed text-ink-2">{pantEs(stripLabel(mito.respuesta))}</p>
              </div>
            </div>
          </section>
        )}

        {specs.length > 0 && (
          <section className="px-5 mt-12" aria-labelledby="ficha-title">
            <h2 id="ficha-title" className="font-serif text-h3 font-medium">
              {u.piece.specsTitle}
            </h2>
            <dl className="mt-3 border-t border-line">
              {specs.map(([k, v]) => (
                <div key={k} className="grid grid-cols-[7.5rem_1fr] gap-3 py-3 border-b border-line">
                  <dt className="text-cap text-ink-3 pt-0.5">{k}</dt>
                  <dd className="text-ui text-ink">{pantEs(v)}</dd>
                </div>
              ))}
            </dl>
          </section>
        )}

        <PieceFeedback pieceId={pieceId} pieceTitle={titulo} />

        {next && onNext && (
          <section className="px-5 mt-12" aria-label={u.piece.nextAria}>
            <button
              type="button"
              id="btn-next-card"
              onClick={onNext}
              className={`w-full text-left rounded-2xl p-3 pr-4 flex items-center gap-3.5 cursor-pointer active:scale-[0.99] transition-transform ${
                finished ? 'bg-jade/15 border border-jade/50' : 'bg-surface border border-line'
              }`}
            >
              <span className="w-[4.5rem] h-[4.5rem] rounded-xl overflow-hidden bg-raised shrink-0 flex items-center justify-center">
                {next.kind === 'finish' ? (
                  <Flag className="w-7 h-7 text-jade-ink" />
                ) : (
                  <PieceImage filename={next.imageFilename} pieceId={next.pieceId} alt="" className="w-full h-full object-cover" />
                )}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-cap font-semibold text-jade-ink">{next.eyebrow}</span>
                <span className="block text-[1.0625rem] font-bold leading-snug text-ink">{next.title}</span>
                {next.detail && <span className="block text-cap text-ink-3 truncate mt-0.5">{next.detail}</span>}
              </span>
              <ChevronRight className="w-5 h-5 text-jade-ink shrink-0" />
            </button>
            {next.kind === 'piece' && next.pieceId && renderGuide?.('next', next.pieceId)}
            {next.kind === 'piece' && (
              <HowToGet id="how-to-next" title={u.piece.howTitle} text={next.howTo || (next.mapsUrl ? u.piece.goToward(next.title) : undefined)} mapsUrl={next.mapsUrl} />
            )}
          </section>
        )}

        {otherSiblings.length > 0 && onSelectSibling && (
          <section className="mt-12" aria-labelledby="siblings-title">
            <h2 id="siblings-title" className="px-5 font-serif text-h3 font-medium">
              {u.piece.moreInRoom}
            </h2>
            <div className="mt-3 flex gap-3 overflow-x-auto snap-x scrollbar-none px-5 pb-1">
              {otherSiblings.map((p) => (
                <button
                  key={p.piece_id}
                  type="button"
                  onClick={() => onSelectSibling(p.piece_id)}
                  className="snap-start shrink-0 w-36 text-left cursor-pointer active:scale-[0.98] transition-transform"
                >
                  <span className="block w-36 h-28 rounded-xl overflow-hidden bg-raised">
                    <PieceImage filename={p.image_filename} pieceId={p.piece_id} alt="" className="w-full h-full object-cover" />
                  </span>
                  <span className="block mt-2 text-ui font-semibold leading-snug line-clamp-2">{p.titulo}</span>
                </button>
              ))}
            </div>
          </section>
        )}
        {pedirResena && (
          <div className="px-5">
            <ReviewCard parcial routeName={contextTitle || ''} />
          </div>
        )}
        {started && paradasOidas(getAnalyticsSite() || '') >= APORTE_TRAS && !tocaResenaParcial(getAnalyticsSite() || '') && (
          <div className="px-5">
            <AporteCard />
          </div>
        )}
      </article>

      <PieceDock
        isPlaying={isPlaying}
        progress={isThis ? tts.progress : 0}
        timeLabel={timeLabel}
        started={started}
        locked={locked}
        onTogglePlay={() => togglePlay()}
        onPrev={onPrev}
        onNext={onNext}
        prevDisabled={!onPrev}
        nextIsFinish={next?.kind === 'finish'}
        nextHighlighted={finished}
        prevLabel={u.piece.prev}
        nextLabel={next?.kind === 'finish' ? u.piece.finish : u.piece.next}
        speed={tts.playbackRate}
        onSpeed={(r) => ttsPlayer.setPlaybackRate(r)}
        version={
          canExpand
            ? {
                mode,
                shortLabel: u.piece.short,
                fullLabel: u.piece.full,
                shortTime: durationLabel(seconds.expres),
                fullTime: durationLabel(seconds.inmersion),
                aria: u.piece.versionAria,
                onChange: setMode,
              }
            : undefined
        }
        seek={isThis && tts.isHtmlAudio ? { current: tts.currentTime, duration: tts.duration, onSeek: (sec) => ttsPlayer.seekTo(sec), onSkip: (d) => ttsPlayer.skip(d) } : undefined}
      />

      <PieceTour open={tourOpen} onClose={() => setTourOpen(false)} />

      <ImageZoomModal
        isOpen={zoomOpen}
        onClose={() => setZoomOpen(false)}
        imageUrl={imageFilename}
        pieceId={pieceId}
        title={titulo}
        subtitle={contextTitle}
      />

      {resolvePiece && (
        <PiecePeek
          pieceId={peekId}
          resolve={resolvePiece}
          onClose={() => setPeekId(null)}
          onOpenFull={(id) => {
            setPeekId(null);
            onOpenLinkedPiece?.(id);
          }}
        />
      )}
    </div>
  );
};

export default PieceDetail;
