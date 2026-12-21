'use client';
import React, { useEffect, useRef, useState } from 'react';
import {
  Box, Button, DialogActions, DialogContent, DialogTitle, IconButton, Link, Stack, Tooltip, Typography,
} from '@mui/material';
import { DeleteOutlined as DeleteIcon, UploadFileOutlined as UploadIcon } from '@mui/icons-material';
import AppDialog from '@/components/common/AppDialog';
import GearSpinner from '../GearSpinner';
import { useFileViewer } from '../common/FileViewer';
import { FILE_KIND_ICON } from '../common/FilesButton';
import { getFileKind } from '../../utils/fileKind';
import { BudgetAttachment, BudgetService } from '../../utils/api';

// Archivos externos del presupuesto (FLOWS.md §97): el documento que se arma por fuera en Word, Excel o PDF.
// Se suben en cualquier estado y se borran solo en borrador. Subir y borrar es independiente del
// formulario: se guarda en el acto.
export const ATTACHMENT_ACCEPT = '.pdf,.doc,.docx,.xls,.xlsx,.jpg,.jpeg,.png';

interface Props {
  budgetId: number;
  isDraft: boolean;
  attachments?: BudgetAttachment[];
  // budgets_update + budget_prices_read.
  canManage: boolean;
  // El título lo pone quien la usa (el panel "Documentos del presupuesto").
  hideTitle?: boolean;
  onChange: (attachments: BudgetAttachment[]) => void;
  onError: (message: string) => void;
}

export default function BudgetAttachmentsSection({ budgetId, isDraft, attachments, canManage, hideTitle = false, onChange, onError }: Props) {
  const { openFile } = useFileViewer();
  const inputRef = useRef<HTMLInputElement>(null);
  const [files, setFiles] = useState<BudgetAttachment[]>(attachments || []);
  const [processing, setProcessing] = useState(false);
  const [toDelete, setToDelete] = useState<BudgetAttachment | null>(null);

  useEffect(() => { setFiles(attachments || []); }, [budgetId, attachments]);

  const apply = (next: BudgetAttachment[]) => {
    setFiles(next);
    onChange(next);
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(e.target.files || []);
    // Permite volver a elegir el mismo archivo.
    e.target.value = '';
    if (selected.length === 0) return;
    setProcessing(true);
    try {
      const res = await BudgetService.addAttachments(budgetId, selected);
      apply(res.data);
      if (res.warnings.length > 0) onError(res.warnings.join(' '));
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Error al subir el archivo');
    } finally {
      setProcessing(false);
    }
  };

  const handleDelete = async () => {
    if (!toDelete) return;
    setProcessing(true);
    try {
      apply(await BudgetService.removeAttachment(budgetId, toDelete.id));
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Error al borrar el archivo');
    } finally {
      setToDelete(null);
      setProcessing(false);
    }
  };

  return (
    <Box>
      <Box display="flex" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={1} mb={1}>
        {!hideTitle ? <Typography variant="subtitle2" fontWeight={700}>Archivos del presupuesto</Typography> : <Box />}
        {canManage && (
          <>
            <Button size="small" variant="outlined" disabled={processing} startIcon={processing ? <GearSpinner size={16} /> : <UploadIcon />} onClick={() => inputRef.current?.click()}>
              Subir archivos
            </Button>
            <input ref={inputRef} type="file" hidden multiple accept={ATTACHMENT_ACCEPT} onChange={handleUpload} />
          </>
        )}
      </Box>

      {files.length === 0 ? (
        <Typography variant="body2" color="text.secondary">
          Sin archivos. Se puede adjuntar el presupuesto armado por fuera (Word, Excel, PDF o imagen): hasta 10 archivos por vez, de 20 MB cada uno, y se pueden seguir sumando después.
        </Typography>
      ) : (
        <Stack spacing={0.5}>
          {files.map((f) => (
            <Box key={f.id} display="flex" alignItems="center" gap={1}>
              {FILE_KIND_ICON[getFileKind(f.file_url, f.file_name || undefined)]}
              <Box flex={1} minWidth={0}>
                <Link component="button" type="button" variant="body2" onClick={() => openFile(f.file_url, f.file_name || undefined)} sx={{ display: 'block', maxWidth: '100%', textAlign: 'left', wordBreak: 'break-word' }}>
                  {f.file_name || 'Archivo'}
                </Link>
                <Typography variant="caption" color="text.secondary">
                  {new Date(f.createdAt).toLocaleDateString('es-AR')}
                  {f.uploader ? ` · ${f.uploader.name} ${f.uploader.lastname}` : ''}
                </Typography>
              </Box>
              {canManage && isDraft && (
                <Tooltip title="Borrar">
                  <IconButton size="small" color="error" disabled={processing} onClick={() => setToDelete(f)}>
                    <DeleteIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
              )}
            </Box>
          ))}
        </Stack>
      )}

      <AppDialog open={!!toDelete} onClose={() => setToDelete(null)} maxWidth="xs" fullWidth>
        <DialogTitle>Borrar archivo</DialogTitle>
        <DialogContent>
          <Typography variant="body2">Se va a borrar <strong>{toDelete?.file_name}</strong>. No se puede deshacer.</Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setToDelete(null)}>Volver</Button>
          <Button color="error" variant="contained" onClick={handleDelete} disabled={processing}>Borrar</Button>
        </DialogActions>
      </AppDialog>
    </Box>
  );
}
