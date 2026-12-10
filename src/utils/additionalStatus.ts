import { AdditionalStage, Project } from './api';

export const BUDGET_STATUS_CHIP: Record<string, { label: string; color: 'default' | 'info' | 'success' | 'error' }> = {
  draft: { label: 'Borrador', color: 'default' },
  sent: { label: 'Enviado', color: 'info' },
  approved: { label: 'Aprobado', color: 'success' },
  rejected: { label: 'Rechazado', color: 'error' },
};

export const PROJECT_STATUS_LABELS: Record<Project['status'], string> = {
  draft: 'Borrador',
  active: 'Activo',
  paused: 'Pausado',
  completed: 'Completado',
  cancelled: 'Cancelado',
};

// Pestañas del listado de Adicionales, en orden (FLOWS.md §96).
export const ADDITIONAL_TABS: { key: AdditionalStage; label: string; dateLabel: string; empty: string }[] = [
  { key: 'active', label: 'Activos', dateLabel: 'Inicio', empty: 'No hay adicionales activos' },
  { key: 'to_budget', label: 'Para presupuestar', dateLabel: 'Fin', empty: 'No hay adicionales para presupuestar' },
  { key: 'sent', label: 'Enviados', dateLabel: 'Enviado', empty: 'No hay presupuestos de adicionales esperando respuesta' },
  { key: 'approved', label: 'Aprobados', dateLabel: 'Aprobado', empty: 'No hay adicionales aprobados' },
  { key: 'cancelled', label: 'Cancelados', dateLabel: 'Inicio', empty: 'No hay adicionales cancelados' },
];

export const toAdditionalStage = (value: string | null): AdditionalStage =>
  ADDITIONAL_TABS.find((t) => t.key === value)?.key || 'active';

// Fecha de hoy como YYYY-MM-DD en hora local, para el default de las fechas de inicio.
export const todayLocal = () => new Date().toLocaleDateString('en-CA');
