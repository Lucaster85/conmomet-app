'use client';
import React, { useState } from 'react';
import {
  Alert, Box, Button, Card, Chip, DialogActions, DialogContent, DialogTitle, Paper, Stack, Table, TableBody,
  TableCell, TableContainer, TableHead, TableRow, TextField, Typography,
} from '@mui/material';
import AppDialog from '@/components/common/AppDialog';
import { Loan, LoanInterestApplication, LoanService } from '@/utils/api';
import { formatLoanMoney } from '@/utils/loanInstallments';

interface Props {
  loan: Loan;
  canCancel: boolean;
  onChanged: () => void;
}

const fullName = (user?: { name: string; lastname: string }) => (user ? `${user.lastname}, ${user.name}` : '—');
const date = (value: string) => new Date(`${value.slice(0, 10)}T12:00:00`).toLocaleDateString('es-AR');

/** Intereses por postergación de un préstamo de cuota fija, con su anulación. */
export default function LoanInterestList({ loan, canCancel, onChanged }: Props) {
  const [target, setTarget] = useState<LoanInterestApplication | null>(null);
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const money = (value: number) => formatLoanMoney(value, loan.currency);
  const applications = loan.interestApplications || [];

  const base = (app: LoanInterestApplication) =>
    app.base_type === 'fixed_amount'
      ? 'Monto fijo'
      : `${Number(app.rate_percent_used).toLocaleString('es-AR')}% sobre ${money(app.capital_before)} postergados`;

  const status = (app: LoanInterestApplication) => {
    if (app.status === 'cancelled') {
      return (
        <>
          <Chip size="small" label="Anulado" />
          <Typography variant="caption" color="text.secondary" display="block">
            {fullName(app.cancelledBy)}: {app.cancellation_reason}
          </Typography>
        </>
      );
    }
    return canCancel && loan.status === 'active' ? (
      <Button size="small" color="error" onClick={() => { setTarget(app); setReason(''); setError(''); }}>Anular</Button>
    ) : (
      <Chip size="small" label="Vigente" color="warning" variant="outlined" />
    );
  };

  const handleCancel = async () => {
    if (!target) return;
    setSaving(true);
    setError('');
    try {
      await LoanService.cancelInterest(loan.id, target.id, reason.trim());
      setTarget(null);
      onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al anular el interés');
    } finally {
      setSaving(false);
    }
  };

  if (applications.length === 0) {
    return (
      <Typography variant="body2" color="text.secondary" sx={{ py: 2, textAlign: 'center' }}>
        Todavía no se aplicó interés a este préstamo.
      </Typography>
    );
  }

  return (
    <>
      {/* Mobile Cards */}
      <Box sx={{ display: { xs: 'block', md: 'none' } }}>
        <Stack spacing={1.5}>
          {applications.map((app) => (
            <Card key={app.id} sx={{ p: 1.5, borderRadius: 2 }}>
              <Typography variant="body2" fontWeight={700}>{date(app.applied_at)} · +{money(app.interest_amount)}</Typography>
              <Typography variant="body2" color="text.secondary">{base(app)}</Typography>
              <Typography variant="body2">Motivo: {app.notes || '—'}</Typography>
              <Typography variant="caption" color="text.secondary" display="block" mb={0.5}>Aplicado por {fullName(app.appliedBy)}</Typography>
              {status(app)}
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
                <TableCell><strong>Fecha</strong></TableCell>
                <TableCell><strong>Cálculo</strong></TableCell>
                <TableCell align="right"><strong>Interés</strong></TableCell>
                <TableCell><strong>Motivo</strong></TableCell>
                <TableCell><strong>Aplicado por</strong></TableCell>
                <TableCell align="center"><strong>Estado</strong></TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {applications.map((app) => (
                <TableRow key={app.id} hover>
                  <TableCell>{date(app.applied_at)}</TableCell>
                  <TableCell>{base(app)}</TableCell>
                  <TableCell align="right" sx={{ fontWeight: 'bold', color: app.status === 'cancelled' ? 'text.disabled' : 'warning.dark' }}>
                    +{money(app.interest_amount)}
                  </TableCell>
                  <TableCell>{app.notes || '—'}</TableCell>
                  <TableCell>{fullName(app.appliedBy)}</TableCell>
                  <TableCell align="center">{status(app)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Box>

      <AppDialog open={!!target} onClose={() => setTarget(null)} maxWidth="xs" fullWidth>
        <DialogTitle>Anular interés</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <Typography variant="body2" color="text.secondary">
              Se quita {target ? money(target.interest_amount) : ''} de los saldos postergados. Queda en el historial como anulado.
            </Typography>
            <TextField label="Motivo *" value={reason} onChange={(e) => setReason(e.target.value)} fullWidth multiline minRows={2} />
            {error && <Alert severity="error">{error}</Alert>}
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setTarget(null)}>Volver</Button>
          <Button variant="contained" color="error" onClick={handleCancel} disabled={!reason.trim() || saving}>
            {saving ? 'Anulando...' : 'Anular interés'}
          </Button>
        </DialogActions>
      </AppDialog>
    </>
  );
}
