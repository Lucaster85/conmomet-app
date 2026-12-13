import { useEffect } from 'react';

// Volver a un listado donde se estaba (FLOWS.md §103). Cuando se sale de un listado hacia un detalle se guarda en memoria el estado del listado (filtros, filas ya cargadas
// y la posición del scroll); al volver, el listado arranca con eso: se ve al instante en el mismo lugar, sin spinner, y se actualiza en segundo plano.
//
// Es memoria del módulo, no storage: sobrevive a las navegaciones del sitio pero no a recargar la pestaña (ahí el listado arranca limpio, como corresponde). Vence a los
// 30 minutos y se descarta apenas se usa, así que entrar a la sección por el menú después de haber vuelto arranca sin filtros y arriba de todo.

interface SavedListState<F, D> {
  filters: F;
  data: D;
  scrollY: number;
  savedAt: number;
}

const TTL_MS = 30 * 60 * 1000;
const store = new Map<string, SavedListState<unknown, unknown>>();

/** Guarda el estado del listado y la posición del scroll actual. Llamar justo antes de navegar al detalle. */
export function saveListReturn<F, D>(key: string, state: { filters: F; data: D }): void {
  store.set(key, { ...state, scrollY: typeof window === 'undefined' ? 0 : window.scrollY, savedAt: Date.now() });
}

/** Lo guardado para este listado, si hay y no venció. No lo consume (React puede inicializar dos veces en desarrollo): lo descarta `useRestoreScroll` al terminar. */
export function peekListReturn<F, D>(key: string): SavedListState<F, D> | null {
  const saved = store.get(key);
  if (!saved) return null;
  if (Date.now() - saved.savedAt > TTL_MS) {
    store.delete(key);
    return null;
  }
  return saved as SavedListState<F, D>;
}

// El router de Next sube al tope de la página DESPUÉS de montar la nueva (en un efecto del layout, que corre luego de los de la página). Un solo scrollTo se pisaría, así que se
// reintenta unos instantes; apenas la persona toca el scroll, el mouse o el teclado se deja de insistir.
const RETRY_DELAYS_MS = [0, 50, 150, 300, 600];
const USER_INPUT_EVENTS = ['wheel', 'touchstart', 'keydown', 'mousedown'];

/** Lleva el scroll a donde estaba al salir del listado y, ya restaurado, descarta lo guardado. `saved` es lo que devolvió `peekListReturn` al montar. */
export function useRestoreScroll(key: string, saved: { scrollY: number } | null): void {
  const targetY = saved ? saved.scrollY : null;
  useEffect(() => {
    if (targetY === null) return undefined;
    let stopped = false;
    const apply = () => {
      if (!stopped) window.scrollTo({ top: targetY, behavior: 'instant' as ScrollBehavior });
    };
    const stop = () => { stopped = true; };
    USER_INPUT_EVENTS.forEach((name) => window.addEventListener(name, stop, { passive: true, once: true }));
    apply();
    const timers = RETRY_DELAYS_MS.map((delay) => setTimeout(apply, delay));
    const discard = setTimeout(() => store.delete(key), 1000);
    return () => {
      stopped = true;
      timers.forEach(clearTimeout);
      clearTimeout(discard);
      USER_INPUT_EVENTS.forEach((name) => window.removeEventListener(name, stop));
    };
  }, [key, targetY]);
}
