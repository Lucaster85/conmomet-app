// Modelo del documento de un presupuesto (FLOWS.md §97): lo que muestra Ver / Imprimir y lo que se exporta a
// Excel salen de acá, para que no se desincronicen.
import type { Budget, BudgetCurrency, BudgetLaborLine, BudgetMaterialItem } from './api';
import { BUDGET_STATUS_CHIP } from './additionalStatus';
import { formatLaborQuantity } from './laborFormat';
import { formatProjectCode } from './projectCode';
import { richTextToPlain } from './richText';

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

// Con "Unificar ítems": un solo renglón por concepto, con su total sin bonificación.
export interface BudgetDocumentUnified {
  concept: 'Mano de obra' | 'Materiales';
  isLabor: boolean;
  total: Record<BudgetCurrency, number>;
  // Mano de obra: "Rubro: descripción" por línea (o solo el rubro). Materiales: vacío.
  lines: string[];
}

export interface BudgetDocument {
  number: string;
  title: string;
  statusLabel: string;
  // Datos del encabezado, en las dos columnas de la vista.
  leftFields: BudgetDocumentField[];
  rightFields: BudgetDocumentField[];
  // Descripción con formato: el HTML saneado (o el texto viejo) para la vista, y el texto plano para el Excel.
  descriptionHtml: string;
  descriptionPlain: string;
  // Condiciones comerciales propuestas (anticipo y actualización), solo las que están definidas. Vacío = la sección no se imprime (FLOWS.md §110).
  commercialTerms: BudgetDocumentField[];
  labor: BudgetDocumentRow[];
  materials: BudgetDocumentRow[];
  // Si viene, reemplaza a labor, materials y laborDetail (que quedan vacíos).
  unified: BudgetDocumentUnified[] | null;
  laborSubtotal: Record<BudgetCurrency, number>;
  materialsSubtotal: Record<BudgetCurrency, number>;
  laborDiscountPercent: number;
  materialDiscountPercent: number;
  total?: Record<BudgetCurrency, number>;
  // "1 - Rubro - cantidad: descripción", sin precios.
  laborDetail: string[];
  notes: string;
}

// "Anticipo: 40% del total" y "Actualización de precios: IPC INDEC — detalle". Solo lo definido: null = no definido, 0 = sin anticipo, false = sin actualización.
function commercialTermsOf(budget: Budget): BudgetDocumentField[] {
  const terms: BudgetDocumentField[] = [];
  if (budget.advance_percent !== null && budget.advance_percent !== undefined) {
    const percent = Number(budget.advance_percent);
    terms.push({ label: 'Anticipo', value: percent > 0 ? `${percent.toLocaleString('es-AR', { maximumFractionDigits: 2 })}% del total` : 'Sin anticipo' });
  }
  if (budget.allows_adjustment === false) {
    terms.push({ label: 'Actualización de precios', value: 'Sin actualización' });
  } else if (budget.allows_adjustment === true) {
    const name = budget.adjustment_type_name || budget.adjustment_type || '';
    terms.push({ label: 'Actualización de precios', value: [name, budget.adjustment_notes?.trim()].filter(Boolean).join(' — ') });
  }
  return terms;
}

const formatDate = (value: string) => new Date(value).toLocaleDateString('es-AR');

export function buildBudgetDocument(budget: Budget, { unify = !!budget.unify_print_items }: { unify?: boolean } = {}): BudgetDocument {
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
  const laborSubtotal = sumLaborByCurrency(budget.laborLines, budget.currency);
  const materialsSubtotal = sumMaterialsByCurrency(budget.materialItems, budget.currency);

  const document: BudgetDocument = {
    number: budget.number,
    title: budget.title,
    statusLabel: BUDGET_STATUS_CHIP[budget.status]?.label || budget.status,
    leftFields: left,
    rightFields: right,
    descriptionHtml: budget.description || '',
    descriptionPlain: richTextToPlain(budget.description),
    commercialTerms: commercialTermsOf(budget),
    unified: null,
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
    laborSubtotal,
    materialsSubtotal,
    laborDiscountPercent: Number(budget.labor_discount_percent) || 0,
    materialDiscountPercent: Number(budget.material_discount_percent) || 0,
    total: budget.totals_by_currency,
    laborDetail: labor.map((line, i) => `${i + 1} - ${line.itemType?.name} - ${formatLaborQuantity(line)}${line.description ? `: ${line.description}` : ''}`),
    notes: budget.notes || '',
  };

  if (!unify) return document;

  const unified: BudgetDocumentUnified[] = [];
  if (labor.length > 0) {
    unified.push({
      concept: 'Mano de obra',
      isLabor: true,
      total: laborSubtotal,
      lines: labor.map((line) => {
        const rubro = line.itemType?.name || 'Mano de obra';
        const detail = line.description?.trim();
        return detail ? `${rubro}: ${detail}` : rubro;
      }),
    });
  }
  if (document.materials.length > 0) unified.push({ concept: 'Materiales', isLabor: false, total: materialsSubtotal, lines: [] });

  // Las descripciones ya van en el renglón unificado: el Detalle de mano de obra se omite.
  return { ...document, labor: [], materials: [], laborDetail: [], unified };
}
