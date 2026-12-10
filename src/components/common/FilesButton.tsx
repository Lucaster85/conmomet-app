'use client';
import React, { useState } from 'react';
import {
  Badge, Button, IconButton, ListItemIcon, ListItemText, Menu, MenuItem, Tooltip,
} from '@mui/material';
import {
  ImageOutlined as ImageIcon,
  InsertDriveFileOutlined as FileIcon,
  PictureAsPdfOutlined as PdfIcon,
  TableChartOutlined as OfficeIcon,
} from '@mui/icons-material';
import { useFileViewer } from './FileViewer';
import { getFileKind, FileKind } from '../../utils/fileKind';

// Botón que abre los archivos de un registro con el visor de la app (la descarga es un botón del propio
// visor). Con un archivo el click lo abre directo; con varios despliega un menú. Sin archivos no se muestra.
//   variant="icon"   → ícono chico, para un listado.
//   variant="button" → botón con texto, para un encabezado.

export const FILE_KIND_ICON: Record<FileKind, React.ReactNode> = {
  pdf: <PdfIcon fontSize="small" color="error" />,
  image: <ImageIcon fontSize="small" color="info" />,
  office: <OfficeIcon fontSize="small" color="success" />,
  other: <FileIcon fontSize="small" />,
};

export interface ViewableFile {
  id: number;
  file_url: string;
  file_name?: string | null;
}

interface Props {
  files?: ViewableFile[] | null;
  variant?: 'icon' | 'button';
  icon: React.ReactNode;
  // Texto del botón ("Pliego") y del tooltip del ícono ("Ver pliego de la PC").
  label: string;
  tooltip: string;
  // Con un solo archivo, la cantidad también se muestra sobre el ícono.
  countSingle?: boolean;
}

export default function FilesButton({ files, variant = 'icon', icon, label, tooltip, countSingle = false }: Props) {
  const { openFile } = useFileViewer();
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);

  if (!files || files.length === 0) return null;

  const count = files.length;
  const title = count === 1 ? tooltip : `${tooltip} (${count} archivos)`;

  const handleClick = (e: React.MouseEvent<HTMLElement>) => {
    // La fila o la card que lo contiene podría ser clickeable: el click es solo del botón.
    e.stopPropagation();
    if (count === 1) openFile(files[0].file_url, files[0].file_name || undefined);
    else setAnchor(e.currentTarget);
  };

  const handlePick = (f: ViewableFile) => {
    setAnchor(null);
    openFile(f.file_url, f.file_name || undefined);
  };

  return (
    <>
      {variant === 'button' ? (
        <Button variant="outlined" size="small" startIcon={icon} onClick={handleClick}>
          {count === 1 ? label : `${label} (${count})`}
        </Button>
      ) : (
        <Tooltip title={title}>
          <IconButton size="small" color="primary" onClick={handleClick} aria-label={title}>
            <Badge badgeContent={count > 1 || countSingle ? count : 0} color="primary" sx={{ '& .MuiBadge-badge': { fontSize: 10, height: 16, minWidth: 16 } }}>
              {icon}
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
            <ListItemIcon>{FILE_KIND_ICON[getFileKind(f.file_url, f.file_name || undefined)]}</ListItemIcon>
            <ListItemText primary={f.file_name || `Archivo ${i + 1}`} slotProps={{ primary: { noWrap: true, sx: { maxWidth: 320 } } }} />
          </MenuItem>
        ))}
      </Menu>
    </>
  );
}
