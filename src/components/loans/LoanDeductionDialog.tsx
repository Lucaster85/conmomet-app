'use client';
import React, { useEffect, useState } from 'react';
import { Alert, Box, Button, DialogActions, DialogContent, DialogTitle, Stack, TextField, Typography, useMediaQuery, useTheme } from '@mui/material';
import { WhatsApp as WhatsAppIcon } from '@mui/icons-material';
import AppDialog from '@/components/common/AppDialog';
import CurrencyInput from '@/components/CurrencyInput';
import { LoanDeductionResult, PayrollAdjustmentService } from '@/utils/api';
import { deductionWhatsAppMessage, EntryLoan, formatLoanMoney, installmentTitle, quincenaPhrase } from '@/utils/loanInstallments';
import { buildWhatsAppLink } from '@/utils/whatsapp';

interface Props {
  /** Lo que la liquidación tiene del préstamo; `null` = cerrado. */
  loan: EntryLoan | null;
  entryId: number;
  employee?: { name: string; phone?: string | null };
  onClose: () => void;
  /** Se llama apenas se guarda, para refrescar la quincena. */
  onSaved: () => void;
}

export default function LoanDeductionDialog({ loan, ...props }: Props) {
  // El formulario se monta de nuevo en cada apertura y se queda con la foto de ese momento: al
  // refrescar la quincena después de guardar, `loan` cambia y no tiene que pisar lo que se ve.
  const [snapshot, setSnapshot] = useState<EntryLoan | null>(null);
  useEffect(() => {
    setSnapshot((current) => (loan === null ? null : current ?? loan));
  }, [loan]);

  if (!snapshot) return null;
  return <DeductionForm key={`${props.entryId}-${snapshot.loanId}`} loan={snapshot} {...props} />;
}

function DeductionForm({ loan, entryId, employee, onClose, onSaved }: Props & { loan: EntryLoan }) {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const [amount, setAmount] = useState<number | null>(loan.paid);
  const [reason, setReason] = useState(loan.reason || '');
  const [preview, setPreview] = useState<LoanDeductionResult | null>(null);
  const [saved, setSaved] = useState<LoanDeductionResult | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const money = (value: number) => formatLoanMoney(value, loan.currency);
  const valid = amount !== null && amount >= 0 && amount <= loan.due;
  const short = valid && amount < loan.due;
  const changedBefore = loan.paid < loan.due;

  useEffect(() => {
    setPreview(null);
    if (!valid || saved) return;
    let active = true;
    const timeout = setTimeout(() => {
      PayrollAdjustmentService.loanDeduction({ payroll_entry_id: entryId, loan_id: loan.loanId, amount: amount as number, preview: true })
        .then((result) => { if (active) { setPreview(result); setError(''); } })
        .catch((err) => { if (active) setError(err instanceof Error ? err.message : 'Error al calcular la vista previa'); });
    }, 300);
    return () => { active = false; clearTimeout(timeout); };
  }, [amount, valid, saved, entryId, loan.loanId]);

  const handleSave = async () => {
    if (!valid) return;
    setSaving(true);
    setError('');
    try {
      const result = await PayrollAdjustmentService.loanDeduction({
        payroll_entry_id: entryId, loan_id: loan.loanId, amount: amount as number, reason: reason.trim(),
      });
      setSaved(result);
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al cambiar la cuota del préstamo');
    } finally {
      setSaving(false);
    }
  };

  const describe = (result: LoanDeductionResult) => {
    if (result.carried === 0) {
      return <>Se descuenta la cuota completa: <strong>{money(result.amount_paid)}</strong>.{changedBefore && ' Se deshace el cambio anterior.'}</>;
    }
    return (
      <>
        Se descuentan <strong>{money(result.amount_paid)}</strong>. Los saldos postergados pasan a{' '}
        <strong>{money(result.deferred_balance)}</strong> y se cobran al final en{' '}
        <strong>{result.queue.length} cuota{result.queue.length === 1 ? '' : 's'}</strong>
        {result.queue[0] && <> (desde {quincenaPhrase(result.queue[0])})</>}.
        {result.last_due && <> El préstamo termina en {quincenaPhrase(result.last_due)}.</>}
      </>
    );
  };

  const sendWhatsApp = () => {
    if (!saved || !employee?.phone) return;
    const message = deductionWhatsAppMessage({
      name: employee.name, paid: saved.amount_paid, carried: saved.carried, currency: loan.currency,
      pendingCount: saved.pending_count, lastDue: saved.last_due,
    });
    window.open(buildWhatsAppLink(employee.phone, message), '_blank');
  };

  return (
    <AppDialog open onClose={onClose} maxWidth="sm" fullWidth fullScreen={isMobile}>
      <DialogTitle>Cuota de préstamo de esta quincena</DialogTitle>
      <DialogContent>
        {saved ? (
          <Alert severity="success" sx={{ mt: 1 }}>{describe(saved)}</Alert>
        ) : (
          <Stack spacing={2} sx={{ mt: 1 }}>
            <Box>
              {loan.rows.map((row) => (
                <Typography key={row.id} variant="body2" color="text.secondary">
                  {installmentTitle(row, loan.numInstallments)}: {money(row.total_amount)}
                </Typography>
              ))}
              {loan.deferredBalance > 0 && (
                <Typography variant="body2" color="warning.dark">
                  Este préstamo ya tiene {money(loan.deferredBalance)} postergados.
                </Typography>
              )}
            </Box>

            <CurrencyInput
              label="Descontar esta quincena"
              currency={loan.currency}
              value={amount}
              onChange={setAmount}
              showZero
              fullWidth
              error={amount !== null && !valid}
              helperText={amount !== null && !valid ? `Tiene que estar entre 0 y ${money(loan.due)}.` : `La cuota es de ${money(loan.due)}.`}
            />
            <Box display="flex" gap={1} flexWrap="wrap">
              <Button size="small" variant="outlined" color="warning" onClick={() => setAmount(0)}>Postergar cuota</Button>
              <Button size="small" variant="outlined" onClick={() => setAmount(loan.due)}>Descontar completa</Button>
            </Box>

            {short && (
              <TextField
                label="Motivo *"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Ej: pidió postergar por gastos médicos"
                inputProps={{ maxLength: 500 }}
                fullWidth
                multiline
                minRows={2}
              />
            )}

            {preview && <Alert severity="info">{describe(preview)}</Alert>}
            {error && <Alert severity="error">{error}</Alert>}
          </Stack>
        )}
      </DialogContent>
      <DialogActions>
        {saved ? (
          <>
            {saved.carried > 0 && employee?.phone && (
              <Button color="success" startIcon={<WhatsAppIcon />} onClick={sendWhatsApp}>Avisar por WhatsApp</Button>
            )}
            <Button variant="contained" onClick={onClose}>Cerrar</Button>
          </>
        ) : (
          <>
            <Button onClick={onClose}>Cancelar</Button>
            <Button variant="contained" onClick={handleSave} disabled={!valid || saving || (short && !reason.trim())}>
              {saving ? 'Guardando...' : 'Guardar'}
            </Button>
          </>
        )}
      </DialogActions>
    </AppDialog>
  );
}
