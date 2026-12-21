// Exportación de un presupuesto a Excel (FLOWS.md §97). Usa el mismo modelo que Ver / Imprimir
// (budgetDocument.ts). Es un formato básico, para validarlo con el cliente y ajustarlo después.
import type ExcelJSType from 'exceljs';
import type { BudgetCurrency } from './api';
import { BUDGET_TAGLINE, BudgetDocument, BudgetDocumentRow } from './budgetDocument';

export interface BudgetExcelOptions {
  logo?: { data: ArrayBuffer; extension: 'png' | 'jpeg'; width: number; height: number } | null;
  // Rótulo de ambiente de pruebas, el mismo que sale en la impresión.
  environmentLabel?: string | null;
}

const COLUMN_WIDTHS = [50, 22, 20, 20];
const TOTAL_WIDTH = COLUMN_WIDTHS.reduce((a, b) => a + b, 0);
const LINE_HEIGHT = 15;
const LOGO_HEIGHT = 50;
const MONEY_FORMAT: Record<BudgetCurrency, string> = { ARS: '"$"#,##0.00', USD: '"US$"#,##0.00' };
const FONT = { name: 'Calibri', size: 11 };
const thin = { style: 'thin' as const, color: { argb: 'FFBBBBBB' } };
const BORDER = { top: thin, left: thin, bottom: thin, right: thin };

// Excel no ajusta solo el alto de las celdas con texto largo (menos aún si están combinadas).
const textHeight = (text: string, width: number) =>
  LINE_HEIGHT * text.split('\n').reduce((lines, part) => lines + Math.max(1, Math.ceil(part.length / width)), 0);

const currenciesWithAmount = (totals?: Record<BudgetCurrency, number>): [BudgetCurrency, number][] => {
  const list = (['ARS', 'USD'] as BudgetCurrency[]).filter((c) => totals?.[c]).map((c) => [c, totals![c]] as [BudgetCurrency, number]);
  return list.length > 0 ? list : [['ARS', 0]];
};

