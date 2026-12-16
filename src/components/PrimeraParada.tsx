import React, { useEffect, useRef, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import { PieceData } from '../types';
import type { SupportedLanguage } from '../i18n/languages';
import { useLanguage } from '../utils/LanguageContext';
import { resolvePieceAudio } from '../utils/audioSource';
import { marcarVisitada } from '../utils/visitadas';
import { noteAudio, noteAudioPiece, noteFirstAudio, track } from '../utils/analytics';
import { primeraParadaTexts, duracionCorta } from '../i18n/primeraParada';

/** La primera de las candidatas que tiene audio corto disponible (gratis, o de pago con pase o mientras todo es gratis). */
export function elegirPrimeraParada(candidatas: (PieceData | undefined)[], lang: SupportedLanguage, siteId: string) {
  for (const p of candidatas) {
    const a = p ? resolvePieceAudio(p, lang, 'expres', siteId) : null;
    if (p && a) return { pieza: p, audio: a };
  }
  return null;
}

interface Props {
  /** Paradas candidatas en orden de preferencia: suena la primera que tenga audio disponible */
  candidatas: (PieceData | undefined)[];
  siteId: string;
  /** Abre la parada completa (texto, imagen y versión larga) */
  onOpenPiece?: (pieceId: string) => void;
}

/**
 * «▶ Escucha la primera parada»: el audio corto (Exprés) de la primera parada suena aquí mismo, sin cambiar de pantalla.
 * Es para quien llega a la guía desde casa (por ChatGPT o Google) y quiere oír cómo suena antes de ir.
 * Nunca suena solo: empieza al tocar. Se mide igual que un audio normal (audio_play, first_audio, audio_end) y además
 * con guide_sample k=primera_parada, para saber cuántos lo usan.
 */
export const PrimeraParada: React.FC<Props> = ({ candidatas, siteId, onOpenPiece }) => {
  const { currentLanguage } = useLanguage();
  const t = primeraParadaTexts(currentLanguage);
  const elegida = elegirPrimeraParada(candidatas, currentLanguage, siteId);
  const audio = useRef<HTMLAudioElement | null>(null);
  const [sonando, setSonando] = useState(false);
  const [avance, setAvance] = useState(0);
  const [terminado, setTerminado] = useState(false);
  const url = elegida?.audio.url || '';

  // Al cambiar de idioma o salir de la pantalla se detiene y se cuenta cuánto sonó
  useEffect(() => {
    return () => {
      const a = audio.current;
      if (a) {
        if (a.currentTime > 0 && a.duration) noteAudio(Math.min(1, a.currentTime / a.duration));
        a.pause();
      }
      audio.current = null;
      setSonando(false);
      setAvance(0);
      setTerminado(false);
    };
  }, [url]);

  if (!elegida) return null;
  const { pieza } = elegida;
  const pieceId = pieza.piece_id;
  const lang = elegida.audio.lang;
  const duracion = duracionCorta(elegida.audio.seconds);

  const alternar = () => {
    if (!audio.current) {
      const a = new Audio(url);
      a.preload = 'auto';
      let sono = false;
      a.addEventListener('play', () => setSonando(true));
      a.addEventListener('pause', () => setSonando(false));
      a.addEventListener('timeupdate', () => a.duration && setAvance(a.currentTime / a.duration));
      a.addEventListener('playing', () => {
        if (sono) return;
        sono = true;
        noteFirstAudio();
        noteAudioPiece(pieceId);
        marcarVisitada(pieceId);
        track('audio_play', { p: pieceId, l: lang, m: 'corto', k: 'mp3' });
        track('guide_sample', { p: pieceId, l: lang, k: 'primera_parada' });
      });
      a.addEventListener('ended', () => {
        setSonando(false);
        setTerminado(true);
        noteAudio(1);
        track('audio_end', { p: pieceId, l: lang, m: 'corto' });
        if (pieza.is_free) track('free_end', { p: pieceId, l: lang });
      });
      a.addEventListener('error', () => {
        setSonando(false);
        track('audio_error', { p: pieceId, l: lang });
      });
      audio.current = a;
    }
    const a = audio.current;
    if (a.paused) {
      if (a.ended) a.currentTime = 0;
      void a.play().catch(() => setSonando(false));
    } else {
      a.pause();
    }
  };

  const empezado = avance > 0 || sonando;
  return (
    <div id="primera-parada" className="mt-5 rounded-2xl border border-jade/35 bg-jade/10 p-3">
      <button
        type="button"
        id="btn-primera-parada"
        onClick={alternar}
        aria-pressed={sonando}
        className="w-full flex items-center gap-3 text-left cursor-pointer active:scale-[0.99] transition-transform"
      >
        <span className="w-12 h-12 rounded-full bg-jade text-on-jade flex items-center justify-center shrink-0" aria-hidden="true">
          {sonando ? <Pause className="w-5 h-5" strokeWidth={2.4} /> : <Play className="w-5 h-5 ml-0.5" strokeWidth={2.4} />}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[1.0625rem] font-bold leading-snug text-ink">{sonando ? t.pausa : empezado && !terminado ? t.seguir : t.escuchar}</span>
          <span className="mt-0.5 block text-cap text-ink-3 truncate">{duracion ? t.detalle(pieza.title || '', duracion) : pieza.title}</span>
        </span>
      </button>
      {empezado && (
        <div className="mt-3 h-1 rounded-full bg-jade/20 overflow-hidden" aria-hidden="true">
          <div className="h-full bg-jade transition-[width] duration-300" style={{ width: `${Math.round(avance * 100)}%` }} />
        </div>
      )}
      {(terminado || empezado) && onOpenPiece && (
        <button type="button" id="btn-primera-parada-completa" onClick={() => onOpenPiece(pieceId)} className="mt-2 -ml-1 min-h-10 px-1 inline-flex items-center text-ui font-semibold text-jade-ink cursor-pointer rounded-lg">
          {t.verCompleta}
        </button>
      )}
    </div>
  );
};

export default PrimeraParada;
