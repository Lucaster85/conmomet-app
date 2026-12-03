'use client';
import React, { useRef, useState } from 'react';
import { Box, Button, DialogActions, DialogContent, DialogTitle, FormControlLabel, Stack, Switch, TextField, Typography } from '@mui/material';
import { CloudUploadOutlined as UploadIcon, DeleteOutlined as DeleteIcon } from '@mui/icons-material';
import AppDialog from '@/components/common/AppDialog';
import IconSelect from '../IconSelect';
import { SiteContentService, type SiteDefaults, type SiteServiceRow } from '@/utils/api';
import { shrinkImage } from '@/utils/imageResize';
import SiteListSection, { type DefaultEntry } from './SiteListSection';
import { useSiteResource } from './useSiteResource';
import type { SiteTabProps } from './types';

interface Draft {
  title: string;
  text: string;
  bulletsText: string;
  icon: string;
  is_active: boolean;
}
const emptyDraft = (): Draft => ({ title: '', text: '', bulletsText: '', icon: 'wrench', is_active: true });

interface ServiceDefault { icon: string; title: string; text: string; bullets: string[] }
const defaultServices = (defaults: SiteDefaults): ServiceDefault[] => {
  const block = defaults.blocks.find((b) => b.type === 'services');
  return Array.isArray(block?.content.items) ? (block.content.items as ServiceDefault[]) : [];
};

