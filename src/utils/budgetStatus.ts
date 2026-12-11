// Estados del presupuesto como se muestran en pantalla (listado y vista Ver / Imprimir).
export const BUDGET_STATUS_LABELS: Record<string, { label: string; color: 'default' | 'info' | 'success' | 'error' }> = {
  draft: { label: 'Borrador', color: 'default' },
  sent: { label: 'Enviado', color: 'info' },
  approved: { label: 'Aprobado', color: 'success' },
  rejected: { label: 'Rechazado', color: 'error' },
};
