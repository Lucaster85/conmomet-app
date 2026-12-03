// Búsqueda por empleado de la quincena: la usan el listado (page.tsx) y la carga masiva de
// depósitos (BulkDepositsModal.tsx), para que encuentren lo mismo.

// Sin mayúsculas ni tildes, para que "perez" encuentre a "Pérez".
export const normalizeSearch = (v: string) => v.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();

// Cada palabra tiene que aparecer en "apellido nombre", así "juan perez" encuentra a "Pérez, Juan".
export function filterByEmployee<T extends { employee?: { lastname?: string; name?: string } | null }>(items: T[], search: string): T[] {
  const terms = normalizeSearch(search).split(/\s+/).filter(Boolean);
  if (terms.length === 0) return items;
  return items.filter((e) => {
    const haystack = normalizeSearch(`${e.employee?.lastname ?? ''} ${e.employee?.name ?? ''}`);
    return terms.every((t) => haystack.includes(t));
  });
}