export default function ServicesTab({ data, defaults, reload, onSuccess, onError }: SiteTabProps) {
  const [editing, setEditing] = useState<SiteServiceRow | null>(null);
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<Draft>(emptyDraft());
  const [saving, setSaving] = useState(false);
  const [imageBusy, setImageBusy] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const actions = useSiteResource<SiteServiceRow>({ resource: 'services', reload, onSuccess, onError });

  const originals = defaultServices(defaults);
  const defaultEntries: DefaultEntry[] = originals.map((s) => ({ key: s.title, icon: s.icon, primary: s.title, secondary: s.text || s.bullets.join(' · ') }));

  const openCreate = () => { setEditing(null); setDraft(emptyDraft()); setOpen(true); };
  const openEdit = (item: SiteServiceRow) => {
    setEditing(item);
    setDraft({ title: item.title, text: item.text, bulletsText: item.bullets.join('\n'), icon: item.icon, is_active: item.is_active });
    setOpen(true);
  };

  const handleSave = async () => {
    if (!draft.title.trim()) return onError('El título es obligatorio.');
    setSaving(true);
    try {
      const body = { title: draft.title, text: draft.text, bullets: draft.bulletsText.split('\n'), icon: draft.icon, is_active: draft.is_active };
      if (editing) {
        await SiteContentService.update('services', editing.id, body);
        onSuccess('Servicio actualizado.');
        setOpen(false);
      } else {
        // Un servicio nuevo queda abierto en modo edición: recién ahora tiene id para cargarle la imagen de fondo.
        setEditing(await SiteContentService.create<SiteServiceRow>('services', body));
        onSuccess('Servicio creado. Si querés, ya podés cargarle una imagen de fondo.');
      }
      await reload();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Error al guardar');
    } finally {
      setSaving(false);
    }
  };

  // La imagen actúa en el momento, independiente del botón Guardar del diálogo.
  const handleImage = async (action: () => Promise<SiteServiceRow>, done: string) => {
    setImageBusy(true);
    try {
      const updated = await action();
      setEditing(updated);
      onSuccess(done);
      await reload();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Error con la imagen');
    } finally {
      setImageBusy(false);
    }
  };

  const onPickImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !editing) return;
    const id = editing.id;
    // Se achica a 1600 px: va al bucket público del sitio y se sirve tal cual
    handleImage(async () => SiteContentService.uploadServiceImage(id, await shrinkImage(file)), 'Imagen de fondo guardada.');
  };

  return (
    <>
      <SiteListSection<SiteServiceRow>
        title="Servicios"
        description="Las tarjetas de la sección «Servicios» del sitio. Cada una lleva un título, un ícono, un texto o una lista de puntos y, si querés, una imagen de fondo."
        newLabel="Nuevo servicio"
        emptyText="No hay servicios cargados"
        items={data.services}
        touched={data.touched.services}
        defaults={defaultEntries}
        icon={(s) => s.icon}
        thumbnail={(s) => s.image}
        primary={(s) => s.title}
        secondary={(s) => s.text || s.bullets.join(' · ') || undefined}
        onCreate={openCreate}
        onEdit={openEdit}
        onToggleActive={actions.toggle}
        onDelete={actions.remove}
        onReorder={actions.reorder}
        onImportDefaults={() => actions.importAll(originals.map((s) => ({ title: s.title, text: s.text, bullets: s.bullets, icon: s.icon })))}
      />

      <AppDialog open={open} onClose={() => !saving && setOpen(false)} fullWidth maxWidth="sm">
        <DialogTitle>{editing ? 'Editar servicio' : 'Nuevo servicio'}</DialogTitle>
        <DialogContent>
          <Stack spacing={2.5} sx={{ pt: 1 }}>
            <TextField label="Título" value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} required fullWidth inputProps={{ maxLength: 150 }} />
            <TextField label="Texto" value={draft.text} onChange={(e) => setDraft({ ...draft, text: e.target.value })} multiline minRows={2} fullWidth inputProps={{ maxLength: 1000 }} helperText="Opcional. Se muestra debajo del título." />
            <TextField label="Puntos" value={draft.bulletsText} onChange={(e) => setDraft({ ...draft, bulletsText: e.target.value })} multiline minRows={3} fullWidth helperText="Opcional. Uno por línea; se muestran como lista." />
            <IconSelect value={draft.icon} onChange={(icon) => setDraft({ ...draft, icon })} />
            <FormControlLabel control={<Switch checked={draft.is_active} onChange={(e) => setDraft({ ...draft, is_active: e.target.checked })} />} label="Visible en el sitio" />

            <Box>
              <Typography variant="subtitle2" fontWeight={600} mb={0.5}>Imagen de fondo</Typography>
              {!editing ? (
                <Typography variant="body2" color="text.secondary">Guardá el servicio para poder cargarle una imagen.</Typography>
              ) : (
                <Stack spacing={1.5}>
                  <Typography variant="body2" color="text.secondary">
                    Opcional. En la web se ve aclarada y en gris a propósito, para que el texto se lea. Conviene una foto
                    horizontal y sin texto propio (JPG, PNG o WebP). Se guarda en el momento, sin tocar «Guardar».
                  </Typography>
                  {editing.image && (
                    // Vista previa con el mismo tratamiento que en la web
                    <Box sx={{ position: 'relative', height: 120, borderRadius: 2, overflow: 'hidden', border: 1, borderColor: 'divider' }}>
                      <Box component="img" src={editing.image} alt="" sx={{ width: '100%', height: '100%', objectFit: 'cover', filter: 'grayscale(1)' }} />
                      <Box sx={{ position: 'absolute', inset: 0, bgcolor: 'rgba(255,255,255,0.85)', display: 'flex', alignItems: 'center', px: 2 }}>
                        <Typography fontWeight={700} color="#0b2545">{draft.title || editing.title}</Typography>
                      </Box>
                    </Box>
                  )}
                  <Box display="flex" gap={1} flexWrap="wrap">
                    <Button size="small" variant="outlined" startIcon={<UploadIcon />} disabled={imageBusy} onClick={() => fileInput.current?.click()}>
                      {imageBusy ? 'Guardando…' : editing.image ? 'Cambiar' : 'Subir'}
                    </Button>
                    {editing.image && (
                      <Button
                        size="small"
                        color="error"
                        startIcon={<DeleteIcon />}
                        disabled={imageBusy}
                        onClick={() => handleImage(() => SiteContentService.removeServiceImage(editing.id), 'Se quitó la imagen de fondo.')}
                      >
                        Quitar
                      </Button>
                    )}
                  </Box>
                  <input ref={fileInput} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={onPickImage} />
                </Stack>
              )}
            </Box>
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setOpen(false)} disabled={saving}>Cancelar</Button>
          <Button variant="contained" onClick={handleSave} disabled={saving}>{saving ? 'Guardando…' : 'Guardar'}</Button>
        </DialogActions>
      </AppDialog>
    </>
  );
}

