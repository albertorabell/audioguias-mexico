import React, { useEffect, useRef, useState } from 'react';
import { Play, Pause } from 'lucide-react';
import { getAssetUrl } from '../utils/urlHelper';
import { track } from '../utils/analytics';
import { useLanguage } from '../utils/LanguageContext';
import { portadaTexts } from '../i18n/portada';

/** Idiomas en que existen los 30 s de la Piedra del Sol (public/audio/muestras/piedra_sol_<idioma>.mp3). */
const IDIOMAS_MUESTRA = ['es', 'en', 'fr', 'pl', 'de', 'pt', 'it'];

/**
 * «▶ Escucha 30 segundos»: 30 s de la Piedra del Sol para probar la voz antes de elegir un sitio.
 * Nunca suena solo: empieza al tocar el botón. Se mide con los mismos eventos que las guías (sitio mna, origen k=portada).
 */
/** `claro`: texto blanco, para ponerlo sobre una foto. */
export const MuestraBoton: React.FC<{ claro?: boolean; onContinuar?: () => void; onExplorar?: () => void }> = ({ claro = false, onContinuar, onExplorar }) => {
  const { currentLanguage } = useLanguage();
  const t = portadaTexts(currentLanguage);
  const lang = IDIOMAS_MUESTRA.includes(currentLanguage) ? currentLanguage : 'es';
  const audio = useRef<HTMLAudioElement | null>(null);
  const [sonando, setSonando] = useState(false);
  // Al terminar los 30 s se ofrece el siguiente paso, en vez de volver a poner el mismo botón
  const [termino, setTermino] = useState(false);

  useEffect(() => {
    // Al cambiar de idioma o salir de la pantalla se detiene
    return () => {
      audio.current?.pause();
      audio.current = null;
      setSonando(false);
      setTermino(false);
    };
  }, [lang]);

  const alternar = () => {
    if (!audio.current) {
      const a = new Audio(getAssetUrl(`audio/muestras/piedra_sol_${lang}.mp3`));
      a.addEventListener('ended', () => {
        setSonando(false);
        setTermino(true);
      });
      a.addEventListener('pause', () => setSonando(false));
      a.addEventListener('play', () => {
        setSonando(true);
        setTermino(false);
      });
      // Se cuenta cuando de verdad empieza a sonar (no solo el toque) y cuando llega a la mitad
      let sono = false;
      let mitad = false;
      a.addEventListener('playing', () => {
        if (sono) return;
        sono = true;
        track('guide_sample', { s: 'mna', p: 'mna_s06_piedra_sol', l: lang, k: 'portada' });
      });
      a.addEventListener('timeupdate', () => {
        if (!mitad && a.duration && a.currentTime / a.duration >= 0.5) {
          mitad = true;
          track('sample_half', { s: 'mna', l: lang, k: 'portada' });
        }
      });
      audio.current = a;
    }
    const a = audio.current;
    if (a.paused) {
      void a.play().catch(() => setSonando(false));
      track('sample_tap', { s: 'mna', l: lang, k: 'portada' });
    } else {
      a.pause();
    }
  };

  if (termino && (onContinuar || onExplorar)) {
    return (
      <div data-testid="muestra-siguiente">
        <div className="flex flex-wrap gap-2.5">
          {onContinuar && (
            <button type="button" id="btn-muestra-continuar" onClick={onContinuar} className="btn-primary !min-h-12 gap-2 px-5">
              <Play className="w-5 h-5" strokeWidth={2.25} />
              <span>{t.muestraContinuar}</span>
            </button>
          )}
          {onExplorar && (
            <button type="button" id="btn-muestra-explorar" onClick={onExplorar} className="btn-secondary !min-h-12 px-5 !text-white !border-white/60">
              <span>{t.muestraExplorar}</span>
            </button>
          )}
        </div>
        <p className={`mt-2 text-cap ${claro ? 'text-white/80' : 'text-ink-3'}`}>{t.muestraDe}</p>
      </div>
    );
  }

  return (
    <div>
      <button type="button" onClick={alternar} aria-pressed={sonando} className="btn-primary !min-h-12 gap-2 px-5">
        {sonando ? <Pause className="w-5 h-5" strokeWidth={2.25} /> : <Play className="w-5 h-5" strokeWidth={2.25} />}
        <span>{sonando ? t.muestraPausa : t.muestra}</span>
      </button>
      <p className={`mt-2 text-cap ${claro ? 'text-white/80' : 'text-ink-3'}`}>{t.muestraDe}</p>
    </div>
  );
};
