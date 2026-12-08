// Cuotas flexibles de préstamos (FLOWS.md §92): textos y totales a partir de las cuotas que manda la
// API. La lógica de la cola vive solo en el backend (api_conmomet/services/loanCarryover.js); las
// vistas previas se le piden a la API.
import type { Loan, LoanDue, LoanInstallment, PayrollLoanInstallment } from './api';

type Currency = 'ARS' | 'USD';

const MONTHS = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];

const sum = (values: Array<number | string | null | undefined>) =>
  Math.round(values.reduce<number>((total, v) => total + Math.round(Number(v || 0) * 100), 0)) / 100;

export const formatLoanMoney = (amount: number | string, currency: Currency = 'ARS') =>
  currency === 'USD'
    ? `USD ${Number(amount).toLocaleString('en-US', { minimumFractionDigits: 2 })}`
    : `$${Number(amount).toLocaleString('es-AR', { minimumFractionDigits: 2 })}`;

/** "1ª Q. Julio 2026" */
export const shortQuincena = (due: LoanDue) =>
  `${due.due_period_type === 'first_half' ? '1ª Q.' : '2ª Q.'} ${MONTHS[due.due_month - 1]} ${due.due_year}`;

/** "la 1ª quincena de julio de 2026" */
export const quincenaPhrase = (due: LoanDue) =>
  `la ${due.due_period_type === 'first_half' ? '1ª' : '2ª'} quincena de ${MONTHS[due.due_month - 1].toLowerCase()} de ${due.due_year}`;

export const dueIndex = (due: LoanDue) =>
  due.due_year * 24 + (due.due_month - 1) * 2 + (due.due_period_type === 'second_half' ? 1 : 0);

export const installmentTitle = (
  inst: { kind?: string; installment_number: number },
  numInstallments?: number | null,
) => {
  if (inst.kind === 'carryover') return `Saldo postergado (cuota ${inst.installment_number})`;
  return numInstallments ? `Cuota ${inst.installment_number}/${numInstallments}` : `Cuota ${inst.installment_number}`;
};

/** Lo efectivamente cobrado de una cuota, en la moneda del préstamo (0 si está pendiente o postergada). */
export const paidOf = (inst: Pick<LoanInstallment, 'status' | 'paid_amount' | 'total_amount'>) => {
  if (inst.status === 'deducted' || inst.status === 'partial' || inst.status === 'prepaid') {
    return Number(inst.paid_amount ?? inst.total_amount);
  }
  return 0;
};

type StatusChip = { label: string; color: 'default' | 'success' | 'warning' | 'info' | 'primary' };

const INSTALLMENT_STATUS: Record<LoanInstallment['status'], StatusChip> = {
  scheduled: { label: 'Pendiente', color: 'default' },
  deducted: { label: 'Pagada', color: 'success' },
  partial: { label: 'Parcial', color: 'warning' },
  deferred: { label: 'Postergada', color: 'warning' },
  prepaid: { label: 'Liquidada', color: 'info' },
  cancelled: { label: 'Cancelada', color: 'default' },
};

/**
 * La cuota ya se descontó en una liquidación que todavía no se pagó (borrador o confirmada). El saldo
 * del préstamo ya la contempla, pero la plata todavía no se le retuvo al empleado y puede cambiar.
 */
export const isInPayroll = (inst: Pick<LoanInstallment, 'payrollEntry'>) =>
  !!inst.payrollEntry && inst.payrollEntry.status !== 'paid';

/** Estado que se muestra de una cuota: el suyo, teniendo en cuenta el de su liquidación. */
export function installmentStatus(inst: Pick<LoanInstallment, 'status' | 'payrollEntry'>): StatusChip {
  const status = INSTALLMENT_STATUS[inst.status];
  if (!isInPayroll(inst) || inst.status === 'scheduled' || inst.status === 'cancelled') return status;
  if (inst.status === 'partial' || inst.status === 'deferred') return { ...status, label: `${status.label} · en liquidación` };
  return { label: 'En liquidación', color: 'primary' };
}

