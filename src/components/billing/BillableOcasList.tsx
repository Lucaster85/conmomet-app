'use client';
import React from 'react';
import {
  Box, Button, Card, Checkbox, Chip, Paper, Stack, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Tooltip, Typography,
} from '@mui/material';
import { BillableOca } from '../../utils/api';
import { formatDate, formatHours, formatMoney } from '../../utils/billing';
import ProjectCodeLabel from '../projects/ProjectCodeLabel';

interface BillableOcasListProps {
  rows: BillableOca[];
  canWrite: boolean;
  // Ids tildados para facturar juntos (solo OCA facturables de un mismo cliente).
  selected: number[];
  onToggle: (row: BillableOca) => void;
  onBill: (rows: BillableOca[]) => void;
}

const TYPE_LABEL: Record<BillableOca['type'], string> = { man_hours: 'Horas hombre', crane_hours: 'Grúa' };

// Pestaña "OCAs por facturar" (FLOWS.md §99): las OCA aprobadas que todavía no tienen una factura vigente, de todos los clientes. Una OCA se factura entera, así que no
// hay saldos ni porcentajes: importe, horas y, si falta algo para poder facturarla, el motivo.
export default function BillableOcasList({ rows, canWrite, selected, onToggle, onBill }: BillableOcasListProps) {
  const selectedRows = rows.filter((r) => selected.includes(r.id));
  const selectedClientId = selectedRows[0]?.client_id ?? null;
  // Con una tildada, solo se pueden sumar las facturables del mismo cliente (una factura es de un solo cliente).
  const disabledReason = (row: BillableOca): string | null => {
    if (!row.billable) return row.problems.join(' ');
    if (selectedClientId !== null && row.client_id !== selectedClientId && !selected.includes(row.id)) return 'Una factura es de un solo cliente: destildá las OCA del otro cliente para elegir esta.';
    return null;
  };

  const identification = (row: BillableOca) => (
    <Box>
      <Typography variant="subtitle2" fontWeight={700}>OCA {row.number}</Typography>
      <Typography variant="body2">{row.client?.razonSocial || '—'}</Typography>
      <Typography variant="caption" color="text.secondary" display="block">
        {row.project ? <ProjectCodeLabel project={row.project} linkParent={false} /> : 'Sin proyecto'} · {formatDate(row.date)}
      </Typography>
    </Box>
  );

  const amount = (row: BillableOca) => (
    <Box>
      <Typography variant="body2" fontWeight={700}>{formatMoney(row.net_amount, 'ARS')} <Typography component="span" variant="caption">+ IVA</Typography></Typography>
      <Typography variant="caption" color="text.secondary" display="block">
        {TYPE_LABEL[row.type]} · {formatHours(row.hours.total)}
      </Typography>
      {!!row.materials_total && (
        <Typography variant="caption" color="text.secondary" display="block">Incluye materiales {formatMoney(row.materials_total, 'ARS')}</Typography>
      )}
    </Box>
  );

  const status = (row: BillableOca) => (
    <Stack spacing={0.5} alignItems="flex-start">
      {row.billable ? (
        <Chip size="small" color="success" label="Lista para facturar" />
      ) : (
        row.problems.map((problem) => <Chip key={problem} size="small" color="warning" variant="outlined" label={problem.replace(/^La OCA /, '').replace(/\.$/, '')} sx={{ height: 'auto', '& .MuiChip-label': { whiteSpace: 'normal', py: 0.25 } }} />)
      )}
    </Stack>
  );

  const actions = (row: BillableOca) => canWrite && row.billable && (
    <Button size="small" variant="contained" onClick={(e) => { e.stopPropagation(); onBill([row]); }}>Facturar</Button>
  );

  const checkbox = (row: BillableOca) => {
    const reason = disabledReason(row);
    return (
      <Tooltip title={reason || ''}>
        <span>
          <Checkbox
            size="small" checked={selected.includes(row.id)} disabled={!canWrite || !!reason}
            onClick={(e) => e.stopPropagation()} onChange={() => onToggle(row)}
            inputProps={{ 'aria-label': `Elegir la OCA ${row.number}` }}
          />
        </span>
      </Tooltip>
    );
  };

  return (
    <>
      {selectedRows.length > 1 && canWrite && (
        <Box display="flex" justifyContent="flex-end" mb={1}>
          <Button variant="contained" onClick={() => onBill(selectedRows)}>Facturar {selectedRows.length} seleccionadas</Button>
        </Box>
      )}

      {/* Mobile Cards */}
      <Box sx={{ display: { xs: 'block', md: 'none' } }}>
        {rows.length === 0 ? (
          <Typography color="text.secondary" textAlign="center" py={4}>No hay OCAs aprobadas para facturar</Typography>
        ) : (
          <Stack spacing={2}>
            {rows.map((row) => (
              <Card key={row.id} sx={{ p: 2, borderRadius: 2 }}>
                <Box display="flex" justifyContent="space-between" alignItems="flex-start" gap={1} mb={1.5}>
                  <Box display="flex" alignItems="flex-start" gap={0.5}>
                    {canWrite && checkbox(row)}
                    {identification(row)}
                  </Box>
                  {actions(row)}
                </Box>
                <Stack spacing={1.5}>
                  <Box><Typography variant="overline" color="text.secondary">Importe</Typography>{amount(row)}</Box>
                  <Box><Typography variant="overline" color="text.secondary">Estado</Typography>{status(row)}</Box>
                </Stack>
              </Card>
            ))}
          </Stack>
        )}
      </Box>

      {/* Desktop Table */}
      <Box sx={{ display: { xs: 'none', md: 'block' } }}>
        <TableContainer component={Paper} elevation={2}>
          <Table>
            <TableHead>
              <TableRow>
                {canWrite && <TableCell padding="checkbox" />}
                <TableCell>OCA</TableCell>
                <TableCell>Importe</TableCell>
                <TableCell>Estado</TableCell>
                {canWrite && <TableCell />}
              </TableRow>
            </TableHead>
            <TableBody>
              {rows.length === 0 ? (
                <TableRow><TableCell colSpan={canWrite ? 5 : 3} align="center">No hay OCAs aprobadas para facturar</TableCell></TableRow>
              ) : rows.map((row) => (
                <TableRow key={row.id} hover sx={{ verticalAlign: 'top' }}>
                  {canWrite && <TableCell padding="checkbox">{checkbox(row)}</TableCell>}
                  <TableCell>{identification(row)}</TableCell>
                  <TableCell>{amount(row)}</TableCell>
                  <TableCell>{status(row)}</TableCell>
                  {canWrite && <TableCell align="right">{actions(row)}</TableCell>}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Box>
    </>
  );
}
