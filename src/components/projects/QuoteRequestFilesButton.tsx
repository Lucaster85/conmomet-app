'use client';
import React from 'react';
import { DescriptionOutlined as PliegoIcon } from '@mui/icons-material';
import FilesButton from '../common/FilesButton';
import type { ProjectQuoteRequestFile } from '../../utils/api';

// Pliego de la PC del proyecto (FLOWS.md §91): los archivos del Pedido de Cotización.
export default function QuoteRequestFilesButton({ files, variant = 'icon' }: { files?: ProjectQuoteRequestFile[] | null; variant?: 'icon' | 'button' }) {
  return <FilesButton files={files} variant={variant} icon={<PliegoIcon fontSize="small" />} label="Pliego" tooltip="Ver pliego de la PC" />;
}
