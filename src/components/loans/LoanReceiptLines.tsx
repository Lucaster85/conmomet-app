'use client';
import React from 'react';
import { Box, Typography } from '@mui/material';
import { PayrollLoanInstallment } from '@/utils/api';
import { formatLoanMoney, installmentTitle, paidOf } from '@/utils/loanInstallments';

interface Props {
  installments?: PayrollLoanInstallment[];
  /** `loan_installments_deducted` de la liquidación, en pesos: respaldo si no vienen las cuotas. */
  total: number;
  variant?: 'body2' | 'caption';
}

/**
 * Líneas de préstamo de un recibo (detalle e impresión de la quincena y portal del empleado). Una
 * cuota pagada en parte o postergada lo dice, y a dónde va la diferencia.
 */
export default function LoanReceiptLines({ installments = [], total, variant = 'body2' }: Props) {
  const line = (key: React.Key, label: React.ReactNode, amount: number, notes: string[] = []) => (
    <Box key={key}>
      <Box display="flex" justifyContent="space-between" gap={1}>
        <Typography variant={variant} color="error.main">{label}</Typography>
        <Typography variant={variant} color="error.main">-{formatLoanMoney(amount)}</Typography>
      </Box>
      {notes.map((note) => (
        <Typography key={note} variant="caption" color="text.secondary" display="block" textAlign="right">{note}</Typography>
      ))}
    </Box>
  );

  if (installments.length === 0) {
    return Number(total) > 0 ? line('total', 'Cuota de Préstamo', Number(total)) : null;
  }

  return (
    <>
      {installments.map((inst) => {
        // En USD los importes de la cuota son dólares; lo descontado en pesos es payment.amount_ars,
        // a la cotización de ESA quincena.
        const currency = inst.loan?.currency || 'ARS';
        const paid = paidOf(inst);
        const pesos = currency === 'USD' ? Number(inst.payment?.amount_ars ?? 0) : paid;
        const notes: string[] = [];
        if (inst.status === 'partial') {
          notes.push(`Pago parcial: ${formatLoanMoney(paid, currency)} de ${formatLoanMoney(inst.total_amount, currency)}; los ${formatLoanMoney(inst.carried_amount ?? 0, currency)} restantes se cobran al final del préstamo.`);
        }
        if (inst.status === 'deferred') {
          notes.push(`Cuota de ${formatLoanMoney(inst.total_amount, currency)} postergada: se cobra al final del préstamo.`);
        }
        if (currency === 'USD' && inst.payment?.exchange_rate != null) {
          notes.push(`${formatLoanMoney(paid, 'USD')} · cotización ${formatLoanMoney(inst.payment.exchange_rate)} del ${new Date(inst.payment.date + 'T12:00:00').toLocaleDateString('es-AR')}`);
        }
        return line(
          inst.id,
          <>
            Cuota de Préstamo
            <Typography component="span" variant="caption" color="text.secondary"> ({installmentTitle(inst, inst.loan?.num_installments)})</Typography>
          </>,
          pesos,
          notes,
        );
      })}
    </>
  );
}
