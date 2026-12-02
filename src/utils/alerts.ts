// Vocabulario compartido de los avisos del tablero con acuse de vista (ver FLOWS.md §36).
// Espejo de api_conmomet/helpers/alertTypes.js — si se suma un tipo, va en los dos lados.

export type AlertType =
  | 'quote_request'
  | 'entity_document'
  | 'oca_budget'
  | 'safety_equipment'
  | 'tool_in_repair'
  | 'salary_advance_deletion'
  | 'loan_change'
  | 'termination_pending_confirm'
  | 'termination_agreement'
  | 'additional_pending_budget'
  | 'additional_assigned'
  | 'budget_awaiting_response'
  | 'contact_inquiry'
  | 'candidate_application'
  | 'candidate_interview'
  | 'budget_without_purchase_order'
  | 'surety_bond'
  | 'fce_rejected'
  | 'fce_adc_pending';

// Orden fijo de la barra de resumen, para que los chips no bailen de lugar según cuál termine de
// cargar primero. De más accionable a más informativo.
export const ALERT_ORDER: AlertType[] = [
  'quote_request',
  'entity_document',
  'oca_budget',
  'safety_equipment',
  'tool_in_repair',
  'salary_advance_deletion',
  'loan_change',
  'termination_pending_confirm',
  'termination_agreement',
  'additional_pending_budget',
  'additional_assigned',
  'budget_awaiting_response',
  'contact_inquiry',
  'candidate_application',
  'candidate_interview',
  'budget_without_purchase_order',
  'surety_bond',
  'fce_rejected',
  'fce_adc_pending',
];

// Etiqueta corta para el chip de la barra (la tarjeta usa su propio título largo).
export const ALERT_SHORT_LABEL: Record<AlertType, string> = {
  quote_request: 'PC',
  entity_document: 'Vencimientos',
  oca_budget: 'OCA a presupuestar',
  safety_equipment: 'EPP',
  tool_in_repair: 'Herramientas',
  salary_advance_deletion: 'Adelantos anulados',
  loan_change: 'Préstamos modificados',
  termination_pending_confirm: 'Egresos a confirmar',
  termination_agreement: 'Cuotas de egreso vencidas',
  additional_pending_budget: 'Adicionales a presupuestar',
  additional_assigned: 'Adicionales asignados',
  budget_awaiting_response: 'Presupuestos sin respuesta',
  contact_inquiry: 'Consultas web',
  candidate_application: 'Postulaciones nuevas',
  candidate_interview: 'Entrevistas',
  budget_without_purchase_order: 'Presupuestos sin OC',
  surety_bond: 'Cauciones',
  fce_rejected: 'FCE rechazadas',
  fce_adc_pending: 'FCE para el ADC',
};

// Cuántos items no vistos se muestran en una tarjeta antes de resumir el resto en "y N más".
// El punto de todo el flujo es que el tablero no crezca sin límite: sin tope, 10 PC no vistos
// vuelven a dar la pantalla gigante que esto viene a resolver.
export const MAX_VISIBLE_ITEMS = 5;

/**
 * Un item del detalle de un aviso: su id (lo que se guarda como `entity_id`) y su revisión.
 *
 * La revisión es un string OPACO para el backend: la calcula cada aviso con los datos que ya
 * recibe, y define qué significa "cambió algo relevante" para él. Si difiere de la guardada, el
 * item vuelve a mostrarse aunque esté marcado como visto — así marcar visto no entierra
 * novedades (te comentaron el PC, el documento pasó de por-vencer a vencido).
 *
 * Tope de 80 caracteres: es el largo de la columna, y el backend rechaza con 400 lo que pase de
 * ahí en vez de truncar en silencio (truncar dejaría el item reapareciendo para siempre, porque
 * la revisión guardada nunca volvería a coincidir con la calculada).
 */
export interface AlertItemRef {
  entity_id: number;
  revision: string;
}
