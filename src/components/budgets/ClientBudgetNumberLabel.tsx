'use client';
import React from 'react';
import { Box, Link as MuiLink, Typography } from '@mui/material';
import { NO_CLIENT_BUDGET_NUMBER } from '../../utils/billing';

interface ClientBudgetNumberLabelProps {
  clientBudgetNumber?: string | null;
  // N° interno del presupuesto (el nuestro).
  number: string;
  // Si se pasa, el N° interno es un enlace.
  onClick?: () => void;
}

// El número que se destaca es el del CLIENTE (el que cita su OC); el nuestro queda chico y gris debajo, como en
// Facturación (FLOWS.md §79).
export default function ClientBudgetNumberLabel({ clientBudgetNumber, number, onClick }: ClientBudgetNumberLabelProps) {
  return (
    <Box>
      {clientBudgetNumber ? (
        <Typography variant="subtitle2" fontWeight={700}>{clientBudgetNumber}</Typography>
      ) : (
        <Typography variant="subtitle2" color="text.secondary" sx={{ fontStyle: 'italic' }}>{NO_CLIENT_BUDGET_NUMBER}</Typography>
      )}
      {onClick ? (
        <MuiLink component="button" variant="caption" color="text.secondary" onClick={onClick}>{number}</MuiLink>
      ) : (
        <Typography variant="caption" color="text.secondary" display="block">{number}</Typography>
      )}
    </Box>
  );
}
