'use client';
import React, { useEffect, useState, useCallback } from 'react';
import {
  Box,
  Typography,
  Button,
  Stack,
  Card,
  CardMedia,
  CardContent,
  CardActions,
  IconButton,
  Chip,
  Alert,
  Tooltip,
  DialogTitle,
  DialogContent,
  DialogContentText,
  DialogActions,
  Grid,
  Switch,
  FormControlLabel,
} from '@mui/material';
import AppDialog from '@/components/common/AppDialog';
import {
  AddOutlined as AddIcon,
  EditOutlined as EditIcon,
  DeleteOutlined as DeleteIcon,
  ImageOutlined as ImageIcon,
  SwapVertOutlined as SortIcon,
} from '@mui/icons-material';
import { MediaService, Media } from '@/utils/api';
import GearSpinner from '@/components/GearSpinner';
import ArticleForm from './ArticleForm';
import ArticleSortModal from './ArticleSortModal';
import { MEDIA_TAB_TEXTS, type SiteMediaType } from './mediaTabTexts';

// Pestañas «Artículos» (`slider`: las obras de «Nuestro trabajo») y «Portada» (`banner`: el carrusel del inicio)
// de Sitio web público. Artículos antes era la pantalla /dashboard/articles (FLOWS.md §86 la integró acá); Portada
// es el mismo componente con otros textos (§90 Etapa 4). El interruptor «Visible» oculta sin borrar.
export default function ArticlesTab({ mediaType = 'slider' }: { mediaType?: SiteMediaType }) {
  const texts = MEDIA_TAB_TEXTS[mediaType];
  const [articles, setArticles] = useState<Media[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [formOpen, setFormOpen] = useState(false);
  const [editItem, setEditItem] = useState<Media | null>(null);

  const [sortOpen, setSortOpen] = useState(false);

  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Media | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [togglingId, setTogglingId] = useState<number | null>(null);

  const fetchArticles = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await MediaService.getByType(mediaType);
      setArticles(data);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error al cargar las imágenes');
    } finally {
      setLoading(false);
    }
  }, [mediaType]);

  useEffect(() => {
    fetchArticles();
  }, [fetchArticles]);

  const handleOpenCreate = () => {
    setEditItem(null);
    setFormOpen(true);
  };

  const handleOpenEdit = (item: Media) => {
    setEditItem(item);
    setFormOpen(true);
  };

  const handleOpenDelete = (item: Media) => {
    setDeleteTarget(item);
    setDeleteDialogOpen(true);
  };

  const handleToggleActive = async (item: Media) => {
    setTogglingId(item.id);
    try {
      await MediaService.update(item.id, { is_active: !item.is_active });
      setArticles((prev) => prev.map((a) => (a.id === item.id ? { ...a, is_active: !item.is_active } : a)));
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error al cambiar la visibilidad');
    } finally {
      setTogglingId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await MediaService.delete(deleteTarget.id);
      setDeleteDialogOpen(false);
      setDeleteTarget(null);
      fetchArticles();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error al eliminar');
    } finally {
      setDeleting(false);
    }
  };

  const truncate = (text: string, max: number) =>
    text.length > max ? text.slice(0, max) + '...' : text;

  return (
    <Box>
      {/* Header */}
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        justifyContent="space-between"
        alignItems={{ xs: 'flex-start', sm: 'center' }}
        mb={3}
        gap={2}
      >
        <Box>
          <Typography variant="h6" fontWeight={600}>{texts.tabTitle}</Typography>
          <Typography variant="body2" color="text.secondary" mt={0.5}>
            {texts.intro}
          </Typography>
        </Box>
        <Stack direction="row" gap={1}>
          <Button
            variant="outlined"
            startIcon={<SortIcon />}
            onClick={() => setSortOpen(true)}
            disabled={articles.length < 2}
            sx={{ borderRadius: '10px', textTransform: 'none', fontWeight: 600 }}
          >
            Ordenar
          </Button>
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={handleOpenCreate}
            sx={{
              borderRadius: '10px',
              textTransform: 'none',
              fontWeight: 600,
              px: 3,
              boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)',
            }}
          >
            {texts.newLabel}
          </Button>
        </Stack>
      </Stack>

      {/* Error */}
      {error && (
        <Alert severity="error" sx={{ mb: 3, borderRadius: '10px' }} onClose={() => setError(null)}>
          {error}
        </Alert>
      )}

      {/* Loading */}
      {loading ? (
        <Box display="flex" justifyContent="center" alignItems="center" minHeight={300}>
          <GearSpinner />
        </Box>
      ) : articles.length === 0 ? (
        <Box
          sx={{
            textAlign: 'center',
            py: 10,
            bgcolor: 'white',
            borderRadius: '16px',
            boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.05)',
          }}
        >
          <ImageIcon sx={{ fontSize: 56, color: '#CBD5E1', mb: 2 }} />
          <Typography variant="h6" color="#64748B" fontWeight={600}>
            {texts.emptyTitle}
          </Typography>
          <Typography variant="body2" color="#94A3B8" mt={1} mb={3}>
            Agregá la primera con «{texts.newLabel}»
          </Typography>
          <Button
            variant="outlined"
            startIcon={<AddIcon />}
            onClick={handleOpenCreate}
            sx={{ borderRadius: '10px', textTransform: 'none' }}
          >
            {texts.newLabel}
          </Button>
        </Box>
      ) : (
        <Grid container spacing={3}>
          {articles.map((article) => (
            <Grid size={{ xs: 12, sm: 6, md: 4, lg: 3 }} key={article.id}>
              <Card
                sx={{
                  borderRadius: '16px',
                  boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.05), 0 2px 4px -2px rgb(0 0 0 / 0.05)',
                  transition: 'all 0.2s ease-in-out',
                  '&:hover': {
                    transform: 'translateY(-4px)',
                    boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)',
                  },
                  display: 'flex',
                  flexDirection: 'column',
                }}
              >
                <CardMedia
                  component="img"
                  image={article.view_url ?? article.url}
                  alt={article.title || texts.noun}
                  sx={{
                    height: 160,
                    objectFit: 'cover',
                    borderRadius: '16px 16px 0 0',
                    bgcolor: '#F1F5F9',
                    opacity: article.is_active ? 1 : 0.45,
                  }}
                />
                <CardContent sx={{ flex: 1, pb: 1 }}>
                  <Stack direction="row" alignItems="center" justifyContent="space-between" mb={0.5}>
                    {article.order !== null && article.order !== undefined && (
                      <Chip
                        label={`#${article.order}`}
                        size="small"
                        sx={{
                          fontSize: '0.7rem',
                          height: 20,
                          bgcolor: 'rgba(25,118,210,0.08)',
                          color: 'primary.main',
                          fontWeight: 600,
                        }}
                      />
                    )}
                    {!article.is_active && <Chip label="Oculta en la web" size="small" sx={{ fontSize: '0.7rem', height: 20 }} />}
                  </Stack>
                  <Typography
                    variant="subtitle2"
                    fontWeight={700}
                    color="#1E293B"
                    letterSpacing="-0.01em"
                    noWrap
                    title={article.title}
                  >
                    {article.title || <span style={{ color: '#94A3B8', fontStyle: 'italic' }}>Sin título</span>}
                  </Typography>
                  {article.description && (
                    <Typography variant="caption" color="#64748B" sx={{ mt: 0.5, display: 'block', lineHeight: 1.5 }}>
                      {truncate(article.description, 80)}
                    </Typography>
                  )}
                </CardContent>
                <CardActions sx={{ px: 2, pb: 2, pt: 0, justifyContent: 'flex-end', gap: 0.5 }}>
                  <FormControlLabel
                    sx={{ mr: 'auto', ml: 0 }}
                    control={
                      <Switch
                        size="small"
                        checked={article.is_active}
                        disabled={togglingId === article.id}
                        onChange={() => handleToggleActive(article)}
                      />
                    }
                    label={<Typography variant="caption">Visible</Typography>}
                  />
                  <Tooltip title="Editar">
                    <IconButton
                      size="small"
                      onClick={() => handleOpenEdit(article)}
                      sx={{
                        color: '#64748B',
                        borderRadius: '8px',
                        transition: 'all 0.2s ease-in-out',
                        '&:hover': { bgcolor: 'rgba(25,118,210,0.08)', color: 'primary.main' },
                      }}
                    >
                      <EditIcon fontSize="small" />
                    </IconButton>
                  </Tooltip>
                  <Tooltip title="Eliminar">
                    <IconButton
                      size="small"
                      onClick={() => handleOpenDelete(article)}
                      sx={{
                        color: '#64748B',
                        borderRadius: '8px',
                        transition: 'all 0.2s ease-in-out',
                        '&:hover': { bgcolor: 'rgba(239,68,68,0.08)', color: 'error.main' },
                      }}
                    >
                      <DeleteIcon fontSize="small" />
                    </IconButton>
                  </Tooltip>
                </CardActions>
              </Card>
            </Grid>
          ))}
        </Grid>
      )}

      {/* Form modal */}
      <ArticleForm
        open={formOpen}
        onClose={() => setFormOpen(false)}
        onSuccess={fetchArticles}
        editItem={editItem}
        mediaType={mediaType}
      />

      {/* Sort modal */}
      <ArticleSortModal
        open={sortOpen}
        onClose={() => setSortOpen(false)}
        items={articles}
        onSuccess={fetchArticles}
        title={texts.sortTitle}
      />

      {/* Delete confirmation */}
      <AppDialog
        open={deleteDialogOpen}
        onClose={() => setDeleteDialogOpen(false)}
        PaperProps={{ sx: { borderRadius: '16px', p: 1 } }}
      >
        <DialogTitle sx={{ fontWeight: 700, color: '#1E293B', letterSpacing: '-0.02em' }}>
          Confirmar eliminación
        </DialogTitle>
        <DialogContent>
          <DialogContentText color="#64748B">
            ¿Estás seguro de que querés eliminar{' '}
            <strong>{deleteTarget?.title || texts.noun}</strong>? Esta acción no se puede deshacer y eliminará la imagen del almacenamiento.
          </DialogContentText>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2, gap: 1 }}>
          <Button
            onClick={() => setDeleteDialogOpen(false)}
            disabled={deleting}
            sx={{ borderRadius: '10px', textTransform: 'none', color: '#64748B' }}
          >
            Cancelar
          </Button>
          <Button
            onClick={handleConfirmDelete}
            color="error"
            variant="contained"
            disabled={deleting}
            sx={{ borderRadius: '10px', textTransform: 'none', minWidth: 100 }}
          >
            {deleting ? <GearSpinner size={18} /> : 'Eliminar'}
          </Button>
        </DialogActions>
      </AppDialog>
    </Box>
  );
}
