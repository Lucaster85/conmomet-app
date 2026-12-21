'use client';
import React, { useRef, useState } from 'react';
import { Box, Button, DialogActions, DialogContent, DialogTitle, IconButton, Link, Stack, Tooltip, Typography } from '@mui/material';
import { DeleteOutlined as DeleteIcon, UploadFileOutlined as UploadIcon } from '@mui/icons-material';
import AppDialog from '@/components/common/AppDialog';
import GearSpinner from '../GearSpinner';
import { useFileViewer } from '../common/FileViewer';
import { FILE_KIND_ICON } from '../common/FilesButton';
import { getFileKind } from '../../utils/fileKind';
import { BudgetApprovalFile, BudgetService } from '../../utils/api';
import { ATTACHMENT_ACCEPT } from './BudgetAttachmentsSection';

// Documentos que el cliente devuelve FIRMADOS al aprobar el presupuesto (FLOWS.md §114). Se suman (varios a la vez) y se borran con el presupuesto aprobado; se guardan en el acto.
interface Props {
  budgetId: number;
  approved: boolean;
  files: BudgetApprovalFile[];
  // budgets_update.
  canManage: boolean;
  onChange: (files: BudgetApprovalFile[]) => void;
  onError: (message: string) => void;
}

export default function ApprovalFilesSection({ budgetId, approved, files, canManage, onChange, onError }: Props) {
  const { openFile } = useFileViewer();
  const inputRef = useRef<HTMLInputElement>(null);
  const [processing, setProcessing] = useState(false);
  const [toDelete, setToDelete] = useState<BudgetApprovalFile | null>(null);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(e.target.files || []);
    e.target.value = '';
    if (selected.length === 0) return;
    setProcessing(true);
    try {
      const res = await BudgetService.addApprovalFiles(budgetId, selected);
      onChange(res.data);
      if (res.warnings.length > 0) onError(res.warnings.join(' '));
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Error al subir los documentos');
    } finally {
      setProcessing(false);
    }
  };

  const handleDelete = async () => {
    if (!toDelete) return;
    setProcessing(true);
    try {
      onChange(await BudgetService.removeApprovalFile(budgetId, toDelete.id));
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Error al borrar el documento');
    } finally {
      setToDelete(null);
      setProcessing(false);
    }
  };

  return (
    <Box>
      {approved && canManage && (
        <Box mb={1}>
          <Button size="small" variant="outlined" disabled={processing} startIcon={processing ? <GearSpinner size={16} /> : <UploadIcon />} onClick={() => inputRef.current?.click()}>
            Subir archivos
          </Button>
          <input ref={inputRef} type="file" hidden multiple accept={ATTACHMENT_ACCEPT} onChange={handleUpload} />
        </Box>
      )}

      {files.length === 0 ? (
        <Typography variant="body2" color="text.secondary">
          {approved
            ? 'Todavía no se cargó ningún documento firmado. Podés elegir varios a la vez (hasta 10 por vez, de 20 MB cada uno) y seguir sumando después.'
            : 'Se cargan cuando el cliente aprueba el presupuesto.'}
        </Typography>
      ) : (
        <Stack spacing={0.5}>
          {files.map((f) => (
            <Box key={f.id} display="flex" alignItems="center" gap={1}>
              {FILE_KIND_ICON[getFileKind(f.file_url, f.file_name || undefined)]}
              <Box flex={1} minWidth={0}>
                <Link component="button" type="button" variant="body2" onClick={() => openFile(f.file_url, f.file_name || undefined)} sx={{ display: 'block', maxWidth: '100%', textAlign: 'left', wordBreak: 'break-word' }}>
                  {f.file_name || 'Documento'}
                </Link>
                <Typography variant="caption" color="text.secondary">
                  {new Date(f.createdAt).toLocaleDateString('es-AR')}
                  {f.uploader ? ` · ${f.uploader.name} ${f.uploader.lastname}` : ''}
                </Typography>
              </Box>
              {canManage && approved && (
                <Tooltip title="Borrar (queda en el historial)">
                  <IconButton size="small" color="error" disabled={processing} onClick={() => setToDelete(f)}><DeleteIcon fontSize="small" /></IconButton>
                </Tooltip>
              )}
            </Box>
          ))}
        </Stack>
      )}

      <AppDialog open={!!toDelete} onClose={() => setToDelete(null)} maxWidth="xs" fullWidth>
        <DialogTitle>Borrar documento firmado</DialogTitle>
        <DialogContent>
          <Typography variant="body2">Se va a borrar <strong>{toDelete?.file_name}</strong>. No se puede deshacer, pero queda registrado en el historial del presupuesto.</Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setToDelete(null)}>Volver</Button>
          <Button color="error" variant="contained" onClick={handleDelete} disabled={processing}>Borrar</Button>
        </DialogActions>
      </AppDialog>
    </Box>
  );
}
