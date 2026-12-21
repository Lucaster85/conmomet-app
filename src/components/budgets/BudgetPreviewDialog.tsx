'use client';
import React, { useEffect, useState } from 'react';
import {
  Box, Button, Chip, DialogActions, DialogContent, DialogTitle, Divider, FormControlLabel, Grid, Stack, Switch, Table,
  TableBody, TableCell, TableContainer, TableHead, TableRow, Tooltip, Typography,
} from '@mui/material';
import {
  EditOutlined as EditIcon, OpenInNewOutlined as OpenIcon, PrintOutlined as PrintIcon, SendOutlined as SendIcon, TableChartOutlined as ExcelIcon,
} from '@mui/icons-material';
import AppDialog from '../common/AppDialog';
import GearSpinner from '../GearSpinner';
import TotalWithTax from './TotalWithTax';
import BudgetHistoryPanel from './BudgetHistoryPanel';
import BudgetDocumentsPanel from './BudgetDocumentsPanel';
import { EnvironmentPrintNotice } from '../layout/EnvironmentBadge';
import { useAppEnvironment } from '../EnvironmentProvider';
import { Budget, BudgetService } from '../../utils/api';
import { useAuth, userHasPermission } from '../../utils/auth';
import { BUDGET_TAGLINE, buildBudgetDocument, formatMoney, formatTotals } from '../../utils/budgetDocument';
import { BUDGET_STATUS_LABELS } from '../../utils/budgetStatus';
import { exportBudgetExcel } from '../../utils/budgetExcel';
import RichTextView from '../common/RichTextView';

interface BudgetPreviewDialogProps {
  // Presupuesto completo (el de GET /budgets o /budgets/:id). Abierto mientras no sea null.
  budget: Budget | null;
  onClose: () => void;
  onError: (message: string) => void;
  // Cambios hechos desde la vista (archivos, "Unificar ítems"): quien la abre actualiza su copia.
  onBudgetChange?: (id: number, patch: Partial<Budget>) => void;
  // Los botones Editar / Enviar (solo borrador) aparecen solo si se pasan.
  onEdit?: (budget: Budget) => void;
  onSend?: (budget: Budget) => void;
  // Solo ver (desde Facturación, FLOWS.md §98): no guarda "Unificar ítems" ni deja tocar los archivos.
  readOnly?: boolean;
  // Si se pasa, aparece «Abrir en Presupuestos» (FLOWS.md §104): quien llegó a la vista desde otra pantalla puede seguir en el módulo, donde se edita, se envía o se sigue el ciclo.
  onOpenInBudgets?: (budget: Budget) => void;
}

