'use client';
import React from 'react';
import {
  Box, Card, Chip, IconButton, Link as MuiLink, Paper, Stack, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, Tooltip, Typography,
} from '@mui/material';
import { useFileViewer } from '@/components/common/FileViewer';
import {
  BlockOutlined as CancelIcon,
  CheckCircleOutline as PayIcon,
  DeleteOutline as DiscardIcon,
  EditOutlined as EditIcon,
  PictureAsPdfOutlined as PdfIcon,
  AddCircleOutline as DebitNoteIcon,
  SendOutlined as EmitIcon,
  UndoOutlined as CreditNoteIcon,
  SyncOutlined as VerifyIcon,
  CurrencyExchangeOutlined as ExchangeIcon,
  TrendingUpOutlined as AdjustmentIcon,
  VisibilityOutlined as ViewIcon,
} from '@mui/icons-material';
import { Invoice } from '../../utils/api';
import {
  ARCA_STATUS_LABELS, fceStateChip, FCE_CBTE_TIPO, formatAssociated, formatDate, formatMoney, formatPercent, formatVoucher, INVOICE_STATUS_LABELS, isNote, NO_CLIENT_BUDGET_NUMBER,
} from '../../utils/billing';

interface InvoiceListProps {
  invoices: Invoice[];
  emptyText?: string;
  // En el detalle de un presupuesto las columnas de cliente y presupuesto sobran.
  hideBudgetColumns?: boolean;
  // invoices_update: marcar cobrada y anular.
  canUpdate: boolean;
  // invoices_correct (además de invoices_update): corregir los datos de una factura mal cargada.
  canCorrect: boolean;
  // invoices_write + invoices_emit: emitir un borrador en ARCA y verificar una que quedó "autorizando".
  canEmit?: boolean;
  // invoices_write: generar el PDF de una factura emitida que todavía no lo tiene.
  canWrite?: boolean;
  onView: (invoice: Invoice) => void;
  onEdit: (invoice: Invoice) => void;
  onPay: (invoice: Invoice) => void;
  onCancel: (invoice: Invoice) => void;
  onEmit?: (invoice: Invoice) => void;
  onVerify?: (invoice: Invoice) => void;
  onDiscard?: (invoice: Invoice) => void;
  onGeneratePdf?: (invoice: Invoice) => void;
  // Hacer una nota de crédito (anular o acreditar parte) o de débito sobre una factura emitida.
  onCreateNote?: (invoice: Invoice, type: 'credit_note' | 'debit_note') => void;
  // Crear el ajuste de precio de una factura emitida: una factura nueva vinculada a ella (FLOWS.md §71).
  onCreateAdjustment?: (invoice: Invoice) => void;
  // Nota por diferencia de cambio (débito o crédito en pesos) sobre una factura en dólares emitida (FLOWS.md §73).
  onCreateExchangeDifference?: (invoice: Invoice) => void;
}

// Importe de una fila: una nota de crédito resta, así que se muestra en negativo.
// "50% del total" (FLOWS.md §112): si la factura salió de "Facturar % del total". Una factura de varios presupuestos puede traer más de un %.
const totalPercentLabel = (invoice: Invoice): string | null => {
  const percents = [...new Set((invoice.lines || []).map((l) => l.total_percent).filter((p): p is number => p != null))];
  return percents.length ? `${percents.map((p) => formatPercent(p)).join(' / ')} del total` : null;
};
const money = (invoice: Invoice, value: number) => (invoice.kind === 'credit_note' ? `−${formatMoney(value, invoice.currency)}` : formatMoney(value, invoice.currency));

