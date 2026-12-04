'use client';
import React, { useState } from 'react';
import {
  Badge, Button, IconButton, ListItemIcon, ListItemText, Menu, MenuItem, Tooltip,
} from '@mui/material';
import {
  DescriptionOutlined as PliegoIcon,
  ImageOutlined as ImageIcon,
  InsertDriveFileOutlined as FileIcon,
  PictureAsPdfOutlined as PdfIcon,
  TableChartOutlined as OfficeIcon,
} from '@mui/icons-material';
import { useFileViewer } from '../common/FileViewer';
import { getFileKind, FileKind } from '../../utils/fileKind';
import type { ProjectQuoteRequestFile } from '../../utils/api';

// Pliego de la PC del proyecto (FLOWS.md §91): abre los archivos del Pedido de Cotización con el visor
// de la app, nunca los descarga (la descarga es un botón del propio visor). Con un archivo el click lo
// abre directo; con varios despliega un menú para elegir cuál. Sin archivos no se muestra.
//   variant="icon"   → ícono chico, para el listado (al lado del N° de cotización del cliente).
//   variant="button" → botón "Pliego", para el encabezado del detalle.

const KIND_ICON: Record<FileKind, React.ReactNode> = {
  pdf: <PdfIcon fontSize="small" color="error" />,
  image: <ImageIcon fontSize="small" color="info" />,
  office: <OfficeIcon fontSize="small" color="success" />,
  other: <FileIcon fontSize="small" />,
};

const fileLabel = (f: ProjectQuoteRequestFile, index: number) => f.file_name || `Archivo ${index + 1}`;

interface Props {
  files?: ProjectQuoteRequestFile[] | null;
  variant?: 'icon' | 'button';
}

export default function QuoteRequestFilesButton({ files, variant = 'icon' }: Props) {
  const { openFile } = useFileViewer();
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);

  if (!files || files.length === 0) return null;

  const count = files.length;
  const tooltip = count === 1 ? 'Ver pliego de la PC' : `Ver pliego de la PC (${count} archivos)`;

  const handleClick = (e: React.MouseEvent<HTMLElement>) => {
    // La fila o la card que lo contiene podría ser clickeable: el click es solo del botón.
    e.stopPropagation();
    if (count === 1) openFile(files[0].file_url, files[0].file_name);
    else setAnchor(e.currentTarget);
  };

  const handlePick = (f: ProjectQuoteRequestFile) => {
    setAnchor(null);
    openFile(f.file_url, f.file_name);
  };

  return (
    <>
      {variant === 'button' ? (
        <Button variant="outlined" size="small" startIcon={<PliegoIcon />} onClick={handleClick}>
          {count === 1 ? 'Pliego' : `Pliego (${count})`}
        </Button>
      ) : (
        <Tooltip title={tooltip}>
          <IconButton size="small" color="primary" onClick={handleClick} aria-label={tooltip}>
            <Badge badgeContent={count > 1 ? count : 0} color="primary" sx={{ '& .MuiBadge-badge': { fontSize: 10, height: 16, minWidth: 16 } }}>
              <PliegoIcon fontSize="small" />
            </Badge>
          </IconButton>
        </Tooltip>
      )}
      <Menu
        anchorEl={anchor}
        open={!!anchor}
        onClose={() => setAnchor(null)}
        onClick={(e) => e.stopPropagation()}
      >
        {files.map((f, i) => (
          <MenuItem key={f.id} onClick={() => handlePick(f)}>
            <ListItemIcon>{KIND_ICON[getFileKind(f.file_url, f.file_name || undefined)]}</ListItemIcon>
            <ListItemText primary={fileLabel(f, i)} slotProps={{ primary: { noWrap: true, sx: { maxWidth: 320 } } }} />
          </MenuItem>
        ))}
      </Menu>
    </>
  );
}
