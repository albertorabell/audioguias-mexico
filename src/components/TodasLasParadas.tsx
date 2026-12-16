import React, { useId, useMemo, useState } from 'react';
import { Check, ChevronDown, ChevronRight, ListOrdered } from 'lucide-react';
import { PieceData } from '../types';
import { esCaminata } from '../utils/caminata';
import { paradasVisitadas } from '../utils/visitadas';

interface TodasLasParadasProps {
  pieces: PieceData[];
  showLabel: string;
  hideLabel: string;
  visitedLabel: string;
  onOpenPiece: (pieceId: string) => void;
}

const orden = (a: PieceData, b: PieceData) => (a.orden_sugerido || 99) - (b.orden_sugerido || 99);

/**
 * Portada del sitio: un desplegable con todas las paradas del sitio (no solo las de un recorrido).
 * Tocar una parada abre directo esa parada. Las caminatas (tramos entre paradas) no se listan.
 */
export const TodasLasParadas: React.FC<TodasLasParadasProps> = ({ pieces, showLabel, hideLabel, visitedLabel, onOpenPiece }) => {
  const [open, setOpen] = useState(false);
  const listId = useId();
  const lista = useMemo(() => pieces.filter((p) => !esCaminata(p)).sort(orden), [pieces]);
  // Se vuelve a leer cada vez que se abre la lista, para que la palomita esté al día
  const visitadas = useMemo(() => (open ? paradasVisitadas() : new Set<string>()), [open]);
  if (!lista.length) return null;
  return (
    <li id="todas-las-paradas" className="rounded-2xl border border-line bg-surface overflow-hidden">
      <button
        type="button"
        id="btn-todas-las-paradas"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls={listId}
        className="w-full min-h-[4.5rem] flex flex-row items-center gap-3 p-4 text-left cursor-pointer row-press"
      >
        <ListOrdered className="w-6 h-6 text-jade-ink shrink-0" strokeWidth={1.8} aria-hidden="true" />
        <span className="min-w-0 flex-1 text-[1rem] font-bold leading-snug text-ink">{open ? hideLabel : showLabel}</span>
        <ChevronDown className={`w-5 h-5 text-ink-3 shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
      </button>
      {open && (
        <ol id={listId} className="border-t border-line px-2 py-1">
          {lista.map((p, i) => (
            <li key={p.piece_id}>
              <button
                type="button"
                onClick={() => onOpenPiece(p.piece_id)}
                className="w-full flex items-start gap-3 px-1.5 py-2.5 text-left cursor-pointer rounded-lg row-press"
              >
                {visitadas.has(p.piece_id) ? (
                  <span className="mt-0.5 w-6 h-6 shrink-0 rounded-full bg-jade text-on-jade flex items-center justify-center" role="img" aria-label={`${visitedLabel}: ${i + 1}`}>
                    <Check className="w-3.5 h-3.5" strokeWidth={3} aria-hidden="true" />
                  </span>
                ) : (
                  <span className="mt-0.5 w-6 h-6 shrink-0 rounded-full bg-raised text-ink-2 flex items-center justify-center text-cap font-bold tabular-nums">{i + 1}</span>
                )}
                <span className="min-w-0 flex-1 text-ui leading-snug text-ink">{p.titulo}</span>
                <ChevronRight className="w-4 h-4 mt-1 text-ink-3 shrink-0" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ol>
      )}
    </li>
  );
};