export default function InvoiceList({
  invoices, emptyText = 'No hay facturas registradas', hideBudgetColumns = false,
  canUpdate, canCorrect, canEmit = false, canWrite = false, onView, onEdit, onPay, onCancel, onEmit, onVerify, onDiscard, onGeneratePdf, onCreateNote, onCreateAdjustment, onCreateExchangeDifference,
}: InvoiceListProps) {
  const { fileLinkProps } = useFileViewer();
  // Una factura de ARCA (source 'arca') tiene su propio ciclo: borrador -> emitida (o rechazada / autorizando). Una emitida
  // (o en proceso) no se corrige ni se anula acá: ARCA ya la conoce (se anula con una nota de crédito). Un borrador o una
  // rechazada se pueden editar y descartar. Las cargadas a mano siguen igual que siempre.
  const renderActions = (invoice: Invoice) => {
    const isArca = invoice.source === 'arca';
    const arcaStatus = invoice.arca_status;
    const open = invoice.status !== 'cancelled';
    const editable = open && (isArca ? canUpdate && (arcaStatus === 'draft' || arcaStatus === 'rejected') : canUpdate && canCorrect);
    const payable = canUpdate && invoice.status === 'pending' && (!isArca || arcaStatus === 'authorized') && invoice.kind !== 'credit_note';
    // Notas sobre una factura ya emitida en ARCA y todavía no anulada (una nota no tiene notas).
    const canNote = open && isArca && arcaStatus === 'authorized' && !isNote(invoice) && canWrite && !!onCreateNote;
    // Ajuste de precio: sobre una factura emitida que no sea ya un ajuste ni tenga uno vigente (se vuelve a poder si el ajuste se anula).
    // Diferencia de cambio: solo facturas en dólares, y una sola nota vigente.
    const canExchange = canNote && !!onCreateExchangeDifference && invoice.currency === 'USD' && !invoice.exchange_note;
    const canAdjust = canNote && !!onCreateAdjustment && !invoice.adjusts_invoice_id && !invoice.adjustment;
    return (
      <Box display="flex" gap={0.5} flexWrap="wrap">
        <Tooltip title="Ver"><IconButton size="small" onClick={() => onView(invoice)}><ViewIcon fontSize="small" /></IconButton></Tooltip>
        {open && isArca && arcaStatus === 'draft' && canEmit && onEmit && (
          <Tooltip title="Emitir en ARCA"><IconButton size="small" color="primary" onClick={() => onEmit(invoice)}><EmitIcon fontSize="small" /></IconButton></Tooltip>
        )}
        {open && isArca && arcaStatus === 'authorizing' && canEmit && onVerify && (
          <Tooltip title="Verificar en ARCA"><IconButton size="small" color="warning" onClick={() => onVerify(invoice)}><VerifyIcon fontSize="small" /></IconButton></Tooltip>
        )}
        {open && isArca && arcaStatus === 'authorized' && !invoice.file_url && canWrite && onGeneratePdf && (
          <Tooltip title="Generar PDF"><IconButton size="small" color="primary" onClick={() => onGeneratePdf(invoice)}><PdfIcon fontSize="small" /></IconButton></Tooltip>
        )}
        {editable && (
          <Tooltip title={isArca ? 'Editar borrador' : 'Corregir datos'}><IconButton size="small" color="primary" onClick={() => onEdit(invoice)}><EditIcon fontSize="small" /></IconButton></Tooltip>
        )}
        {canNote && (
          <Tooltip title="Nota de crédito (anular o acreditar)"><IconButton size="small" color="warning" onClick={() => onCreateNote!(invoice, 'credit_note')}><CreditNoteIcon fontSize="small" /></IconButton></Tooltip>
        )}
        {canExchange && (
          <Tooltip title="Diferencia de cambio (nota en pesos por la variación del dólar)"><IconButton size="small" onClick={() => onCreateExchangeDifference!(invoice)}><ExchangeIcon fontSize="small" /></IconButton></Tooltip>
        )}
        {canAdjust && (
          <Tooltip title="Crear ajuste (IPC, UOCRA…): una factura nueva por la diferencia"><IconButton size="small" color="primary" onClick={() => onCreateAdjustment!(invoice)}><AdjustmentIcon fontSize="small" /></IconButton></Tooltip>
        )}
        {canNote && (
          <Tooltip title="Nota de débito"><IconButton size="small" onClick={() => onCreateNote!(invoice, 'debit_note')}><DebitNoteIcon fontSize="small" /></IconButton></Tooltip>
        )}
        {payable && (
          <Tooltip title="Marcar cobrada"><IconButton size="small" color="success" onClick={() => onPay(invoice)}><PayIcon fontSize="small" /></IconButton></Tooltip>
        )}
        {open && isArca && canUpdate && (arcaStatus === 'draft' || arcaStatus === 'rejected') && onDiscard && (
          <Tooltip title="Descartar (nunca se emitió)"><IconButton size="small" color="error" onClick={() => onDiscard(invoice)}><DiscardIcon fontSize="small" /></IconButton></Tooltip>
        )}
        {canUpdate && open && !isArca && (
          <Tooltip title="Anular"><IconButton size="small" color="error" onClick={() => onCancel(invoice)}><CancelIcon fontSize="small" /></IconButton></Tooltip>
        )}
      </Box>
    );
  };

  const statusChip = (invoice: Invoice) => {
    const isArca = invoice.source === 'arca';
    const arcaStatus = invoice.arca_status;
    // Antes de emitirse (o si ARCA no la aceptó) lo que importa es el estado de la emisión, no el de cobro.
    if (isArca && invoice.status !== 'cancelled' && arcaStatus && arcaStatus !== 'authorized' && arcaStatus !== 'manual') {
      const arca = ARCA_STATUS_LABELS[arcaStatus];
      return (
        <Stack spacing={0.25} alignItems="flex-start">
          <Chip size="small" color={arca.color} label={arca.label} />
          {arcaStatus === 'rejected' && invoice.arca_result?.reason && (
            <Tooltip title={invoice.arca_result.reason}>
              <Typography variant="caption" color="error" noWrap sx={{ maxWidth: 200 }}>{invoice.arca_result.reason}</Typography>
            </Tooltip>
          )}
          {arcaStatus === 'authorizing' && (
            <Typography variant="caption" color="text.secondary">Verificala en ARCA: no la vuelvas a emitir.</Typography>
          )}
        </Stack>
      );
    }
    const status = INVOICE_STATUS_LABELS[invoice.status];
    const detail = invoice.status === 'paid' && invoice.paid_at ? ` el ${formatDate(invoice.paid_at)}` : '';
    const observations = invoice.arca_result?.observations || [];
    return (
      <Stack spacing={0.25} alignItems="flex-start">
        {/* Una nota de crédito no se cobra: solo está emitida. Una factura acreditada en parte muestra cuánto. */}
        {invoice.kind === 'credit_note' && invoice.status !== 'cancelled'
          ? <Chip size="small" color="success" label="Emitida" />
          : <Chip size="small" color={status.color} label={`${status.label}${detail}`} />}
        {invoice.exchange_difference && (
          <Chip size="small" color="info" variant="outlined" label="Diferencia de cambio" />
        )}
        {invoice.exchange_note && invoice.status !== 'cancelled' && (
          <Chip size="small" color="info" variant="outlined" title="Esta factura ya tiene su nota por diferencia de cambio." label={`${invoice.exchange_note.kind === 'debit_note' ? 'ND' : 'NC'} dif. de cambio: ${formatMoney(invoice.exchange_note.total_amount, 'ARS')}`} />
        )}
        {totalPercentLabel(invoice) && (
          <Chip size="small" color="primary" variant="outlined" label={totalPercentLabel(invoice)} title="Esta factura cobra un porcentaje del total del presupuesto (repartido primero en materiales y después en mano de obra)." />
        )}
        {invoice.adjustedInvoice && (
          <Chip size="small" color="info" variant="outlined" label={`Ajuste s/ ${formatVoucher({ ...invoice.adjustedInvoice, kind: 'invoice' } as Invoice)}`} />
        )}
        {invoice.adjustment && invoice.status !== 'cancelled' && (
          <Chip size="small" color="info" variant="outlined" label={`Ajustada: ${formatMoney(invoice.adjustment.total_amount, invoice.currency)}`} title="Esta factura ya tiene su ajuste de precio." />
        )}
        {invoice.budget_share && (
          <Chip
            size="small" variant="outlined" label={`Parte de este presupuesto: ${formatMoney(invoice.budget_share.total_amount, invoice.currency)}`}
            title="La factura cobra más de un presupuesto: acá se ve lo que le toca a este."
          />
        )}
        {(invoice.credited_total || 0) > 0 && invoice.status !== 'cancelled' && (
          <Chip size="small" color="warning" variant="outlined" label={`Acreditada en parte: ${formatMoney(invoice.credited_total, invoice.currency)}`} />
        )}
        {isArca && invoice.arca_status === 'authorized' && invoice.status !== 'cancelled' && (
          <Box display="flex" gap={0.5} flexWrap="wrap">
            <Chip size="small" color="success" variant="outlined" label={invoice.cae ? `CAE ${invoice.cae}` : 'Emitida en ARCA'} />
            {invoice.arca_env === 'homologacion' && (
              <Tooltip title="Emitida en el ambiente de pruebas de ARCA: no tiene validez fiscal.">
                <Chip size="small" color="warning" label="PRUEBA" />
              </Tooltip>
            )}
            {invoice.cbte_tipo === FCE_CBTE_TIPO && (
              <Chip size="small" variant="outlined" color={fceStateChip(invoice).color} label={fceStateChip(invoice).label} />
            )}
            {observations.length > 0 && (
              <Tooltip title={observations.map((o) => `(${o.code}) ${o.msg}`).join(' · ')}>
                <Chip size="small" color="warning" variant="outlined" label="Con observaciones de ARCA" />
              </Tooltip>
            )}
          </Box>
        )}
      </Stack>
    );
  };

  // Archivos de la factura: el PDF del comprobante y, si se adjuntó al cobrarla, el comprobante de pago.
  const pdfLink = (invoice: Invoice) => (invoice.file_url || invoice.payment_file_url ? (
    <Stack spacing={0.25}>
      {invoice.file_url && (
        <MuiLink {...fileLinkProps(invoice.file_url, invoice.file_name || undefined)} sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5 }}>
          <PdfIcon fontSize="small" /> PDF
        </MuiLink>
      )}
      {invoice.payment_file_url && (
        <MuiLink {...fileLinkProps(invoice.payment_file_url, invoice.payment_file_name || undefined)} sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5 }}>
          <PdfIcon fontSize="small" /> Comprobante de pago
        </MuiLink>
      )}
    </Stack>
  ) : '—');

  // Una factura de varios presupuestos los lista a todos (la cabecera no tiene uno solo). FLOWS.md §70.
  // La columna muestra el N° con el que el CLIENTE identifica cada presupuesto (el que cita su OC), no el nuestro: es lo que busca el buscador
  // (FLOWS.md §79). Un presupuesto sin número lo dice en gris; una factura sin presupuesto es una factura libre.
  const clientBudgetRefs = (invoice: Invoice) => {
    const budgets = invoice.budgets && invoice.budgets.length > 0 ? invoice.budgets : invoice.budget ? [invoice.budget] : [];
    if (budgets.length === 0) return <>Factura libre</>;
    return (
      <>
        {budgets.map((b) => (
          b.client_budget_number
            ? <Typography key={b.id} variant="inherit" component="div" fontWeight={600}>{b.client_budget_number}</Typography>
            : <Typography key={b.id} variant="inherit" component="div" color="text.secondary" sx={{ fontStyle: 'italic' }}>{NO_CLIENT_BUDGET_NUMBER}</Typography>
        ))}
      </>
    );
  };

  return (
    <>
      {/* Mobile Cards */}
      <Box sx={{ display: { xs: 'block', md: 'none' } }}>
        {invoices.length === 0 ? (
          <Typography color="text.secondary" textAlign="center" py={4}>{emptyText}</Typography>
        ) : (
          <Stack spacing={2}>
            {invoices.map((invoice) => (
              <Card key={invoice.id} sx={{ p: 2, borderRadius: 2, opacity: invoice.status === 'cancelled' ? 0.65 : 1 }}>
                <Box display="flex" justifyContent="space-between" alignItems="flex-start" gap={1} mb={1}>
                  <Box>
                    <Typography variant="subtitle2" fontWeight="bold">{formatVoucher(invoice)}</Typography>
                    {isNote(invoice) && <Typography variant="caption" color="text.secondary" display="block">sobre {formatAssociated(invoice)}</Typography>}
                    <Typography variant="caption" color="text.secondary">
                      Emitida {formatDate(invoice.issue_date)}{invoice.due_date ? ` · Vence ${formatDate(invoice.due_date)}` : ''}
                    </Typography>
                  </Box>
                  {statusChip(invoice)}
                </Box>
                {!hideBudgetColumns && (
                  <>
                    <Typography variant="body2">{invoice.client?.razonSocial}</Typography>
                    <Typography variant="caption" color="text.secondary" component="div">{clientBudgetRefs(invoice)}</Typography>
                  </>
                )}
                <Typography variant="body2" sx={{ mt: 1 }}>
                  Neto {money(invoice, invoice.net_amount)} · IVA {money(invoice, invoice.iva_amount)}
                </Typography>
                <Typography variant="subtitle2">Total {money(invoice, invoice.total_amount)}</Typography>
                {invoice.status === 'cancelled' && invoice.cancellation_reason && (
                  <Typography variant="caption" color="text.secondary" display="block">Motivo: {invoice.cancellation_reason}</Typography>
                )}
                <Box display="flex" justifyContent="space-between" alignItems="center" mt={1}>
                  {pdfLink(invoice)}
                  {renderActions(invoice)}
                </Box>
              </Card>
            ))}
          </Stack>
        )}
      </Box>

      {/* Desktop Table */}
      <Box sx={{ display: { xs: 'none', md: 'block' } }}>
        <TableContainer component={Paper} elevation={2}>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Comprobante</TableCell>
                <TableCell>Fecha</TableCell>
                {!hideBudgetColumns && <TableCell>Cliente</TableCell>}
                {!hideBudgetColumns && <TableCell>N° Pres. Cliente</TableCell>}
                <TableCell align="right">Neto</TableCell>
                <TableCell align="right">IVA</TableCell>
                <TableCell align="right">Total</TableCell>
                <TableCell>Estado</TableCell>
                <TableCell>Archivos</TableCell>
                <TableCell>Acciones</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {invoices.length === 0 ? (
                <TableRow><TableCell colSpan={hideBudgetColumns ? 8 : 10} align="center">{emptyText}</TableCell></TableRow>
              ) : invoices.map((invoice) => (
                <TableRow key={invoice.id} hover sx={{ opacity: invoice.status === 'cancelled' ? 0.65 : 1 }}>
                  <TableCell>
                    <Typography variant="body2" fontWeight={600}>{formatVoucher(invoice)}</Typography>
                    {isNote(invoice) && <Typography variant="caption" color="text.secondary" display="block">sobre {formatAssociated(invoice)}</Typography>}
                  </TableCell>
                  <TableCell>
                    {formatDate(invoice.issue_date)}
                    {invoice.due_date && <Typography variant="caption" color="text.secondary" display="block">Vence {formatDate(invoice.due_date)}</Typography>}
                  </TableCell>
                  {!hideBudgetColumns && <TableCell>{invoice.client?.razonSocial}</TableCell>}
                  {!hideBudgetColumns && <TableCell>{clientBudgetRefs(invoice)}</TableCell>}
                  <TableCell align="right">{money(invoice, invoice.net_amount)}</TableCell>
                  <TableCell align="right">{money(invoice, invoice.iva_amount)}</TableCell>
                  <TableCell align="right"><strong>{money(invoice, invoice.total_amount)}</strong></TableCell>
                  <TableCell>
                    {statusChip(invoice)}
                    {invoice.status === 'cancelled' && invoice.cancellation_reason && (
                      <Tooltip title={invoice.cancellation_reason}><Typography variant="caption" color="text.secondary" display="block" noWrap sx={{ maxWidth: 180 }}>{invoice.cancellation_reason}</Typography></Tooltip>
                    )}
                  </TableCell>
                  <TableCell>{pdfLink(invoice)}</TableCell>
                  <TableCell>{renderActions(invoice)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Box>
    </>
  );
}
