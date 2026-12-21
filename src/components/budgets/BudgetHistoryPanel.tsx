'use client';
import React, { useEffect, useState } from 'react';
import {
  Box, Button, Card, Stack, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Typography,
} from '@mui/material';
import { useAdjustmentTypes } from '../../utils/useAdjustmentTypes';
import {
  BudgetHistoryEntry, BudgetHistoryFieldsContext, BudgetHistoryLine, BudgetHistoryLinesContext, BudgetService,
} from '../../utils/api';

// Historial de cambios de un presupuesto (ver FLOWS.md §35, Etapa 3) — se usa tanto en el
// diálogo de edición como en Ver/Imprimir, para que sea visible aunque no se tenga permiso de
// edición (el responsable que armó el presupuesto tiene que poder ver que le borraron
// materiales sin poder editar nada).
const FIELD_LABELS: Record<string, string> = {
  fields: 'Datos generales',
  labor_lines: 'Mano de obra',
  material_items: 'Materiales',
  status: 'Estado',
  totals_by_currency: 'Totales',
  discount_percent: 'Bonificación',
  client_budget_number: 'N° de presupuesto del cliente',
};

const STATUS_VALUE_LABELS: Record<string, string> = {
  draft: 'Borrador', sent: 'Enviado', approved: 'Aprobado', rejected: 'Rechazado',
};

function formatMoneyShort(value: number, currency?: string | null) {
  const symbol = currency === 'USD' ? 'US$' : '$';
  return `${symbol}${Number(value).toLocaleString('es-AR', { maximumFractionDigits: 2 })}`;
}

// Una línea de mano de obra o de material, ya pelada por permiso (ver BudgetHistoryLine) — el
// nombre viene de item_type (mano de obra) o description (materiales), nunca los dos.
function formatLine(line: BudgetHistoryLine): string {
  const name = line.item_type || line.description || 'línea';
  const qty = `${line.quantity}${line.material_unit ? ` ${line.material_unit}` : ''}`;
  const price = line.unit_price != null ? ` · ${formatMoneyShort(line.unit_price, line.currency)}` : '';
  return `${name} (${qty}${price})`;
}

// Una línea del detalle de una entrada. Si el cambio es un texto largo (la descripción, un detalle, las notas), la línea sale resumida y `detail` trae el antes y
// el después completos, que se despliegan con un click (FLOWS.md §110).
type SummaryLine = { text: string; detail?: { before: string; after: string } };

const PREVIEW_MAX = 60;
const showValue = (v: unknown) => (v === null || v === undefined || v === '' ? '—' : String(v));
// Primera línea, cortada: lo suficiente para reconocer de qué cambio se trata.
const preview = (value: string) => {
  const first = value.split('\n')[0];
  return first.length > PREVIEW_MAX || value.includes('\n') ? `${first.slice(0, PREVIEW_MAX).trimEnd()}…` : first;
};
const isLong = (value: string) => value.length > PREVIEW_MAX || value.includes('\n');

// Cambio de un campo de texto: corto se muestra entero; largo, resumido y con el detalle para desplegar.
function textChange(label: string, before: unknown, after: unknown): SummaryLine {
  const b = showValue(before);
  const a = showValue(after);
  if (!isLong(b) && !isLong(a)) return { text: `${label}: "${b}" → "${a}"` };
  return { text: `${label}: "${preview(b)}" → "${preview(a)}"`, detail: { before: b, after: a } };
}

function HistoryLine({ line }: { line: SummaryLine }) {
  const [open, setOpen] = useState(false);
  return (
    <Box sx={{ mt: 0.25 }}>
      <Typography variant="body2" sx={{ overflowWrap: 'anywhere' }}>
        {line.text}
        {line.detail && (
          <Button size="small" sx={{ ml: 0.5, py: 0, minWidth: 0, textTransform: 'none' }} onClick={() => setOpen((v) => !v)} aria-expanded={open}>
            {open ? 'Ocultar detalle' : 'Ver detalle'}
          </Button>
        )}
      </Typography>
      {line.detail && open && (
        <Stack spacing={1} sx={{ mt: 0.5, p: 1, border: 1, borderColor: 'divider', borderRadius: 1, bgcolor: 'action.hover' }}>
          {([['Antes', line.detail.before], ['Después', line.detail.after]] as const).map(([title, value]) => (
            <Box key={title}>
              <Typography variant="caption" fontWeight={700} color="text.secondary">{title}</Typography>
              <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', maxHeight: 240, overflowY: 'auto' }}>{value}</Typography>
            </Box>
          ))}
        </Stack>
      )}
    </Box>
  );
}

