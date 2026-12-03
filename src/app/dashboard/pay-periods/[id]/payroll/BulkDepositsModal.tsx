'use client';
import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert, Box, Button, Card, DialogActions, DialogContent, DialogTitle, Paper, Stack, Table, TableBody,
  TableCell, TableContainer, TableHead, TableRow, TextField, Tooltip, Typography,
} from '@mui/material';
import AppDialog from '@/components/common/AppDialog';
import { useDiscardGuard } from '@/components/common/useDiscardGuard';
import CurrencyInput from '../../../../../components/CurrencyInput';
import GearSpinner from '../../../../../components/GearSpinner';
import { PayrollAdjustmentService, type PayrollAdjustment, type PayrollEntry } from '../../../../../utils/api';
import { filterByEmployee } from './employeeSearch';

interface Props {
  open: boolean;
  onClose: () => void;
  /** Se llama después de guardar (el modal ya se cerró): la página muestra el mensaje y recarga. */
  onSaved: (message: string) => void;
  payPeriodId: number;
  periodLabel: string;
  /** Solo las liquidaciones en borrador, en el orden del listado (apellido, nombre). */
  entries: PayrollEntry[];
  formatCurrency: (v: number) => string;
  isMobile: boolean;
}

const depositsOf = (adjustments: PayrollAdjustment[] | undefined) =>
  (adjustments || []).filter((a) => a.type === 'deposit');

/**
 * Carga masiva de "Recibo / Depósito" de una quincena (FLOWS.md §89, Etapa 3). Siempre AGREGA un
 * depósito nuevo por empleado: lo ya cargado se muestra como referencia y la fila se resalta para
 * que se note que el importe nuevo se suma. Los datos salen del `entries` que ya tiene la página.
 */