export function buildBudgetWorkbook(ExcelJS: typeof ExcelJSType, doc: BudgetDocument, options: BudgetExcelOptions = {}) {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet('Presupuesto', {
    pageSetup: { paperSize: 9, orientation: 'portrait', fitToPage: true, fitToWidth: 1, fitToHeight: 0, margins: { left: 0.4, right: 0.4, top: 0.5, bottom: 0.5, header: 0.2, footer: 0.2 } },
    views: [{ showGridLines: false }],
  });
  COLUMN_WIDTHS.forEach((width, i) => { sheet.getColumn(i + 1).width = width; });

  let row = 1;
  const merged = (text: string, style: Partial<ExcelJSType.Style> = {}) => {
    sheet.mergeCells(row, 1, row, 4);
    const cell = sheet.getCell(row, 1);
    cell.value = text;
    cell.style = { alignment: { wrapText: true, vertical: 'top' }, ...style };
    sheet.getRow(row).height = textHeight(text, TOTAL_WIDTH);
    row += 1;
  };

  if (options.environmentLabel) {
    merged(options.environmentLabel.toUpperCase(), { font: { bold: true }, alignment: { horizontal: 'center' }, border: BORDER });
  }

  // Encabezado: logo a la izquierda; "PRESUPUESTO", número y estado a la derecha.
  const headerTop = row;
  if (options.logo) {
    const imageId = workbook.addImage({ buffer: options.logo.data, extension: options.logo.extension });
    const width = Math.round((options.logo.width / options.logo.height) * LOGO_HEIGHT) || LOGO_HEIGHT;
    sheet.addImage(imageId, { tl: { col: 0, row: headerTop - 1 }, ext: { width, height: LOGO_HEIGHT } });
  }
  [['PRESUPUESTO', 16], [`Nº: ${doc.number}`, 12], [doc.statusLabel, 10]].forEach(([text, size], i) => {
    sheet.mergeCells(headerTop + i, 3, headerTop + i, 4);
    const cell = sheet.getCell(headerTop + i, 3);
    cell.value = text as string;
    cell.font = { bold: i < 2, size: size as number };
    cell.alignment = { horizontal: 'right' };
  });
  [22, 18, 16].forEach((height, i) => { sheet.getRow(headerTop + i).height = height; });
  row = headerTop + 3;
  merged(BUDGET_TAGLINE, { font: { size: 9 }, border: { bottom: { style: 'medium' } } });
  row += 1;

  merged(doc.title, { font: { bold: true, size: 14 }, alignment: { wrapText: true, vertical: 'top' } });

  // Datos en dos columnas, como en la vista: izquierda en A:B, derecha en C:D.
  const field = (r: number, col: number, label: string, value: string) => {
    sheet.mergeCells(r, col, r, col + 1);
    const cell = sheet.getCell(r, col);
    // Sin nombre de fuente, los tramos de texto enriquecido salen con otra tipografía que el resto.
    cell.value = { richText: [{ font: { ...FONT, bold: true }, text: `${label}: ` }, { font: FONT, text: value }] };
    cell.alignment = { wrapText: true, vertical: 'top' };
  };
  const fieldRows = Math.max(doc.leftFields.length, doc.rightFields.length);
  for (let i = 0; i < fieldRows; i += 1) {
    const left = doc.leftFields[i];
    const right = doc.rightFields[i];
    if (left) field(row, 1, left.label, left.value);
    if (right) field(row, 3, right.label, right.value);
    sheet.getRow(row).height = Math.max(
      left ? textHeight(`${left.label}: ${left.value}`, COLUMN_WIDTHS[0] + COLUMN_WIDTHS[1]) : LINE_HEIGHT,
      right ? textHeight(`${right.label}: ${right.value}`, COLUMN_WIDTHS[2] + COLUMN_WIDTHS[3]) : LINE_HEIGHT,
    );
    row += 1;
  }
  // La descripción va en texto plano (saltos de línea; viñetas como "• "): el formato del editor no se lleva al Excel.
  if (doc.descriptionPlain) { row += 1; merged(doc.descriptionPlain); }

  const heading = (text: string) => { row += 1; merged(text, { font: { bold: true, size: 12 } }); };

  const table = (title: string, headers: string[], rows: BudgetDocumentRow[]) => {
    if (rows.length === 0) return;
    heading(title);
    headers.forEach((text, i) => {
      const cell = sheet.getCell(row, i + 1);
      cell.value = text;
      cell.style = { font: { bold: true }, border: BORDER, alignment: { horizontal: i === 0 ? 'left' : 'right' }, fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEDEDED' } } };
    });
    row += 1;
    rows.forEach((item) => {
      [item.name, item.quantity, item.unitPrice, item.total].forEach((value, i) => {
        const cell = sheet.getCell(row, i + 1);
        cell.value = value;
        cell.style = {
          border: BORDER,
          alignment: { vertical: 'top', wrapText: i === 0, horizontal: i === 0 ? 'left' : 'right' },
          ...(i >= 2 ? { numFmt: MONEY_FORMAT[item.currency] } : {}),
        };
      });
      sheet.getRow(row).height = textHeight(item.name, COLUMN_WIDTHS[0]);
      row += 1;
    });
  };
  // "Unificar ítems": Concepto en A:C y el total en D. Con dos monedas, una fila por moneda y el concepto
  // combinado en vertical.
  if (doc.unified && doc.unified.length > 0) {
    row += 1;
    const header = (col: number, text: string, horizontal: 'left' | 'right') => {
      const cell = sheet.getCell(row, col);
      cell.value = text;
      cell.style = { font: { bold: true }, border: BORDER, alignment: { horizontal }, fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEDEDED' } } };
    };
    sheet.mergeCells(row, 1, row, 3);
    header(1, 'Concepto', 'left');
    header(4, 'Total', 'right');
    row += 1;
    doc.unified.forEach((item) => {
      const amounts = currenciesWithAmount(item.total);
      const last = row + amounts.length - 1;
      sheet.mergeCells(row, 1, last, 3);
      const cell = sheet.getCell(row, 1);
      cell.value = { richText: [{ font: { ...FONT, bold: true }, text: item.concept }, ...(item.lines.length > 0 ? [{ font: FONT, text: `\n${item.lines.join('\n')}` }] : [])] };
      cell.style = { border: BORDER, alignment: { vertical: 'top', wrapText: true } };
      const height = textHeight([item.concept, ...item.lines].join('\n'), COLUMN_WIDTHS[0] + COLUMN_WIDTHS[1] + COLUMN_WIDTHS[2]);
      amounts.forEach(([currency, value], i) => {
        const total = sheet.getCell(row + i, 4);
        total.value = value;
        total.style = { border: BORDER, alignment: { vertical: 'top', horizontal: 'right' }, numFmt: MONEY_FORMAT[currency] };
        sheet.getRow(row + i).height = Math.max(LINE_HEIGHT, Math.ceil(height / amounts.length));
      });
      row = last + 1;
    });
  }

  table('Mano de Obra', ['Rubro', 'Cantidad', 'Valor Unitario', 'Total'], doc.labor);
  table('Materiales', ['Descripción', 'Cantidad', 'Precio Unitario', 'Total'], doc.materials);

  // Totales: etiqueta en C, importe en D. Con dos monedas, una fila por moneda.
  row += 1;
  const totalRow = (label: string, value: number | string, currency?: BudgetCurrency, bold = false) => {
    const labelCell = sheet.getCell(row, 3);
    labelCell.value = label;
    labelCell.alignment = { horizontal: 'right' };
    labelCell.font = { bold };
    const cell = sheet.getCell(row, 4);
    cell.value = value;
    cell.alignment = { horizontal: 'right' };
    cell.font = { bold, size: bold ? 12 : 11 };
    if (currency) cell.numFmt = MONEY_FORMAT[currency];
    row += 1;
  };
  currenciesWithAmount(doc.laborSubtotal).forEach(([c, v]) => totalRow('Mano de obra', v, c));
  if (doc.laborDiscountPercent > 0) totalRow('Bonificación mano de obra', `${doc.laborDiscountPercent}%`);
  currenciesWithAmount(doc.materialsSubtotal).forEach(([c, v]) => totalRow('Materiales', v, c));
  if (doc.materialDiscountPercent > 0) totalRow('Bonificación material', `${doc.materialDiscountPercent}%`);
  currenciesWithAmount(doc.total).forEach(([c, v]) => totalRow('Total + IVA', v, c, true));

  if (doc.laborDetail.length > 0) {
    heading('Detalle de mano de obra');
    doc.laborDetail.forEach((line) => merged(line));
  }
  // Condiciones comerciales propuestas (FLOWS.md §110): solo las definidas, antes de las notas.
  if (doc.commercialTerms.length > 0) {
    heading('Condiciones comerciales');
    doc.commercialTerms.forEach((term) => merged(`${term.label}: ${term.value}`));
  }
  if (doc.notes) {
    heading('Notas internas');
    merged(doc.notes);
  }

  return workbook;
}

// El logo de la marca (FLOWS.md §81). Si falla, el Excel sale sin logo.
async function loadLogo(): Promise<BudgetExcelOptions['logo']> {
  try {
    const response = await fetch('/brand/logo.png');
    if (!response.ok) return null;
    const blob = await response.blob();
    const bitmap = await createImageBitmap(blob);
    return { data: await blob.arrayBuffer(), extension: blob.type === 'image/jpeg' ? 'jpeg' : 'png', width: bitmap.width, height: bitmap.height };
  } catch {
    return null;
  }
}

export async function exportBudgetExcel(doc: BudgetDocument, options: { environmentLabel?: string | null } = {}) {
  // Se carga recién al exportar, para no sumar peso a la página.
  const mod = await import('exceljs');
  const ExcelJS = ((mod as unknown as { default?: typeof ExcelJSType }).default ?? mod) as typeof ExcelJSType;
  const workbook = buildBudgetWorkbook(ExcelJS, doc, { ...options, logo: await loadLogo() });
  const buffer = await workbook.xlsx.writeBuffer();

  const url = URL.createObjectURL(new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = `${doc.number}.xlsx`;
  link.click();
  URL.revokeObjectURL(url);
}
