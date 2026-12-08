'use client';
import React from 'react';
import { Alert, Box, Card, Chip, Paper, Stack, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Tooltip, Typography } from '@mui/material';
import { Loan, LoanInstallment } from '@/utils/api';
import { formatLoanMoney, installmentStatus, loanPlanSummary, paidOf, payrollNote, quincenaPhrase, shortQuincena } from '@/utils/loanInstallments';

/**
 * Plan de cuotas de un préstamo de cuota fija en el detalle del administrativo: resumen, estado de
 * cada cuota (con lo pagado, lo que mandó a los saldos postergados y el motivo) y la cola al final.
 */
export default function LoanPlanDetail({ loan }: { loan: Loan }) {
  const installments = loan.installments || [];
  const money = (value: number) => formatLoanMoney(value, loan.currency);
  const summary = loanPlanSummary(loan);
  const moved = summary.endsAt && summary.originalEndsAt && summary.deferred > 0;

  const title = (inst: LoanInstallment) =>
    inst.kind === 'carryover' ? `${inst.installment_number} · saldo postergado` : `${inst.installment_number}/${loan.num_installments}`;
  const chip = (inst: LoanInstallment) => {
    const status = installmentStatus(inst);
    return <Chip size="small" label={status.label} color={status.color} />;
  };
  const motive = (inst: LoanInstallment) => (inst.carried_amount && inst.adjustment_reason ? inst.adjustment_reason : '');

  if (installments.length === 0) {
    return (
      <Typography variant="body2" color="text.secondary" sx={{ py: 2, textAlign: 'center' }}>
        Todavía no se generó el plan de cuotas.
      </Typography>
    );
  }

  return (
    <Stack spacing={1.5}>
      <Alert severity={summary.deferred > 0 ? 'warning' : 'info'} icon={false}>
        <Typography variant="body2">
          Pactado: {loan.num_installments} cuotas de {money(Number(loan.installment_amount || 0))} · Pagado: {money(summary.paid)}
          {summary.inPayroll > 0 && ` · En liquidación: ${money(summary.inPayroll)}`} · Pendiente: {money(summary.pending)}
        </Typography>
        {summary.deferred > 0 && (
          <Typography variant="body2" fontWeight={600}>
            Saldos postergados: {money(summary.deferred)}
            {summary.interest > 0 && ` (interés aplicado: ${money(summary.interest)})`}
          </Typography>
        )}
        {summary.endsAt && (
          <Typography variant="body2">
            Termina en {quincenaPhrase(summary.endsAt)}
            {moved && ` (antes: ${shortQuincena(summary.originalEndsAt!)})`}.
          </Typography>
        )}
      </Alert>

      {/* Mobile Cards */}
      <Box sx={{ display: { xs: 'block', md: 'none' } }}>
        <Stack spacing={1.5}>
          {installments.map((inst) => (
            <Card key={inst.id} sx={{ p: 1.5, borderRadius: 2 }}>
              <Box display="flex" justifyContent="space-between" alignItems="center" mb={0.5}>
                <Typography variant="body2" fontWeight={700}>Cuota {title(inst)}</Typography>
                {chip(inst)}
              </Box>
              <Typography variant="body2" color="text.secondary">{shortQuincena(inst)}</Typography>
              <Typography variant="body2">
                Importe: {money(inst.total_amount)} (capital {money(inst.principal_amount)}, interés {money(inst.interest_amount)})
              </Typography>
              {paidOf(inst) > 0 && <Typography variant="body2">Descontado: {money(paidOf(inst))}</Typography>}
              {payrollNote(inst) && <Typography variant="body2" color="primary.main">{payrollNote(inst)}</Typography>}
              {Number(inst.carried_amount) > 0 && (
                <Typography variant="body2" color="warning.dark">A saldos postergados: {money(Number(inst.carried_amount))}</Typography>
              )}
              {motive(inst) && <Typography variant="caption" color="text.secondary">Motivo: {motive(inst)}</Typography>}
            </Card>
          ))}
        </Stack>
      </Box>

      {/* Desktop Table */}
      <Box sx={{ display: { xs: 'none', md: 'block' } }}>
        <TableContainer component={Paper} elevation={0} sx={{ border: '1px solid', borderColor: 'divider' }}>
          <Table size="small">
            <TableHead>
              <TableRow sx={{ bgcolor: '#F8FAFC' }}>
                <TableCell><strong>Cuota</strong></TableCell>
                <TableCell><strong>Vence</strong></TableCell>
                <TableCell align="right"><strong>Capital</strong></TableCell>
                <TableCell align="right"><strong>Interés</strong></TableCell>
                <TableCell align="right"><strong>Importe</strong></TableCell>
                <TableCell align="right"><strong>Descontado</strong></TableCell>
                <TableCell align="right"><strong>Postergado</strong></TableCell>
                <TableCell align="center"><strong>Estado</strong></TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {installments.map((inst) => (
                <TableRow key={inst.id} hover sx={inst.kind === 'carryover' ? { bgcolor: 'rgba(237, 108, 2, 0.06)' } : undefined}>
                  <TableCell>{title(inst)}</TableCell>
                  <TableCell>{shortQuincena(inst)}</TableCell>
                  <TableCell align="right">{money(inst.principal_amount)}</TableCell>
                  <TableCell align="right" sx={{ color: 'text.secondary' }}>{money(inst.interest_amount)}</TableCell>
                  <TableCell align="right" sx={{ fontWeight: 'bold' }}>{money(inst.total_amount)}</TableCell>
                  <TableCell align="right">{paidOf(inst) > 0 ? money(paidOf(inst)) : '—'}</TableCell>
                  <TableCell align="right" sx={{ color: 'warning.dark' }}>
                    {Number(inst.carried_amount) > 0 ? money(Number(inst.carried_amount)) : '—'}
                  </TableCell>
                  <TableCell align="center">
                    {motive(inst) ? <Tooltip title={`Motivo: ${motive(inst)}`}>{chip(inst)}</Tooltip> : chip(inst)}
                    {payrollNote(inst) && (
                      <Typography variant="caption" color="text.secondary" display="block">{payrollNote(inst)}</Typography>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Box>
    </Stack>
  );
}
