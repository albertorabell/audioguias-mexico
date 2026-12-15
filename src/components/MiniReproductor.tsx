import React, { useEffect, useState } from 'react';
import { Pause, Play, X } from 'lucide-react';
import ttsPlayer, { TTSState } from '../utils/ttsPlayer';
import { useLanguage, useStrings } from '../utils/LanguageContext';
import { reproductorText } from '../i18n/reproductor';

interface MiniReproductorProps {
  /** Abre la parada que está sonando. */
  onOpenPiece: (pieceId: string) => void;
}

/**
 * Barra pequeña sobre las pestañas: mientras suena (o está en pausa) un audio y la persona está viendo el
 * mapa u otra pestaña, deja pausar, reanudar, volver a la parada o cerrar el audio.
 */
export const MiniReproductor: React.FC<MiniReproductorProps> = ({ onOpenPiece }) => {
  const [tts, setTts] = useState<TTSState | null>(null);
  const u = useStrings().ui;
  const { currentLanguage } = useLanguage();
  const txt = reproductorText(currentLanguage);

  useEffect(() => ttsPlayer.subscribe((_, state) => setTts(state)), []);

  if (!tts || !tts.pieceId || !tts.title || !(tts.isPlaying || tts.isPaused)) return null;
  const sonando = tts.isPlaying && !tts.isPaused;

  return (
    <div
      id="mini-reproductor"
      role="group"
      aria-label={txt.mini}
      className="fixed left-1/2 -translate-x-1/2 w-full max-w-[var(--app-w)] z-40 bottom-[calc(4rem+env(safe-area-inset-bottom))] px-3 pb-2"
    >
      <div className="rounded-2xl border border-line bg-surface shadow-lg overflow-hidden">
        <div className="h-1 bg-raised" aria-hidden="true">
          <div className="h-full bg-jade" style={{ width: `${Math.round((tts.progress || 0) * 100)}%` }} />
        </div>
        <div className="flex items-center gap-1 pl-2 pr-1">
          <button
            type="button"
            id="btn-mini-play"
            onClick={() => (sonando ? ttsPlayer.pause() : ttsPlayer.resume())}
            aria-label={sonando ? u.piece.pause : u.piece.resume}
            className="w-11 h-11 shrink-0 rounded-full bg-jade text-on-jade flex items-center justify-center cursor-pointer active:opacity-90"
          >
            {sonando ? <Pause className="w-5 h-5" aria-hidden="true" /> : <Play className="w-5 h-5" aria-hidden="true" />}
          </button>
          <button
            type="button"
            id="btn-mini-abrir"
            onClick={() => tts.pieceId && onOpenPiece(tts.pieceId)}
            className="min-w-0 flex-1 min-h-12 px-2 text-left cursor-pointer"
          >
            <span className="block truncate text-ui font-bold text-ink">{tts.title}</span>
            {tts.roomName && <span className="block truncate text-cap text-ink-3">{tts.roomName}</span>}
          </button>
          <button
            type="button"
            id="btn-mini-cerrar"
            onClick={() => ttsPlayer.stop()}
            aria-label={txt.cerrar}
            className="w-11 h-11 shrink-0 flex items-center justify-center text-ink-2 cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
};
