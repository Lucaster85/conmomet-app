'use client';
import { useCallback, useEffect, useState } from 'react';
import { AdjustmentTypeRecord, AdjustmentTypeService } from './api';

// Catálogo de tipos de actualización de precios (FLOWS.md §109), con un caché simple a nivel de módulo: se pide una sola vez por carga de la app y lo comparten
// la OC, el diálogo de ajuste y la tarjeta de Configuración General. Se guarda la lista COMPLETA (activos e inactivos): los registros que usan un tipo
// desactivado lo siguen mostrando con su nombre; los selectores de altas nuevas filtran los activos.
let cache: AdjustmentTypeRecord[] | null = null;
let inflight: Promise<AdjustmentTypeRecord[]> | null = null;
const listeners = new Set<(types: AdjustmentTypeRecord[]) => void>();

// Los tres de sistema, por si el catálogo todavía no cargó (o falló): así nunca se ve la clave cruda.
const FALLBACK_NAMES: Record<string, string> = { ipc_indec: 'IPC INDEC', uocra: 'UOCRA', other: 'Otro' };

async function fetchTypes(): Promise<AdjustmentTypeRecord[]> {
  if (cache) return cache;
  if (!inflight) {
    inflight = AdjustmentTypeService.list(true)
      .then((list) => { cache = list; listeners.forEach((fn) => fn(list)); return list; })
      .finally(() => { inflight = null; });
  }
  return inflight;
}

/** Descarta el caché y vuelve a pedir la lista (lo llama la tarjeta de administración después de crear o editar un tipo). */
export async function reloadAdjustmentTypes(): Promise<AdjustmentTypeRecord[]> {
  cache = null;
  return fetchTypes();
}

/** Nombre a mostrar de un tipo: el del catálogo, el que trajo el servidor (`adjustment_type_name`) o, en último caso, uno de los de sistema. */
export function adjustmentTypeName(types: AdjustmentTypeRecord[], key: string | null | undefined, serverName?: string | null): string {
  if (!key) return '';
  return types.find((t) => t.key === key)?.name || serverName || FALLBACK_NAMES[key] || key;
}

/** Cómo se nombra el tipo en la descripción estándar de un ajuste. Igual que el servidor (adjustmentService.js): "Otro" se escribe "índice". */
export const adjustmentTypeDescriptionLabel = (types: AdjustmentTypeRecord[], key: string): string => (key === 'other' ? 'índice' : adjustmentTypeName(types, key));

/** Los tipos que se ofrecen en un selector: los activos y, si la edición ya usaba uno desactivado, ese también. */
export function selectableAdjustmentTypes(types: AdjustmentTypeRecord[], currentKey?: string | null): AdjustmentTypeRecord[] {
  return types.filter((t) => t.active || t.key === currentKey);
}

export function useAdjustmentTypes() {
  const [types, setTypes] = useState<AdjustmentTypeRecord[]>(cache || []);
  const [loading, setLoading] = useState(!cache);

  useEffect(() => {
    let alive = true;
    const onChange = (list: AdjustmentTypeRecord[]) => { if (alive) setTypes(list); };
    listeners.add(onChange);
    fetchTypes()
      .then((list) => { if (alive) setTypes(list); })
      .catch(() => { /* sin catálogo se usan los nombres de sistema; la pantalla de origen ya muestra sus propios errores */ })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; listeners.delete(onChange); };
  }, []);

  const nameOf = useCallback((key: string | null | undefined, serverName?: string | null) => adjustmentTypeName(types, key, serverName), [types]);
  return { types, activeTypes: types.filter((t) => t.active), loading, nameOf };
}