// Vista Ver / Imprimir del presupuesto — mismo patrón que OCAs y Liquidación: window.print() sobre .print-area.
export default function BudgetPreviewDialog({
  budget, onClose, onError, onBudgetChange, onEdit, onSend, readOnly = false, onOpenInBudgets,
}: BudgetPreviewDialogProps) {
  const { appName, label: environmentLabel } = useAppEnvironment();
  const { user } = useAuth();
  const hasPricesRead = userHasPermission(user, 'budget_prices_read');
  const hasUpdatePermission = userHasPermission(user, 'budgets_update');
  const canSaveUnify = !readOnly && hasUpdatePermission;
  const canManageAttachments = !readOnly && hasUpdatePermission && hasPricesRead;
  const unifyTooltip = canSaveUnify
    ? 'Muestra la mano de obra y los materiales en un ítem cada uno. Se guarda en este presupuesto.'
    : readOnly
      ? 'Muestra la mano de obra y los materiales en un ítem cada uno. Vale solo para esta vez.'
      : 'Sin permiso para modificar presupuestos: vale solo para esta vez.';

  const [exporting, setExporting] = useState(false);
  // "Unificar ítems" (FLOWS.md §97). Cuando no se guarda, vale mientras la vista esté abierta.
  const [unifyOverride, setUnifyOverride] = useState<boolean | null>(null);
  const [savingUnify, setSavingUnify] = useState(false);
  useEffect(() => { setUnifyOverride(null); }, [budget?.id]);

  const printBudget = budget;
  // Lo que muestra Ver / Imprimir y lo que se exporta a Excel (FLOWS.md §97).
  const unifyItems = unifyOverride ?? !!printBudget?.unify_print_items;
  const printDoc = printBudget ? buildBudgetDocument(printBudget, { unify: unifyItems }) : null;

  const handleUnifyChange = async (value: boolean) => {
    if (!printBudget) return;
    if (!canSaveUnify) { setUnifyOverride(value); return; }
    const id = printBudget.id;
    const apply = (unify: boolean) => onBudgetChange?.(id, { unify_print_items: unify });
    // Se ve en el acto; si falla, vuelve atrás.
    apply(value);
    setSavingUnify(true);
    try {
      await BudgetService.setPrintOptions(id, value);
    } catch (err) {
      apply(!value);
      onError(err instanceof Error ? err.message : 'Error al guardar la opción de impresión');
    } finally {
      setSavingUnify(false);
    }
  };

  const handleExportBudget = async () => {
    if (!printDoc) return;
    setExporting(true);
    try {
      await exportBudgetExcel(printDoc, { environmentLabel });
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Error al exportar el presupuesto a Excel');
    } finally {
      setExporting(false);
    }
  };

  // Mismo patrón que OCAs/Liquidación: window.print() sobre un .print-area, sin librería de PDF.
  const handlePrint = () => {
    if (!printBudget) return;
    const originalTitle = document.title;
    document.title = printBudget.number;
    const restoreTitle = () => {
      document.title = originalTitle;
      window.removeEventListener('afterprint', restoreTitle);
    };
    window.addEventListener('afterprint', restoreTitle);
    window.print();
  };

  return (
    <AppDialog open={!!budget} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle>Presupuesto {printBudget?.number}</DialogTitle>
      <DialogContent>
        {printBudget && printDoc && (
          <Box className="print-area" sx={{ bgcolor: 'white', color: 'black', p: 2, fontFamily: 'sans-serif' }}>
            <EnvironmentPrintNotice />
            <Box display="flex" justifyContent="space-between" alignItems="flex-start" borderBottom="2px solid black" pb={2} mb={2}>
              <Box>
                {/* eslint-disable-next-line @next/next/no-img-element -- documento imprimible, mismo criterio que el resto del print-area (evitar quirks de next/image al imprimir) */}
                <img src="/brand/logo.png" alt={appName} style={{ height: 50, objectFit: 'contain' }} />
                <Typography variant="caption" sx={{ color: 'black', display: 'block', mt: 0.5 }}>{BUDGET_TAGLINE}</Typography>
              </Box>
              <Box textAlign="right">
                <Typography variant="h6" fontWeight="bold" sx={{ color: 'black' }}>PRESUPUESTO</Typography>
                <Typography variant="subtitle1" fontWeight="bold" sx={{ fontFamily: 'monospace', color: 'black' }}>Nº: {printDoc.number}</Typography>
                <Chip label={printDoc.statusLabel} color={BUDGET_STATUS_LABELS[printBudget.status].color} size="small" sx={{ mt: 1 }} />
              </Box>
            </Box>
            <Typography variant="h6" fontWeight="bold" sx={{ color: 'black', mb: 2 }}>{printDoc.title}</Typography>
            <Grid container spacing={2} sx={{ mb: 2 }}>
              <Grid size={{ xs: 12, sm: 6 }}>
                {printDoc.leftFields.map((f) => <Typography key={f.label} variant="body2"><strong>{f.label}:</strong> {f.value}</Typography>)}
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                {printDoc.rightFields.map((f) => <Typography key={f.label} variant="body2"><strong>{f.label}:</strong> {f.value}</Typography>)}
                {/* Dato interno: no sale en la copia impresa para el cliente ni en el Excel. */}
                {printBudget.followupUser && (
                  <Typography variant="body2" className="no-print"><strong>Seguimiento:</strong> {printBudget.followupUser.name} {printBudget.followupUser.lastname}</Typography>
                )}
              </Grid>
            </Grid>
            {printDoc.descriptionHtml && <RichTextView value={printDoc.descriptionHtml} sx={{ fontSize: '0.875rem', mb: 2 }} />}

            {printDoc.unified && printDoc.unified.length > 0 && (
              <TableContainer sx={{ mt: 2 }}>
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>Concepto</TableCell>
                      <TableCell align="right">Total</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {printDoc.unified.map((item) => (
                      <TableRow key={item.concept} sx={{ verticalAlign: 'top' }}>
                        <TableCell>
                          <Typography variant="body2" fontWeight="bold">{item.concept}</Typography>
                          {item.lines.map((text, i) => (
                            <Typography key={i} variant="body2" sx={{ whiteSpace: 'pre-wrap' }}>{text}</Typography>
                          ))}
                        </TableCell>
                        <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                          {!item.isLabor || hasPricesRead ? formatTotals(item.total) : '—'}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            )}

            {printDoc.labor.length > 0 && (
              <>
                <Typography variant="subtitle1" fontWeight="bold" sx={{ mt: 2 }}>Mano de Obra</Typography>
                <TableContainer>
                  <Table size="small">
                    <TableHead>
                      <TableRow>
                        <TableCell>Rubro</TableCell>
                        <TableCell align="right">Cantidad</TableCell>
                        {hasPricesRead && <TableCell align="right">Valor Unitario</TableCell>}
                        {hasPricesRead && <TableCell align="right">Total</TableCell>}
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {printDoc.labor.map((line, i) => (
                        <TableRow key={i}>
                          <TableCell>{line.name}</TableCell>
                          <TableCell align="right">{line.quantity}</TableCell>
                          {hasPricesRead && <TableCell align="right">{formatMoney(line.unitPrice, line.currency)}</TableCell>}
                          {hasPricesRead && <TableCell align="right">{formatMoney(line.total, line.currency)}</TableCell>}
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              </>
            )}

            {printDoc.materials.length > 0 && (
              <>
                <Typography variant="subtitle1" fontWeight="bold" sx={{ mt: 2 }}>Materiales</Typography>
                <TableContainer>
                  <Table size="small">
                    <TableHead>
                      <TableRow>
                        <TableCell>Descripción</TableCell>
                        <TableCell align="right">Cantidad</TableCell>
                        <TableCell align="right">Precio Unitario</TableCell>
                        <TableCell align="right">Total</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {printDoc.materials.map((item, i) => (
                        <TableRow key={i}>
                          <TableCell>{item.name}</TableCell>
                          <TableCell align="right">{item.quantity}</TableCell>
                          <TableCell align="right">{formatMoney(item.unitPrice, item.currency)}</TableCell>
                          <TableCell align="right">{formatMoney(item.total, item.currency)}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              </>
            )}

            {(
              <>
                <Divider sx={{ my: 2 }} />
                <Box textAlign="right">
                  {hasPricesRead && (
                    <>
                      <Typography variant="body2">Mano de obra: {formatTotals(printDoc.laborSubtotal)}</Typography>
                      {printDoc.laborDiscountPercent > 0 && (
                        <Typography variant="body2" color="text.secondary">Bonificación mano de obra: {printDoc.laborDiscountPercent}%</Typography>
                      )}
                    </>
                  )}
                  <Typography variant="body2">Materiales: {formatTotals(printDoc.materialsSubtotal)}</Typography>
                  {hasPricesRead && printDoc.materialDiscountPercent > 0 && (
                    <Typography variant="body2" color="text.secondary">Bonificación material: {printDoc.materialDiscountPercent}%</Typography>
                  )}
                  {hasPricesRead && <Typography variant="h6" fontWeight="bold">Total: <TotalWithTax>{formatTotals(printDoc.total)}</TotalWithTax></Typography>}
                </Box>
              </>
            )}

            {/* Detalle de mano de obra: una línea por cada línea de mano de obra, en su orden, sin precios. */}
            {printDoc.laborDetail.length > 0 && (
              <Box sx={{ mt: 2 }}>
                <Typography variant="subtitle1" fontWeight="bold">Detalle de mano de obra</Typography>
                <Stack spacing={0.75} sx={{ mt: 0.5 }}>
                  {printDoc.laborDetail.map((text, i) => (
                    <Typography key={i} variant="body2" sx={{ whiteSpace: 'pre-wrap' }}>{text}</Typography>
                  ))}
                </Stack>
              </Box>
            )}

            {/* Condiciones comerciales PROPUESTAS (FLOWS.md §110): solo lo definido; sin nada definido no se imprime la sección. */}
            {printDoc.commercialTerms.length > 0 && (
              <Box sx={{ mt: 2 }}>
                <Typography variant="subtitle1" fontWeight="bold">Condiciones comerciales</Typography>
                {printDoc.commercialTerms.map((term) => (
                  <Typography key={term.label} variant="body2"><strong>{term.label}:</strong> {term.value}</Typography>
                ))}
              </Box>
            )}

            {printDoc.notes && (
              <Box sx={{ mt: 2 }}>
                <Typography variant="body2" fontWeight="bold">Notas internas:</Typography>
                <Typography variant="body2">{printDoc.notes}</Typography>
              </Box>
            )}
          </Box>
        )}
        {/* Fuera de .print-area Y con no-print a propósito: es historial interno, no va en
            el documento que se imprime o se le muestra al cliente. El selector global de
            impresión (globals.css) solo oculta lo que esté FUERA del portal que contiene
            .print-area, no a los hermanos de .print-area dentro del mismo diálogo — por eso
            hace falta la clase explícita, no alcanza con la ubicación. Visible aunque no se
            tenga permiso de edición — es justo el caso de quien solo puede Ver (ver
            FLOWS.md §35). */}
        {printBudget && (hasPricesRead || printBudget.status === 'approved') && (
          <Box className="no-print" sx={{ mt: 3 }}>
            <Typography variant="subtitle2" fontWeight={700} sx={{ mb: 1 }}>Documentos del presupuesto</Typography>
            <BudgetDocumentsPanel
              budgetId={printBudget.id}
              status={printBudget.status}
              attachments={hasPricesRead ? (printBudget.attachments ?? []) : undefined}
              approvalFiles={printBudget.approval_files}
              canManageAttachments={canManageAttachments}
              canManageApproval={!readOnly && hasUpdatePermission}
              onAttachmentsChange={(list) => onBudgetChange?.(printBudget.id, { attachments: list })}
              onApprovalFilesChange={(list) => onBudgetChange?.(printBudget.id, { approval_files: list })}
              onError={onError}
            />
          </Box>
        )}
        {printBudget && (
          <Box className="no-print" sx={{ mt: 3 }}>
            <Typography variant="subtitle2" fontWeight={700}>Historial</Typography>
            <BudgetHistoryPanel budgetId={printBudget.id} />
          </Box>
        )}
      </DialogContent>
      <DialogActions sx={{ flexWrap: 'wrap', rowGap: 1 }}>
        {hasPricesRead && printBudget && (
          <Tooltip title={unifyTooltip}>
            <FormControlLabel
              sx={{ mr: 'auto', ml: 0 }}
              control={<Switch size="small" checked={unifyItems} disabled={savingUnify} onChange={(e) => handleUnifyChange(e.target.checked)} />}
              label="Unificar ítems"
            />
          </Tooltip>
        )}
        {/* Atajo a la edición: al llegar por un acceso directo (?view=) lo habitual es querer editar, y
            cerrar la vista deja al usuario en el listado completo sin saber cuál era el presupuesto.
            Solo en borrador, igual que el ícono Editar del listado. */}
        {!readOnly && onEdit && printBudget?.status === 'draft' && (
          <Button
            variant="outlined" startIcon={<EditIcon />}
            onClick={() => { const current = printBudget; onClose(); onEdit(current); }}
          >
            Editar
          </Button>
        )}
        {!readOnly && onSend && printBudget?.status === 'draft' && (
          <Button
            variant="outlined" color="info" startIcon={<SendIcon />}
            onClick={() => { const current = printBudget; onClose(); onSend(current); }}
          >
            Enviar
          </Button>
        )}
        {onOpenInBudgets && printBudget && (
          <Button variant="outlined" startIcon={<OpenIcon />} onClick={() => onOpenInBudgets(printBudget)}>Abrir en Presupuestos</Button>
        )}
        <Button onClick={onClose}>Cerrar</Button>
        {/* Sin budget_prices_read la vista no incluye la mano de obra: imprimirla daría un presupuesto incompleto. */}
        {hasPricesRead && (
          <Button onClick={handleExportBudget} variant="outlined" disabled={exporting} startIcon={exporting ? <GearSpinner size={16} /> : <ExcelIcon />}>
            Exportar Excel
          </Button>
        )}
        {hasPricesRead && <Button onClick={handlePrint} variant="contained" startIcon={<PrintIcon />}>Imprimir</Button>}
      </DialogActions>
    </AppDialog>
  );
}
