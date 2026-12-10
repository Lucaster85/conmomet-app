// Modelo del documento de un presupuesto (FLOWS.md §97): lo que muestra Ver / Imprimir y lo que se exporta a
// Excel salen de acá, para que no se desincronicen.
import type { Budget, BudgetCurrency, BudgetLaborLine, BudgetMaterialItem } from './api';
import { BUDGET_STATUS_CHIP } from './additionalStatus';
import { formatLaborQuantity } from './laborFormat';
import { formatProjectCode } from './projectCode';

export const BUDGET_TAGLINE = 'Servicios Metalúrgicos e Industriales';

export function formatMoney(value: number | string, currency: BudgetCurrency) {
  const symbol = currency === 'USD' ? 'US$' : '$';
  return `${symbol}${(Number(value) || 0).toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

// Subtotales "brutos" (sin bonificación) — totals_by_currency ya viene neto de bonificación desde el backend
// (ver FLOWS.md). Los DECIMAL de Sequelize llegan como string (estimated_total/total_price): Number() es
// obligatorio, sino `totals[currency] += "7.50"` concatena en vez de sumar.
export function sumLaborByCurrency(lines: BudgetLaborLine[] | undefined, defaultCurrency: BudgetCurrency): Record<BudgetCurrency, number> {
  const totals: Record<BudgetCurrency, number> = { ARS: 0, USD: 0 };
  for (const l of lines || []) {
    const currency = (l.currency || defaultCurrency) as BudgetCurrency;
    totals[currency] += Number(l.estimated_total) || 0;
  }
  return totals;
}
export function sumMaterialsByCurrency(items: BudgetMaterialItem[] | undefined, defaultCurrency: BudgetCurrency): Record<BudgetCurrency, number> {
  const totals: Record<BudgetCurrency, number> = { ARS: 0, USD: 0 };
  for (const m of items || []) {
    const currency = (m.currency || defaultCurrency) as BudgetCurrency;
    totals[currency] += Number(m.total_price) || 0;
  }
  return totals;
}

export function formatTotals(totals?: Record<BudgetCurrency, number>) {
  if (!totals) return '—';
  const parts: string[] = [];
  if (totals.ARS) parts.push(formatMoney(totals.ARS, 'ARS'));
  if (totals.USD) parts.push(formatMoney(totals.USD, 'USD'));
  return parts.length > 0 ? parts.join(' + ') : formatMoney(0, 'ARS');
}

export interface BudgetDocumentField {
  label: string;
  value: string;
}

export interface BudgetDocumentRow {
  // Rubro (mano de obra) o descripción (material).
  name: string;
  quantity: string;
  unitPrice: number;
  total: number;
  currency: BudgetCurrency;
}

export interface BudgetDocument {
  number: string;
  title: string;
  statusLabel: string;
  // Datos del encabezado, en las dos columnas de la vista.
  leftFields: BudgetDocumentField[];
  rightFields: BudgetDocumentField[];
  description: string;
  labor: BudgetDocumentRow[];
  materials: BudgetDocumentRow[];
  laborSubtotal: Record<BudgetCurrency, number>;
  materialsSubtotal: Record<BudgetCurrency, number>;
  laborDiscountPercent: number;
  materialDiscountPercent: number;
  total?: Record<BudgetCurrency, number>;
  // "1 - Rubro - cantidad: descripción", sin precios.
  laborDetail: string[];
  notes: string;
}

const formatDate = (value: string) => new Date(value).toLocaleDateString('es-AR');

export function buildBudgetDocument(budget: Budget): BudgetDocument {
  const left: BudgetDocumentField[] = [{ label: 'Cliente', value: budget.client?.razonSocial || '' }];
  const add = (list: BudgetDocumentField[], label: string, value: string | null | undefined) => {
    if (value) list.push({ label, value });
  };
  add(left, 'Planta', budget.plant?.name);
  if (budget.parentProject) add(left, 'Adicional de', `${budget.parentProject.code} - ${budget.parentProject.name}`);
  if (budget.project?.is_additional) add(left, 'Adicional', `${formatProjectCode(budget.project)} - ${budget.project.name}`);
  if (budget.existingProject) add(left, 'Vinculado a', `${budget.existingProject.code} - ${budget.existingProject.name}`);
  add(left, 'N° OT', budget.work_order_number);
  add(left, 'Pedido de Cotización', budget.quoteRequest?.number);
  add(left, 'N° Cotización Cliente', budget.quoteRequest?.client_quote_number);
  add(left, 'N° Pres. Cliente', budget.client_budget_number);

  const right: BudgetDocumentField[] = [{ label: 'Fecha', value: formatDate(budget.createdAt) }];
  const approver = budget.approvedBySupervisor;
  if (budget.status === 'approved' && approver) {
    add(right, 'Aprobado por', `${approver.lastname}, ${approver.name}${budget.approved_at ? ` — ${formatDate(budget.approved_at)}` : ''}`);
  }
  if (budget.project && !budget.existingProject) add(right, 'Proyecto generado', budget.project.code);
  // El responsable de seguimiento es interno: no forma parte del documento.

  const labor = budget.laborLines || [];

  return {
    number: budget.number,
    title: budget.title,
    statusLabel: BUDGET_STATUS_CHIP[budget.status]?.label || budget.status,
    leftFields: left,
    rightFields: right,
    description: budget.description || '',
    labor: labor.map((line) => ({
      name: line.itemType?.name || '',
      quantity: formatLaborQuantity(line),
      unitPrice: Number(line.unit_price) || 0,
      total: Number(line.estimated_total) || 0,
      currency: (line.currency || budget.currency) as BudgetCurrency,
    })),
    materials: (budget.materialItems || []).map((item) => ({
      name: item.description,
      quantity: `${item.quantity} ${item.materialUnit?.label || ''}`.trim(),
      unitPrice: Number(item.unit_price) || 0,
      total: Number(item.total_price) || 0,
      currency: (item.currency || budget.currency) as BudgetCurrency,
    })),
    laborSubtotal: sumLaborByCurrency(budget.laborLines, budget.currency),
    materialsSubtotal: sumMaterialsByCurrency(budget.materialItems, budget.currency),
    laborDiscountPercent: Number(budget.labor_discount_percent) || 0,
    materialDiscountPercent: Number(budget.material_discount_percent) || 0,
    total: budget.totals_by_currency,
    laborDetail: labor.map((line, i) => `${i + 1} - ${line.itemType?.name} - ${formatLaborQuantity(line)}${line.description ? `: ${line.description}` : ''}`),
    notes: budget.notes || '',
  };
}