export default function BulkDepositsModal({
  open, onClose, onSaved, payPeriodId, periodLabel, entries, formatCurrency, isMobile,
}: Props) {
  const [label, setLabel] = useState('Depósito');
  const [search, setSearch] = useState('');
  const [amounts, setAmounts] = useState<Record<number, number | null>>({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  // Cada apertura arranca vacía: reabrir después de guardar no repite la carga.
  useEffect(() => {
    if (!open) return;
    setLabel('Depósito');
    setSearch('');
    setAmounts({});
    setError('');
  }, [open]);

  const visibleEntries = useMemo(() => filterByEmployee(entries, search), [entries, search]);

  // Solo cuenta lo de empleados que siguen en la lista (si uno dejó de estar en borrador al
  // recargar, su importe no se manda).
  const items = useMemo(
    () => entries
      .map((e) => ({ payroll_entry_id: e.id, amount: Number(amounts[e.id] || 0) }))
      .filter((i) => i.amount > 0),
    [entries, amounts],
  );
  const total = items.reduce((sum, i) => sum + i.amount, 0);

  const { requestClose, discardDialog } = useDiscardGuard({
    // Mientras guarda sigue en true: Escape a mitad del guardado pide confirmación, no cierra.
    dirty: open && items.length > 0,
    onClose,
    message: 'Hay importes cargados sin guardar. Si cerrás ahora se pierden. ¿Cerrar sin guardar?',
  });

  const handleSave = async () => {
    if (!label.trim()) { setError('La descripción es obligatoria.'); return; }
    if (items.length === 0) return;
    try {
      setSaving(true);
      setError('');
      const res = await PayrollAdjustmentService.bulkDeposits({ pay_period_id: payPeriodId, label: label.trim(), items });
      onClose();
      onSaved(`Se cargaron ${res.created} depósito${res.created === 1 ? '' : 's'} por ${formatCurrency(res.total)}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al cargar los depósitos');
    } finally {
      setSaving(false);
    }
  };

  const existingCell = (e: PayrollEntry) => {
    const deposits = depositsOf(e.adjustments);
    if (deposits.length === 0) return <Typography variant="body2" color="text.secondary">—</Typography>;
    const sum = deposits.reduce((s, a) => s + Number(a.amount), 0);
    return (
      <Tooltip title={deposits.map((a) => `${a.label}: ${formatCurrency(Number(a.amount))}`).join(' · ')}>
        <Typography variant="body2" fontWeight={600} component="span" sx={{ cursor: 'help' }}>{formatCurrency(sum)}</Typography>
      </Tooltip>
    );
  };

  const amountInput = (e: PayrollEntry, fullWidth = false) => (
    <CurrencyInput
      size="small"
      value={amounts[e.id] ?? null}
      onChange={(v) => setAmounts((prev) => ({ ...prev, [e.id]: v }))}
      disabled={saving}
      fullWidth={fullWidth}
      sx={fullWidth ? undefined : { width: 180 }}
      inputProps={{ 'aria-label': `Importe para ${e.employee?.lastname}, ${e.employee?.name}` }}
    />
  );

  // Fila con depósito previo: resaltada apenas, el importe nuevo se suma a ese.
  const highlight = (e: PayrollEntry) => (depositsOf(e.adjustments).length > 0 ? 'rgba(2, 136, 209, 0.06)' : undefined);

  return (
    <>
      <AppDialog open={open} onClose={requestClose} maxWidth="md" fullWidth fullScreen={isMobile}>
        <DialogTitle>
          Carga masiva de depósitos — {periodLabel}
        </DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2}>
            <Typography variant="body2" color="text.secondary">
              Se agrega un depósito nuevo a cada empleado con importe. Si ya tenía uno, el nuevo se <strong>suma</strong> (no lo
              reemplaza). Solo aparecen las liquidaciones en borrador.
            </Typography>
            {error && <Alert severity="error" onClose={() => setError('')}>{error}</Alert>}
            <Box display="flex" gap={2} flexDirection={isMobile ? 'column' : 'row'}>
              <TextField
                label="Descripción"
                size="small"
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                inputProps={{ maxLength: 150 }}
                helperText="Se usa en todos los depósitos de esta carga"
                sx={{ minWidth: isMobile ? undefined : 240 }}
                disabled={saving}
              />
              <TextField
                label="Buscar empleado"
                size="small"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Apellido o nombre…"
                fullWidth
              />
            </Box>

            {visibleEntries.length === 0 ? (
              <Typography color="text.secondary" textAlign="center" py={3}>
                {entries.length === 0 ? 'No hay liquidaciones en borrador.' : 'No hay empleados que coincidan con la búsqueda.'}
              </Typography>
            ) : isMobile ? (
              <Stack spacing={1.5}>
                {visibleEntries.map((e) => (
                  <Card key={e.id} sx={{ p: 1.5, borderRadius: 2, bgcolor: highlight(e) }}>
                    <Typography variant="body2" fontWeight={700}>{e.employee?.lastname}, {e.employee?.name}</Typography>
                    <Box display="flex" alignItems="center" justifyContent="space-between" gap={1} mt={1}>
                      <Box flexShrink={0}>
                        <Typography variant="caption" color="text.secondary" display="block">Ya cargado</Typography>
                        {existingCell(e)}
                      </Box>
                      <Box flex={1} maxWidth={200}>{amountInput(e, true)}</Box>
                    </Box>
                  </Card>
                ))}
              </Stack>
            ) : (
              <TableContainer component={Paper} variant="outlined" sx={{ maxHeight: '55vh' }}>
                <Table size="small" stickyHeader>
                  <TableHead>
                    <TableRow>
                      <TableCell><strong>Empleado</strong></TableCell>
                      <TableCell align="right"><strong>Ya cargado</strong></TableCell>
                      <TableCell align="right" sx={{ width: 200 }}><strong>Importe</strong></TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {visibleEntries.map((e) => (
                      <TableRow key={e.id} sx={{ bgcolor: highlight(e) }}>
                        <TableCell>{e.employee?.lastname}, {e.employee?.name}</TableCell>
                        <TableCell align="right">{existingCell(e)}</TableCell>
                        <TableCell align="right">{amountInput(e)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            )}
          </Stack>
        </DialogContent>
        <DialogActions sx={{ flexWrap: 'wrap', gap: 1, px: 3, py: 1.5 }}>
          <Typography variant="body2" sx={{ mr: 'auto' }} color={items.length > 0 ? 'text.primary' : 'text.secondary'}>
            {items.length > 0
              ? <>Se van a agregar <strong>{items.length}</strong> depósito{items.length === 1 ? '' : 's'} por <strong>{formatCurrency(total)}</strong></>
              : 'Cargá el importe de cada empleado que cobra por depósito.'}
          </Typography>
          <Button onClick={requestClose} disabled={saving}>Cancelar</Button>
          <Button variant="contained" onClick={handleSave} disabled={saving || items.length === 0 || !label.trim()}>
            {saving ? <GearSpinner size={20} /> : 'Guardar'}
          </Button>
        </DialogActions>
      </AppDialog>
      {discardDialog}
    </>
  );
}
