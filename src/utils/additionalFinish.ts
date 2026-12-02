import type { Additional } from './api';

// "Notificar finalización" (FLOWS.md §50). Se puede usar mientras el adicional no esté cancelado y
// su presupuesto vigente siga en borrador: con el presupuesto ya enviado no hay nada que cerrar.
// Sobre uno ya Completado también vale — es la forma de cambiar los responsables.
export function canNotifyFinish(additional: Pick<Additional, 'status' | 'current_budget'>): boolean {
  return additional.status !== 'cancelled' && additional.current_budget?.status === 'draft';
}

// La finalización está notificada y vigente: completado y con finish_notified_at. Los responsables
// actuales son, entonces, gerencia (§50); si no, son a quienes se les asignó el adicional (§88).
export function isFinishNotified(additional: Pick<Additional, 'status' | 'finish_notified_at'>): boolean {
  return additional.status === 'completed' && !!additional.finish_notified_at;
}

// Asignar / reasignar responsables (FLOWS.md §88): no en completado (ahí se usa "Notificar
// finalización") ni en cancelado. El permiso (additionals_update) lo chequea quien lo llama.
export function canAssign(additional: Pick<Additional, 'status'>): boolean {
  return additional.status !== 'completed' && additional.status !== 'cancelled';
}

// "Nombre Apellido, Nombre Apellido" de los responsables actuales.
export function assigneesLabel(additional: Pick<Additional, 'budgetAssignees'>): string {
  return (additional.budgetAssignees || []).map((u) => `${u.name} ${u.lastname}`).join(', ');
}
