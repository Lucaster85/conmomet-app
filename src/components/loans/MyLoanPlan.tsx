'use client';
import React, { useState } from 'react';
import { Box, Button, Chip, Collapse, Stack, Typography } from '@mui/material';
import { Loan } from '@/utils/api';
import { formatLoanMoney, installmentStatus, loanPlanSummary, paidOf, quincenaPhrase, shortQuincena } from '@/utils/loanInstallments';

/** "Mi plan de cuotas" en el portal: cuánto falta, cuándo termina y cada cuota, en palabras simples. */
export default function MyLoanPlan({ loan }: { loan: Loan }) {
  const [open, setOpen] = useState(false);
  const installments = loan.installments || [];
  if (installments.length === 0) return null;

  const money = (value: number) => formatLoanMoney(value, loan.currency);
  const summary = loanPlanSummary(loan);

  // "6 cuotas de $10.000 y 1 de $1.000"
  const counts = new Map<number, number>();
  installments
    .filter((i) => i.status === 'scheduled')
    .forEach((i) => counts.set(Number(i.total_amount), (counts.get(Number(i.total_amount)) || 0) + 1));
  const parts = [...counts.entries()].map(([amount, count], index) =>
    `${count}${index === 0 ? ` cuota${count === 1 ? '' : 's'}` : ''} de ${money(amount)}`);
  const breakdown = parts.length > 1 ? `${parts.slice(0, -1).join(', ')} y ${parts[parts.length - 1]}` : parts[0];

  return (
    <Box width="100%">
      {summary.endsAt && (
        <Typography variant="body2" fontWeight={500}>
          Te faltan {money(summary.pending)}: {breakdown}. Terminás en {quincenaPhrase(summary.endsAt)}.
        </Typography>
      )}
      {summary.inPayroll > 0 && (
        <Typography variant="body2" color="primary.main">
          {money(summary.inPayroll)} en una liquidación que todavía no se pagó.
        </Typography>
      )}
      {(loan.interestApplications || []).map((app) => (
        <Typography key={app.id} variant="body2" color="warning.dark">
          Interés por postergación +{money(app.interest_amount)} ({new Date(`${app.applied_at.slice(0, 10)}T12:00:00`).toLocaleDateString('es-AR')})
        </Typography>
      ))}
      <Button size="small" onClick={() => setOpen((value) => !value)} sx={{ px: 0 }}>
        {open ? 'Ocultar mi plan de cuotas' : 'Mi plan de cuotas'}
      </Button>
      <Collapse in={open}>
        <Stack spacing={1} mt={1}>
          {installments.map((inst) => (
            <Box key={inst.id} display="flex" justifyContent="space-between" alignItems="center" gap={1}>
              <Box>
                <Typography variant="body2">
                  {inst.kind === 'carryover' ? 'Saldo postergado' : `Cuota ${inst.installment_number}/${loan.num_installments}`} · {money(inst.total_amount)}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {shortQuincena(inst)}
                  {inst.status === 'partial' && ` · pagaste ${money(paidOf(inst))}, el resto va al final`}
                  {inst.status === 'deferred' && ' · se cobra al final'}
                </Typography>
              </Box>
              <Chip size="small" label={installmentStatus(inst).label} color={installmentStatus(inst).color} />
            </Box>
          ))}
        </Stack>
      </Collapse>
    </Box>
  );
}
