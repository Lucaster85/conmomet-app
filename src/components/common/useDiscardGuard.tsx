'use client';
import React, { useCallback, useEffect, useState } from 'react';
import { Button, DialogActions, DialogContent, DialogTitle, Typography } from '@mui/material';
import AppDialog from '@/components/common/AppDialog';

interface UseDiscardGuardOptions {
  /** ¿Hay cambios sin guardar? Con `false`, `requestClose` cierra directo. */
  dirty: boolean;
  /** Cierra el diálogo que se está protegiendo (y descarta lo cargado). */
  onClose: () => void;
  /** Texto de la confirmación, si el genérico no alcanza. */
  message?: string;
}

/**
 * Pide confirmación antes de cerrar un formulario largo con cambios sin guardar (FLOWS.md §89).
 *
 * `AppDialog` ya ignora el click afuera, pero Escape y "Cancelar" siguen cerrando: en un
 * presupuesto con decenas de ítems eso descartaba todo. Este hook se suma solo donde hay mucho
 * que perder; el resto de los diálogos de la app siguen cerrando con Escape como siempre.
 *
 * ```tsx
 * const { requestClose, discardDialog } = useDiscardGuard({ dirty, onClose: () => setOpen(false) });
 * <AppDialog onClose={requestClose}> ... <Button onClick={requestClose}>Cancelar</Button> </AppDialog>
 * {discardDialog}
 * ```
 *
 * - Escape en la confirmación equivale a "Volver": el doble Escape deja el formulario abierto. MUI
 *   manda el Escape solo al diálogo de más arriba, así que no se encadenan.
 * - Mientras `dirty` es `true` se registra un `beforeunload`: cerrar la pestaña o F5 preguntan.
 */
export function useDiscardGuard({ dirty, onClose, message }: UseDiscardGuardOptions) {
  const [confirmOpen, setConfirmOpen] = useState(false);

  // Los args (event, reason) de AppDialog se ignoran a propósito: Escape y Cancelar valen igual.
  const requestClose = useCallback(() => {
    if (dirty) setConfirmOpen(true);
    else onClose();
  }, [dirty, onClose]);

  const handleDiscard = () => {
    setConfirmOpen(false);
    onClose();
  };

  useEffect(() => {
    if (!dirty) return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      // Chrome viejo necesita returnValue seteado; el texto lo ignoran todos los navegadores.
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [dirty]);

  const discardDialog = (
    <AppDialog open={confirmOpen} onClose={() => setConfirmOpen(false)} maxWidth="xs" fullWidth>
      <DialogTitle>Cambios sin guardar</DialogTitle>
      <DialogContent>
        <Typography>
          {message ?? 'Hay cambios sin guardar. Si cerrás ahora se pierden. ¿Cerrar sin guardar?'}
        </Typography>
      </DialogContent>
      <DialogActions>
        <Button onClick={() => setConfirmOpen(false)} variant="contained" autoFocus>Volver</Button>
        <Button onClick={handleDiscard} color="error">Aceptar</Button>
      </DialogActions>
    </AppDialog>
  );

  return { requestClose, discardDialog, confirmOpen };
}

export default useDiscardGuard;
