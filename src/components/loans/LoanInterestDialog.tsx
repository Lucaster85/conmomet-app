'use client';
import React, { useEffect, useState } from 'react';
import {
  Alert, Button, DialogActions, DialogContent, DialogTitle, InputAdornment, Stack, TextField, ToggleButton,
  ToggleButtonGroup, Typography, useMediaQuery, useTheme,
} from '@mui/material';
import { WhatsApp as WhatsAppIcon } from '@mui/icons-material';
import AppDialog from '@/components/common/AppDialog';
import CurrencyInput from '@/components/CurrencyInput';
import { CarryoverInterestData, CarryoverInterestResult, Loan, LoanService } from '@/utils/api';
import { formatLoanMoney, interestWhatsAppMessage, quincenaPhrase } from '@/utils/loanInstallments';
import { buildWhatsAppLink } from '@/utils/whatsapp';

interface Props {
  loan: Loan;
  onClose: () => void;
  onSaved: () => void;
}

/** Interés por postergación en un préstamo de cuota fija: % sobre lo postergado o monto fijo. */
export default function LoanInterestDialog({ loan, onClose, onSaved }: Props) {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const [mode, setMode] = useState<CarryoverInterestData['base_type']>('deferred_balance');
  const [rate, setRate] = useState<number | null>(Number(loan.monthly_interest_percent) || null);
  const [amount, setAmount] = useState<number | null>(null);
  const [reason, setReason] = useState('');
  const [preview, setPreview] = useState<CarryoverInterestResult | null>(null);
  const [saved, setSaved] = useState<CarryoverInterestResult | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const money = (value: number) => formatLoanMoney(value, loan.currency);
  const value = mode === 'deferred_balance' ? rate : amount;
  const data = (): CarryoverInterestData =>
    mode === 'deferred_balance' ? { base_type: mode, rate_percent: rate ?? 0 } : { base_type: mode, amount: amount ?? 0 };

  useEffect(() => {
    setPreview(null);
    setError('');
    const current = mode === 'deferred_balance' ? rate : amount;
    if (!current || saved) return;
    let active = true;
    const timeout = setTimeout(() => {
      const body: CarryoverInterestData = mode === 'deferred_balance'
        ? { base_type: mode, rate_percent: current, preview: true }
        : { base_type: mode, amount: current, preview: true };
      LoanService.applyCarryoverInterest(loan.id, body)
        .then((result) => { if (active) setPreview(result); })
        .catch((err) => { if (active) setError(err instanceof Error ? err.message : 'Error al calcular'); });
    }, 300);
    return () => { active = false; clearTimeout(timeout); };
  }, [mode, rate, amount, saved, loan.id]);

  const handleSave = async () => {
    setSaving(true);
    setError('');
    try {
      const result = await LoanService.applyCarryoverInterest(loan.id, { ...data(), notes: reason.trim() });
      setSaved(result);
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al aplicar interés');
    } finally {
      setSaving(false);
    }
  };

  const describe = (result: CarryoverInterestResult) => (
    <>
      {mode === 'deferred_balance'
        ? <>{Number(rate).toLocaleString('es-AR')}% sobre {money(result.base)} postergados = <strong>{money(result.interest_amount)}</strong>. </>
        : <>Interés de <strong>{money(result.interest_amount)}</strong>. </>}
      Se suma al final: los saldos postergados quedan en <strong>{money(result.deferred_balance)}</strong>, en{' '}
      {result.queue.length} cuota{result.queue.length === 1 ? '' : 's'}.
      {result.last_due && <> El préstamo termina en {quincenaPhrase(result.last_due)}.</>}
    </>
  );

  const sendWhatsApp = () => {
    if (!saved || !loan.employee?.phone) return;
    const message = interestWhatsAppMessage({
      name: loan.employee.name, interest: saved.interest_amount, currency: loan.currency,
      pendingCount: saved.pending_count, lastDue: saved.last_due,
    });
    window.open(buildWhatsAppLink(loan.employee.phone, message), '_blank');
  };

  return (
    <AppDialog open onClose={onClose} maxWidth="sm" fullWidth fullScreen={isMobile}>
      <DialogTitle>Aplicar interés por postergación</DialogTitle>
      <DialogContent>
        {saved ? (
          <Alert severity="success" sx={{ mt: 1 }}>{describe(saved)}</Alert>
        ) : (
          <Stack spacing={2} sx={{ mt: 1 }}>
            <Typography variant="body2" color="text.secondary">
              {loan.employee?.lastname}, {loan.employee?.name}. El interés se cobra al final del préstamo; las cuotas pactadas no cambian.
            </Typography>
            <ToggleButtonGroup exclusive size="small" value={mode} onChange={(_, next) => next && setMode(next)}>
              <ToggleButton value="deferred_balance">% sobre lo postergado</ToggleButton>
              <ToggleButton value="fixed_amount">Monto fijo</ToggleButton>
            </ToggleButtonGroup>
            {mode === 'deferred_balance' ? (
              <CurrencyInput
                label="Tasa a aplicar (%) *"
                value={rate}
                onChange={setRate}
                fullWidth
                InputProps={{ startAdornment: <InputAdornment position="start">%</InputAdornment> }}
              />
            ) : (
              <CurrencyInput label="Monto del interés *" currency={loan.currency} value={amount} onChange={setAmount} fullWidth />
            )}
            <TextField
              label="Motivo *"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              fullWidth
              multiline
              minRows={2}
              placeholder="Ej: acordado al postergar la cuota de marzo"
            />
            {preview && <Alert severity="info">{describe(preview)}</Alert>}
            {error && <Alert severity="error">{error}</Alert>}
          </Stack>
        )}
      </DialogContent>
      <DialogActions>
        {saved ? (
          <>
            {loan.employee?.phone && (
              <Button color="success" startIcon={<WhatsAppIcon />} onClick={sendWhatsApp}>Avisar por WhatsApp</Button>
            )}
            <Button variant="contained" onClick={onClose}>Cerrar</Button>
          </>
        ) : (
          <>
            <Button onClick={onClose}>Cancelar</Button>
            <Button variant="contained" onClick={handleSave} disabled={!value || !reason.trim() || saving}>
              {saving ? 'Aplicando...' : 'Aplicar interés'}
            </Button>
          </>
        )}
      </DialogActions>
    </AppDialog>
  );
}
