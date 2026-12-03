'use client';
import React, { useState, useRef, useEffect } from 'react';
import {
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  TextField,
  Stack,
  Box,
  Typography,
  IconButton,
  Alert,
} from '@mui/material';
import AppDialog from '@/components/common/AppDialog';
import { CloseOutlined as CloseIcon, CloudUploadOutlined as CloudUploadIcon, ImageOutlined as ImageIcon } from '@mui/icons-material';
import { MediaService, Media, CreateMediaData, UpdateMediaData } from '@/utils/api';
import { MEDIA_TAB_TEXTS, type SiteMediaType } from './mediaTabTexts';
import GearSpinner from '@/components/GearSpinner';
import { shrinkImage } from '@/utils/imageResize';

interface ArticleFormProps {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
  editItem?: Media | null;
  /** `slider` = obras de «Nuestro trabajo» (Artículos); `banner` = carrusel de la portada. */
  mediaType: SiteMediaType;
}

export default function ArticleForm({ open, onClose, onSuccess, editItem, mediaType }: ArticleFormProps) {
  const texts = MEDIA_TAB_TEXTS[mediaType];
  // En la portada el título es el texto alternativo de la imagen: obligatorio, y no hay descripción larga.
  const isBanner = mediaType === 'banner';
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const isEditing = !!editItem;

  useEffect(() => {
    if (open) {
      if (editItem) {
        setTitle(editItem.title || '');
        setDescription(editItem.description || '');
        setPreview(editItem.view_url ?? editItem.url);
      } else {
        setTitle('');
        setDescription('');
        setPreview(null);
      }
      setFile(null);
      setError(null);
    }
  }, [open, editItem]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0];
    if (!selected) return;
    setFile(selected);
    setPreview(URL.createObjectURL(selected));
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const dropped = e.dataTransfer.files?.[0];
    if (!dropped) return;
    setFile(dropped);
    setPreview(URL.createObjectURL(dropped));
  };

  const handleSubmit = async () => {
    if (!isEditing && !file) {
      setError('Seleccioná una imagen para continuar.');
      return;
    }
    if (isBanner && !title.trim()) {
      setError('Escribí la descripción de la imagen: es lo que lee el lector de pantalla y lo que indexa Google.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      // Se achica antes de subir (1600 px): va al bucket público del sitio y se sirve tal cual
      const upload = file ? await shrinkImage(file) : null;
      if (isEditing && editItem) {
        const payload: UpdateMediaData = {
          title: title || undefined,
          description: isBanner ? undefined : description || undefined,
        };
        if (upload) payload.file = upload;
        await MediaService.update(editItem.id, payload);
      } else {
        const payload: CreateMediaData = {
          file: upload!,
          type: mediaType,
          title: title || undefined,
          description: isBanner ? undefined : description || undefined,
        };
        await MediaService.upload(payload);
      }
      onSuccess();
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error al guardar.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AppDialog
      open={open}
      onClose={onClose}
      fullWidth
      maxWidth="sm"
      PaperProps={{
        sx: {
          borderRadius: '16px',
          boxShadow: '0 20px 25px -5px rgb(0 0 0 / 0.1), 0 8px 10px -6px rgb(0 0 0 / 0.05)',
        },
      }}
    >
      <DialogTitle sx={{ pb: 1, pt: 3, px: 3 }}>
        <Stack direction="row" alignItems="center" justifyContent="space-between">
          <Typography variant="h6" fontWeight={700} letterSpacing="-0.02em" color="#1E293B">
            {isEditing ? texts.editTitle : texts.newLabel}
          </Typography>
          <IconButton onClick={onClose} size="small" sx={{ color: '#64748B' }}>
            <CloseIcon fontSize="small" />
          </IconButton>
        </Stack>
      </DialogTitle>

      <DialogContent sx={{ px: 3, py: 2 }}>
        <Stack spacing={3}>
          {error && <Alert severity="error" sx={{ borderRadius: '10px' }}>{error}</Alert>}
          {texts.formHelp && <Alert severity="info" sx={{ borderRadius: '10px' }}>{texts.formHelp}</Alert>}

          {/* Zona de carga de imagen */}
          <Box
            onClick={() => fileInputRef.current?.click()}
            onDrop={handleDrop}
            onDragOver={(e) => e.preventDefault()}
            sx={{
              border: '2px dashed',
              borderColor: file || preview ? 'primary.main' : '#E2E8F0',
              borderRadius: '12px',
              p: 2,
              textAlign: 'center',
              cursor: 'pointer',
              bgcolor: '#F8FAFC',
              transition: 'all 0.2s ease-in-out',
              '&:hover': { borderColor: 'primary.main', bgcolor: 'rgba(25,118,210,0.03)' },
              overflow: 'hidden',
              minHeight: 180,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {preview ? (
              <Box
                component="img"
                src={preview}
                alt="Preview"
                sx={{ maxHeight: 220, maxWidth: '100%', borderRadius: '8px', objectFit: 'cover' }}
              />
            ) : (
              <Stack alignItems="center" spacing={1}>
                <ImageIcon sx={{ fontSize: 40, color: '#94A3B8' }} />
                <Typography variant="body2" color="#64748B">
                  Arrastrá una imagen o hacé clic para seleccionar
                </Typography>
                <Typography variant="caption" color="#94A3B8">
                  JPG, PNG, WEBP
                </Typography>
              </Stack>
            )}
          </Box>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            hidden
            onChange={handleFileChange}
          />
          {preview && (
            <Button
              size="small"
              startIcon={<CloudUploadIcon />}
              onClick={() => fileInputRef.current?.click()}
              sx={{ alignSelf: 'flex-start', textTransform: 'none', borderRadius: '8px' }}
              variant="outlined"
            >
              Cambiar imagen
            </Button>
          )}

          <TextField
            label={isBanner ? 'Descripción de la imagen' : 'Título (opcional)'}
            required={isBanner}
            helperText={isBanner ? 'Qué se ve en la foto. La lee el lector de pantalla y la indexa Google; no se muestra en la web.' : undefined}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            fullWidth
            size="small"
            inputProps={{ maxLength: 100 }}
            sx={{ '& .MuiOutlinedInput-root': { borderRadius: '10px' } }}
          />

          {!isBanner && (
            <TextField
              label="Descripción (opcional)"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              fullWidth
              multiline
              rows={3}
              size="small"
              inputProps={{ maxLength: 255 }}
              helperText={`${description.length}/255`}
              sx={{ '& .MuiOutlinedInput-root': { borderRadius: '10px' } }}
            />
          )}

        </Stack>
      </DialogContent>

      <DialogActions sx={{ px: 3, pb: 3, pt: 1, gap: 1 }}>
        <Button
          onClick={onClose}
          disabled={loading}
          sx={{ borderRadius: '10px', textTransform: 'none', color: '#64748B' }}
        >
          Cancelar
        </Button>
        <Button
          onClick={handleSubmit}
          variant="contained"
          disabled={loading}
          sx={{ borderRadius: '10px', textTransform: 'none', minWidth: 120 }}
        >
          {loading ? <GearSpinner size={20} /> : isEditing ? 'Guardar cambios' : texts.createLabel}
        </Button>
      </DialogActions>
    </AppDialog>
  );
}
