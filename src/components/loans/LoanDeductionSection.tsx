'use client';
import React, { useState } from 'react';
import { Box, Button, Chip, Stack, Typography } from '@mui/material';
import { PayrollLoanInstallment } from '@/utils/api';
import { formatLoanMoney, installmentTitle, summarizeEntryLoans } from '@/utils/loanInstallments';
import LoanDeductionDialog from './LoanDeductionDialog';

interface Props {
  entryId: number;
  installments: PayrollLoanInstallment[];
  employee?: { name: string; phone?: string | null };
  /** Con permiso, quincena abierta y liquidación sin pagar. */
  canEdit: boolean;
  onChanged: () => void;
}

/** "Descontar esta quincena" por préstamo, dentro de los ajustes de una liquidación. */
export default function LoanDeductionSection({ entryId, installments, employee, canEdit, onChanged }: Props) {
  const [editingId, setEditingId] = useState<number | null>(null);
  const loans = summarizeEntryLoans(installments);
  const editing = loans.find((l) => l.loanId === editingId) || null;

  return (
    <Box mb={2}>
      <Typography variant="subtitle2" mb={1}>Cuota de Préstamo</Typography>
      <Stack spacing={1.5}>
        {loans.map((loan) => {
          const money = (value: number) => formatLoanMoney(value, loan.currency);
          const changed = loan.paid < loan.due;
          return (
            <Box key={loan.loanId} display="flex" justifyContent="space-between" alignItems="center" gap={2} flexWrap="wrap">
              <Box>
                <Typography variant="body2" color="text.secondary">
                  {loan.rows.map((r) => installmentTitle(r, loan.numInstallments)).join(' + ')}
                  {loan.deferredBalance > 0 && ` · hay ${money(loan.deferredBalance)} postergados`}
                </Typography>
                <Typography variant="body2" fontWeight={600}>
                  Descontar esta quincena: {money(loan.paid)}
                  {changed && <Chip size="small" color="warning" label={loan.paid > 0 ? 'Parcial' : 'Postergada'} sx={{ ml: 1 }} />}
                </Typography>
                {changed && loan.reason && (
                  <Typography variant="caption" color="text.secondary">Motivo: {loan.reason}</Typography>
                )}
              </Box>
              {canEdit && (
                <Button size="small" variant="outlined" onClick={() => setEditingId(loan.loanId)}>Cambiar</Button>
              )}
            </Box>
          );
        })}
      </Stack>
      <LoanDeductionDialog
        loan={editing}
        entryId={entryId}
        employee={employee}
        onClose={() => setEditingId(null)}
        onSaved={onChanged}
      />
    </Box>
  );
}
