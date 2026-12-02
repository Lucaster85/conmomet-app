'use client';
import React, { useEffect, useState } from 'react';
import {
  Autocomplete, Button, DialogActions, DialogContent, DialogTitle, Stack, TextField, Typography,
} from '@mui/material';
import AppDialog from '@/components/common/AppDialog';
import { Additional, AdditionalService, LookupAdditionalAssignee, LookupService } from '../../utils/api';
import { assigneesLabel } from '../../utils/additionalFinish';

// Asignar / reasignar responsables de un adicional (FLOWS.md §88). La lista sale de
// /lookup/additional-assignees (additionals_update o admin_granted), no de GET /users: alcanza con
// additionals_update, sin users_read. No se precarga al usuario actual ni a los responsables de
// antes: el set se reemplaza completo y Confirmar queda deshabilitado con la lista vacía (§27).
export const ASSIGNMENT_COMMENT_MAX = 1000;

interface AssignAdditionalDialogProps {
  open: boolean;
  additional: Pick<Additional, 'id' | 'code' | 'name' | 'budgetAssignees'> | null;
  onClose: () => void;
  onAssigned: (updated: Additional) => void;
  onError: (message: string) => void;
}

export default function AssignAdditionalDialog({ open, additional, onClose, onAssigned, onError }: AssignAdditionalDialogProps) {
  const [options, setOptions] = useState<LookupAdditionalAssignee[]>([]);
  const [assigneeIds, setAssigneeIds] = useState<number[]>([]);
  const [comment, setComment] = useState('');
  const [loadingOptions, setLoadingOptions] = useState(false);
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    if (!open || !additional) return;
    setAssigneeIds([]);
    setComment('');
    setLoadingOptions(true);
    LookupService.getAdditionalAssignees()
      .then(setOptions)
      .catch((err) => {
        setOptions([]);
        onError(err instanceof Error ? err.message : 'Error al cargar los posibles responsables');
      })
      .finally(() => setLoadingOptions(false));
    // onError es una función inline del padre: no debe re-disparar la carga.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, additional?.id]);

  const handleConfirm = async () => {
    if (!additional || assigneeIds.length === 0 || processing) return;
    setProcessing(true);
    try {
      const updated = await AdditionalService.assign(additional.id, assigneeIds, comment.trim() || undefined);
      onAssigned(updated);
      onClose();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Error al asignar el adicional');
    } finally {
      setProcessing(false);
    }
  };

  const current = additional ? assigneesLabel(additional) : '';

  return (
    <AppDialog open={open} onClose={onClose} maxWidth="xs" fullWidth>
      <DialogTitle>{current ? 'Reasignar adicional' : 'Asignar adicional'}</DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ mt: 1 }}>
          <Typography variant="body2" color="text.secondary">
            Adicional <strong>{additional?.code}</strong>{additional ? ` — ${additional.name}` : ''}. Los responsables reciben un aviso
            y lo ven en su tablero.
          </Typography>
          {current && (
            <Typography variant="body2">
              Responsables actuales: <strong>{current}</strong>. Los que elijas los reemplazan.
            </Typography>
          )}
          <Autocomplete
            multiple
            options={options}
            loading={loadingOptions}
            getOptionLabel={(u) => `${u.name} ${u.lastname}`}
            value={options.filter((u) => assigneeIds.includes(u.id))}
            onChange={(_e, value) => setAssigneeIds(value.map((u) => u.id))}
            renderInput={(params) => <TextField {...params} label="Asignar a *" placeholder="Elegir responsables" />}
            isOptionEqualToValue={(a, b) => a.id === b.id}
          />
          <TextField
            label="Comentario (opcional)"
            placeholder="Ej: armá el presupuesto de materiales"
            multiline
            minRows={2}
            fullWidth
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            inputProps={{ maxLength: ASSIGNMENT_COMMENT_MAX }}
            helperText={`${comment.length}/${ASSIGNMENT_COMMENT_MAX}`}
          />
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancelar</Button>
        <Button variant="contained" onClick={handleConfirm} disabled={processing || assigneeIds.length === 0}>
          Confirmar
        </Button>
      </DialogActions>
    </AppDialog>
  );
}
