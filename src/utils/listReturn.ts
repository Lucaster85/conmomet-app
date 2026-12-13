import { useCallback, useEffect, useState } from 'react';

// Volver a un listado donde se estaba (FLOWS.md §103). Cuando se sale de un listado hacia un detalle se guarda en memoria el estado del listado (filtros, filas ya cargadas
// y la posición del scroll); al volver, el listado arranca con eso: se ve al instante en el mismo lugar, sin spinner, y se actualiza en segundo plano.
//
// Es memoria del módulo, no storage: sobrevive a las navegaciones del sitio pero no a recargar la pestaña (ahí el listado arranca limpio, como corresponde). Vence a los
// 30 minutos y se descarta apenas se usa, así que entrar a la sección por el menú después de haber vuelto arranca sin filtros y arriba de todo.

export interface SavedListState<F, D> {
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

// El router de Next sube al tope de la página DESPUÉS de montar la nueva (en un efecto del layout, que corre luego de los de la página), el navegador puede intentar su propia
// restauración al volver con "atrás", y el listado todavía puede estar acomodándose. Un solo scrollTo (o unos pocos reintentos fijos) se pisa, así que durante unos segundos se
// vuelve a llevar el scroll a su lugar en cada cuadro mientras se aleje del objetivo. Apenas la persona toca la rueda, la pantalla, el mouse o el teclado se deja de insistir.
const RESTORE_WINDOW_MS = 3000;
const TOLERANCE_PX = 2;
const USER_INPUT_EVENTS = ['wheel', 'touchstart', 'keydown', 'mousedown'];

/** Lleva el scroll a donde estaba al salir del listado y, ya restaurado, descarta lo guardado. `saved` es lo que devolvió `peekListReturn` al montar. */
export function useRestoreScroll(key: string, saved: { scrollY: number } | null): void {
  const targetY = saved ? saved.scrollY : null;
  useEffect(() => {
    if (targetY === null) {
      if (process.env.NODE_ENV !== 'production') console.info(`[listReturn] "${key}": no hay estado guardado, el listado arranca limpio`);
      return undefined;
    }
    let stopped = false;
    let frame = 0;
    const startedAt = performance.now();
    // Mientras se restaura, el navegador no tiene que hacer su propia restauración del scroll (compite con esta).
    const previousRestoration = window.history.scrollRestoration;
    window.history.scrollRestoration = 'manual';
    if (process.env.NODE_ENV !== 'production') console.info(`[listReturn] restaurando "${key}" a scrollY=${targetY}`);

    const stop = () => { stopped = true; };
    USER_INPUT_EVENTS.forEach((name) => window.addEventListener(name, stop, { passive: true, once: true }));

    const tick = () => {
      if (stopped) return;
      if (Math.abs(window.scrollY - targetY) > TOLERANCE_PX) window.scrollTo({ top: targetY, behavior: 'instant' as ScrollBehavior });
      if (performance.now() - startedAt < RESTORE_WINDOW_MS) frame = requestAnimationFrame(tick);
    };
    tick();
    // Se descarta recién cuando terminó de restaurar: si el listado se vuelve a montar antes (por ejemplo, el modo estricto de desarrollo), todavía lo encuentra.
    const discard = setTimeout(() => store.delete(key), RESTORE_WINDOW_MS + 500);
    return () => {
      stopped = true;
      cancelAnimationFrame(frame);
      clearTimeout(discard);
      window.history.scrollRestoration = previousRestoration;
      USER_INPUT_EVENTS.forEach((name) => window.removeEventListener(name, stop));
    };
  }, [key, targetY]);
}

/**
 * Todo junto para un listado: devuelve lo guardado (o null) para armar el estado inicial y `leave(estado)` para guardarlo antes de navegar a otra pantalla. Restaura el scroll solo.
 * `accept` decide si lo guardado sirve para esta visita (por ejemplo, que sea de la misma pestaña, o que no se llegue con un `?view=` en la URL): si devuelve false el listado arranca limpio.
 */
export function useListReturn<F, D>(key: string, accept?: (saved: SavedListState<F, D>) => boolean) {
  const [saved] = useState(() => {
    const found = peekListReturn<F, D>(key);
    return found && (!accept || accept(found)) ? found : null;
  });
  useRestoreScroll(key, saved);
  const leave = useCallback((state: { filters: F; data: D }) => saveListReturn<F, D>(key, state), [key]);
  return { saved, leave };
}
