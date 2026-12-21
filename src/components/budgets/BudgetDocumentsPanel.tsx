'use client';
import React from 'react';
import { Box, Button, Stack, Typography } from '@mui/material';
import BudgetAttachmentsSection from './BudgetAttachmentsSection';
import ApprovalFilesSection from './ApprovalFilesSection';
import { BudgetApprovalFile, BudgetAttachment } from '../../utils/api';

// Todos los documentos de un presupuesto en un solo lugar, divididos por quién lo envió (FLOWS.md §115):
//  - "Enviado al cliente": el presupuesto que se arma por fuera (Word, Excel, PDF) y se le manda. Trae precios: solo con permiso de precios (§97).
//  - "Firmado por el cliente": lo que el cliente devuelve firmado al aprobar (§114).
interface Props {
  budgetId: number;
  status: 'draft' | 'sent' | 'approved' | 'rejected';
  // undefined = el usuario no tiene permiso de precios: la sección "Enviado al cliente" no se muestra.
  attachments?: BudgetAttachment[];
  approvalFiles?: BudgetApprovalFile[];
  // Subir y borrar archivos enviados: budgets_update + budget_prices_read. Documentos firmados: budgets_update.
  canManageAttachments: boolean;
  canManageApproval: boolean;
  onAttachmentsChange: (files: BudgetAttachment[]) => void;
  onApprovalFilesChange: (files: BudgetApprovalFile[]) => void;
  // Cambiar quién aprobó del lado del cliente (abre el diálogo de aprobación). Solo con el presupuesto aprobado.
  onEditApprover?: () => void;
  onError: (message: string) => void;
}

export default function BudgetDocumentsPanel({
  budgetId, status, attachments, approvalFiles, canManageAttachments, canManageApproval, onAttachmentsChange, onApprovalFilesChange, onEditApprover, onError,
}: Props) {
  return (
    <Stack spacing={3}>
      {attachments !== undefined && (
        <Box>
          <Typography variant="subtitle1" fontWeight={700}>Enviado al cliente</Typography>
          <Typography variant="caption" color="text.secondary" display="block" sx={{ mb: 1 }}>
            El presupuesto armado por fuera (Word, Excel, PDF) que se le manda al cliente. Trae precios. Se puede subir en cualquier estado y borrar solo en Borrador.
          </Typography>
          <BudgetAttachmentsSection
            key={`attachments-${budgetId}`}
            budgetId={budgetId}
            isDraft={status === 'draft'}
            attachments={attachments}
            canManage={canManageAttachments}
            hideTitle
            onChange={onAttachmentsChange}
            onError={onError}
          />
        </Box>
      )}

      <Box>
        <Box display="flex" justifyContent="space-between" alignItems="flex-start" gap={1} flexWrap="wrap">
          <Typography variant="subtitle1" fontWeight={700}>Firmado por el cliente</Typography>
          {status === 'approved' && canManageApproval && onEditApprover && (
            <Button size="small" onClick={onEditApprover}>Cambiar quién aprobó</Button>
          )}
        </Box>
        <Typography variant="caption" color="text.secondary" display="block" sx={{ mb: 1 }}>
          Lo que el cliente devuelve firmado al aprobar. Se suma con el presupuesto aprobado, y se puede borrar uno cargado por error.
        </Typography>
        <ApprovalFilesSection
          key={`approval-${budgetId}`}
          budgetId={budgetId}
          approved={status === 'approved'}
          files={approvalFiles || []}
          canManage={canManageApproval}
          onChange={onApprovalFilesChange}
          onError={onError}
        />
      </Box>
    </Stack>
  );
}