/** "En la 2ª Q. Marzo 2026 (borrador)", o vacío si la cuota no está en una liquidación sin pagar. */
export function payrollNote(inst: Pick<LoanInstallment, 'payrollEntry'>) {
  const period = inst.payrollEntry?.payPeriod;
  if (!isInPayroll(inst) || !period) return '';
  const label = period.type === 'final'
    ? `liquidación final de ${MONTHS[period.month - 1]} ${period.year}`
    : shortQuincena({ due_year: period.year, due_month: period.month, due_period_type: period.type as LoanDue['due_period_type'] });
  return `En la ${label} (${inst.payrollEntry!.status === 'draft' ? 'borrador' : 'confirmada'})`;
}

/** Lo que una liquidación tiene de un préstamo. */
export interface EntryLoan {
  loanId: number;
  currency: Currency;
  numInstallments: number | null;
  rows: PayrollLoanInstallment[];
  due: number;
  paid: number;
  deferredBalance: number;
  reason: string | null;
}

export function summarizeEntryLoans(rows: PayrollLoanInstallment[] = []): EntryLoan[] {
  const byLoan = new Map<number, PayrollLoanInstallment[]>();
  rows.forEach((r) => byLoan.set(r.loan_id, [...(byLoan.get(r.loan_id) || []), r]));
  return [...byLoan.entries()].map(([loanId, loanRows]) => ({
    loanId,
    currency: loanRows[0].loan?.currency || 'ARS',
    numInstallments: loanRows[0].loan?.num_installments ?? null,
    rows: loanRows,
    due: sum(loanRows.map((r) => r.total_amount)),
    paid: sum(loanRows.map(paidOf)),
    deferredBalance: Number(loanRows[0].loan?.deferred_balance || 0),
    reason: loanRows.find((r) => r.adjustment_reason)?.adjustment_reason || null,
  }));
}

/** Marca de la liquidación en la grilla: se pagó una parte, o nada. */
export function entryLoanFlag(rows: PayrollLoanInstallment[] = []): 'Parcial' | 'Postergada' | null {
  if (!rows.some((r) => r.status === 'partial' || r.status === 'deferred')) return null;
  return rows.every((r) => r.status === 'deferred') ? 'Postergada' : 'Parcial';
}

export function loanPlanSummary(loan: Pick<Loan, 'installments' | 'interestApplications'>) {
  const rows = loan.installments || [];
  const pending = rows.filter((r) => r.status === 'scheduled');
  const queue = pending.filter((r) => r.kind === 'carryover');
  const last = (list: LoanInstallment[]) =>
    list.reduce<LoanInstallment | null>((max, r) => (!max || dueIndex(r) > dueIndex(max) ? r : max), null);
  return {
    paid: sum(rows.filter((r) => !isInPayroll(r)).map(paidOf)),
    inPayroll: sum(rows.filter(isInPayroll).map(paidOf)),
    pending: sum(pending.map((r) => r.total_amount)),
    pendingCount: pending.length,
    deferred: sum(queue.map((r) => r.total_amount)),
    interest: sum((loan.interestApplications || [])
      .filter((a) => a.status !== 'cancelled' && a.base_type !== 'remaining_balance')
      .map((a) => a.interest_amount)),
    endsAt: last(pending),
    originalEndsAt: last(rows.filter((r) => r.kind !== 'carryover')),
  };
}

const ending = (pendingCount: number, lastDue: LoanDue | null) =>
  lastDue ? ` Te quedan ${pendingCount} cuota(s), terminás en ${quincenaPhrase(lastDue)}.` : '';

export const deductionWhatsAppMessage = (data: {
  name: string; paid: number; carried: number; currency: Currency; pendingCount: number; lastDue: LoanDue | null;
}) =>
  `Hola ${data.name}, ${data.paid > 0
    ? `esta quincena se te descontaron ${formatLoanMoney(data.paid, data.currency)} del préstamo; los ${formatLoanMoney(data.carried, data.currency)} restantes se cobran al final.`
    : `esta quincena no se te descuenta la cuota del préstamo (${formatLoanMoney(data.carried, data.currency)}); se cobra al final.`}${ending(data.pendingCount, data.lastDue)}`;

export const interestWhatsAppMessage = (data: {
  name: string; interest: number; currency: Currency; pendingCount: number; lastDue: LoanDue | null;
}) =>
  `Hola ${data.name}, se sumó un interés de ${formatLoanMoney(data.interest, data.currency)} por postergación a tu préstamo; se cobra al final.${ending(data.pendingCount, data.lastDue)}`;
