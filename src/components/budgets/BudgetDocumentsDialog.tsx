'use client';
import React from 'react';
import { Button, DialogActions, DialogContent, DialogTitle } from '@mui/material';
import AppDialog from '@/components/common/AppDialog';
import BudgetDocumentsPanel from './BudgetDocumentsPanel';
import { BudgetApprovalFile, BudgetAttachment } from '../../utils/api';

// "Documentos del presupuesto": el único lugar para ver y subir los archivos de un presupuesto, con las dos divisiones (enviado / firmado por el cliente). FLOWS.md §115.
interface Props {
  open: boolean;
  onClose: () => void;
  budget: { id: number; number: string; status: 'draft' | 'sent' | 'approved' | 'rejected' } | null;
  attachments?: BudgetAttachment[];
  approvalFiles?: BudgetApprovalFile[];
  canManageAttachments: boolean;
  canManageApproval: boolean;
  onAttachmentsChange: (budgetId: number, files: BudgetAttachment[]) => void;
  onApprovalFilesChange: (budgetId: number, files: BudgetApprovalFile[]) => void;
  onEditApprover?: () => void;
  onError: (message: string) => void;
}

export default function BudgetDocumentsDialog({
  open, onClose, budget, attachments, approvalFiles, canManageAttachments, canManageApproval, onAttachmentsChange, onApprovalFilesChange, onEditApprover, onError,
}: Props) {
  return (
    <AppDialog open={open && !!budget} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>Documentos del presupuesto {budget?.number}</DialogTitle>
      <DialogContent>
        {budget && (
          <BudgetDocumentsPanel
            budgetId={budget.id}
            status={budget.status}
            attachments={attachments}
            approvalFiles={approvalFiles}
            canManageAttachments={canManageAttachments}
            canManageApproval={canManageApproval}
            onAttachmentsChange={(files) => onAttachmentsChange(budget.id, files)}
            onApprovalFilesChange={(files) => onApprovalFilesChange(budget.id, files)}
            onEditApprover={onEditApprover}
            onError={onError}
          />
        )}
      </DialogContent>
      <DialogActions><Button onClick={onClose}>Cerrar</Button></DialogActions>
    </AppDialog>
  );
}