type FieldChange = { field: string; before: unknown; after: unknown };

// Cambios de datos generales con etiqueta legible (FLOWS.md §110): "Anticipo: 40% → 30%", "Actualización: IPC INDEC → UOCRA". Lo demás se muestra como siempre.
// La descripción llega como texto plano (el servidor compara y guarda el diff sin HTML).
function describeFieldChange(c: FieldChange, nameOf: (key: string) => string): SummaryLine {
  const empty = (v: unknown) => v === null || v === undefined || v === '';
  const text = (v: unknown, fmt: (x: unknown) => string = String) => (empty(v) ? 'No definido' : fmt(v));
  switch (c.field) {
    case 'advance_percent':
      return { text: `Anticipo: ${text(c.before, (v) => `${v}%`)} → ${text(c.after, (v) => `${v}%`)}` };
    case 'allows_adjustment': {
      const fmt = (v: unknown) => (v === true || v === 'true' ? 'Con actualización' : 'Sin actualización');
      return { text: `Actualización de precios: ${text(c.before, fmt)} → ${text(c.after, fmt)}` };
    }
    case 'adjustment_type':
      return { text: `Actualización: ${text(c.before, (v) => nameOf(String(v)))} → ${text(c.after, (v) => nameOf(String(v)))}` };
    case 'adjustment_notes':
      return textChange('Detalle de la actualización', c.before, c.after);
    case 'description':
      return textChange('Descripción', c.before, c.after);
    case 'notes':
      return textChange('Notas', c.before, c.after);
    default:
      return textChange(c.field, c.before, c.after);
  }
}

// Resume el `context` ya pelado de una entrada en líneas de texto cortas — null cuando el
// campo entero está redactado por permiso (totals_by_currency/discount_percent).
function summarize(entry: BudgetHistoryEntry, nameOf: (key: string) => string): SummaryLine[] {
  return summarizeRaw(entry, nameOf).map((line) => (typeof line === 'string' ? { text: line } : line));
}

function summarizeRaw(entry: BudgetHistoryEntry, nameOf: (key: string) => string): (string | SummaryLine)[] {
  // El nombre del archivo ya va en el título.
  if (entry.field_changed === 'attachment' || entry.field_changed === 'approval_file' || entry.field_changed === 'unify_print_items') return [];

  if (entry.context === null) {
    return entry.field_changed === 'status' ? [] : ['Sin detalle visible con tu permiso actual.'];
  }

  if (entry.field_changed === 'fields') {
    const ctx = entry.context as BudgetHistoryFieldsContext;
    return (ctx.changes || []).map((c) => describeFieldChange(c, nameOf));
  }

  if (entry.field_changed === 'labor_lines' || entry.field_changed === 'material_items') {
    const ctx = entry.context as BudgetHistoryLinesContext;
    const lines: string[] = [];
    (ctx.added || []).forEach((l) => lines.push(`+ ${formatLine(l)}`));
    (ctx.removed || []).forEach((l) => lines.push(`− ${formatLine(l)}`));
    (ctx.changed || []).forEach((c) => lines.push(`~ ${formatLine(c.before)} → ${formatLine(c.after)}`));
    return lines;
  }

  if (entry.field_changed === 'totals_by_currency') {
    const ctx = entry.context as { totals_before: Record<string, number>; totals_after: Record<string, number> };
    return Object.keys(ctx.totals_after || {})
      .filter((cur) => (ctx.totals_before?.[cur] || 0) !== (ctx.totals_after?.[cur] || 0))
      .map((cur) => `${cur}: ${formatMoneyShort(ctx.totals_before?.[cur] || 0, cur)} → ${formatMoneyShort(ctx.totals_after?.[cur] || 0, cur)}`);
  }

  if (entry.field_changed === 'discount_percent') {
    const ctx = entry.context as { labor_before: number; labor_after: number; material_before: number; material_after: number };
    const lines: string[] = [];
    if (ctx.labor_before !== ctx.labor_after) lines.push(`Mano de obra: ${ctx.labor_before}% → ${ctx.labor_after}%`);
    if (ctx.material_before !== ctx.material_after) lines.push(`Material: ${ctx.material_before}% → ${ctx.material_after}%`);
    return lines;
  }

  return [];
}

