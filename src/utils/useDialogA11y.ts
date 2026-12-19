import { useEffect, useRef, RefObject } from 'react';

const ENFOCABLES = 'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';

/**
 * Teclado y lector de pantalla en una ventana emergente: al abrirse el foco entra en ella, Tab y Shift+Tab dan vueltas dentro
 * (no se puede llegar a lo que está detrás), Escape la cierra y al cerrarse el foco vuelve a donde estaba.
 * `ref` es la ventana (el elemento con role="dialog"); `activa` es si está abierta.
 */
export function useDialogA11y(ref: RefObject<HTMLElement | null>, activa: boolean, onClose?: () => void) {
  const cerrar = useRef(onClose);
  cerrar.current = onClose;

  useEffect(() => {
    if (!activa) return;
    const el = ref.current;
    if (!el) return;
    const previo = document.activeElement as HTMLElement | null;
    const enfocables = () => Array.from(el.querySelectorAll<HTMLElement>(ENFOCABLES)).filter((n) => n.getClientRects().length > 0);
    if (!el.hasAttribute('tabindex')) el.tabIndex = -1;
    if (!el.contains(document.activeElement)) (enfocables()[0] || el).focus({ preventScroll: true });

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && cerrar.current) {
        e.stopPropagation();
        cerrar.current();
        return;
      }
      if (e.key !== 'Tab') return;
      const lista = enfocables();
      if (!lista.length) {
        e.preventDefault();
        el.focus();
        return;
      }
      const primero = lista[0];
      const ultimo = lista[lista.length - 1];
      const actual = document.activeElement;
      if (e.shiftKey && (actual === primero || actual === el || !el.contains(actual))) {
        e.preventDefault();
        ultimo.focus();
      } else if (!e.shiftKey && (actual === ultimo || !el.contains(actual))) {
        e.preventDefault();
        primero.focus();
      }
    };
    // Si el foco se escapa (clic fuera, lector de pantalla), vuelve a entrar
    const onFocusIn = (e: FocusEvent) => {
      if (e.target instanceof Node && !el.contains(e.target)) (enfocables()[0] || el).focus({ preventScroll: true });
    };
    document.addEventListener('keydown', onKey, true);
    document.addEventListener('focusin', onFocusIn);
    return () => {
      document.removeEventListener('keydown', onKey, true);
      document.removeEventListener('focusin', onFocusIn);
      if (previo && document.contains(previo)) previo.focus({ preventScroll: true });
    };
  }, [activa, ref]);
}