function headline(entry: BudgetHistoryEntry): string {
  if (entry.field_changed === 'status') {
    const from = entry.previous_value ? STATUS_VALUE_LABELS[entry.previous_value] || entry.previous_value : null;
    const to = STATUS_VALUE_LABELS[entry.new_value || ''] || entry.new_value;
    return from ? `${from} → ${to}` : `${to}`;
  }
  if (entry.field_changed === 'attachment') {
    return entry.action === 'delete' ? `Archivo borrado: ${entry.previous_value}` : `Archivo adjuntado: ${entry.new_value}`;
  }
  if (entry.field_changed === 'approval_file') {
    return entry.action === 'delete' ? `Documento firmado borrado: ${entry.previous_value}` : `Documento firmado adjuntado: ${entry.new_value}`;
  }
  if (entry.field_changed === 'unify_print_items') {
    return `Unificar ítems al imprimir: ${entry.new_value === 'true' ? 'Sí' : 'No'}`;
  }
  if (entry.field_changed === 'client_budget_number') {
    return `${FIELD_LABELS.client_budget_number}: ${entry.new_value}`;
  }
  return FIELD_LABELS[entry.field_changed || ''] || entry.field_changed || entry.action;
}

export default function BudgetHistoryPanel({ budgetId }: { budgetId: number }) {
  const [entries, setEntries] = useState<BudgetHistoryEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const { nameOf } = useAdjustmentTypes();

  useEffect(() => {
    let active = true;
    setLoading(true);
    BudgetService.getHistory(budgetId)
      .then((res) => { if (active) setEntries(res.data); })
      .catch(() => { if (active) setEntries([]); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [budgetId]);

  if (loading) return <Typography variant="body2" color="text.secondary">Cargando historial…</Typography>;
  if (entries.length === 0) return <Typography variant="body2" color="text.secondary">Sin cambios registrados todavía.</Typography>;

  return (
    <>
      {/* Mobile Cards */}
      <Box sx={{ display: { xs: 'block', md: 'none' } }}>
        <Stack spacing={1}>
          {entries.map((e) => (
            <Card key={e.id} sx={{ p: 1.5 }}>
              <Typography variant="body2" fontWeight={600}>{headline(e)}</Typography>
              <Typography variant="caption" color="text.secondary" display="block">
                {new Date(e.at).toLocaleString('es-AR')}
                {e.actor ? ` · ${e.actor.lastname}, ${e.actor.name}` : ''}
              </Typography>
              {e.notes && <Typography variant="body2" sx={{ mt: 0.5 }}>{e.notes}</Typography>}
              {summarize(e, nameOf).map((line, i) => <HistoryLine key={i} line={line} />)}
            </Card>
          ))}
        </Stack>
      </Box>
      {/* Desktop Table */}
      <Box sx={{ display: { xs: 'none', md: 'block' } }}>
        <TableContainer>
          <Table size="small">
            <TableHead>
              <TableRow><TableCell>Fecha</TableCell><TableCell>Autor</TableCell><TableCell>Qué cambió</TableCell><TableCell>Detalle</TableCell></TableRow>
            </TableHead>
            <TableBody>
              {entries.map((e) => (
                <TableRow key={e.id}>
                  <TableCell sx={{ whiteSpace: 'nowrap' }}>{new Date(e.at).toLocaleString('es-AR')}</TableCell>
                  <TableCell>{e.actor ? `${e.actor.lastname}, ${e.actor.name}` : '—'}</TableCell>
                  <TableCell>{headline(e)}</TableCell>
                  <TableCell>
                    {e.notes && <Typography variant="body2">{e.notes}</Typography>}
                    {summarize(e, nameOf).map((line, i) => <HistoryLine key={i} line={line} />)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Box>
    </>
  );
}
