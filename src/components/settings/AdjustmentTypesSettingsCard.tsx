'use client';
import React, { useState } from 'react';
import {
  Box, Button, Card, CardContent, Chip, DialogActions, DialogContent, DialogTitle, IconButton, Stack, Switch, TextField, Tooltip, Typography,
} from '@mui/material';
import { EditOutlined as EditIcon } from '@mui/icons-material';
import AppDialog from '@/components/common/AppDialog';
import GearSpinner from '@/components/GearSpinner';
import { AdjustmentTypeRecord, AdjustmentTypeService } from '@/utils/api';
import { reloadAdjustmentTypes, useAdjustmentTypes } from '@/utils/useAdjustmentTypes';

interface Props {
  onSuccess: (message: string) => void;
  onError: (message: string) => void;
}

const NAME_MAX = 80;

// Tipos de actualización de precios (FLOWS.md §109): IPC INDEC, UOCRA, Otro y los que se agreguen ("Dólar", otro índice…). Los comparten las OC del
// cliente y los ajustes de factura. Un tipo nunca se borra: se desactiva (deja de ofrecerse, pero lo que ya lo usa lo sigue mostrando).
export default function AdjustmentTypesSettingsCard({ onSuccess, onError }: Props) {
  const { types, loading } = useAdjustmentTypes();
  // null = diálogo cerrado; 'new' = alta; un tipo = edición.
  const [editing, setEditing] = useState<AdjustmentTypeRecord | 'new' | null>(null);
  const [name, setName] = useState('');
  const [sortOrder, setSortOrder] = useState('');
  const [saving, setSaving] = useState(false);
  const [togglingId, setTogglingId] = useState<number | null>(null);

  const openNew = () => { setName(''); setSortOrder(''); setEditing('new'); };
  const openEdit = (type: AdjustmentTypeRecord) => { setName(type.name); setSortOrder(String(type.sort_order)); setEditing(type); };

  const orderInvalid = sortOrder.trim() !== '' && !/^\d{1,4}$/.test(sortOrder.trim());
  const canSave = name.trim().length > 0 && name.trim().length <= NAME_MAX && !orderInvalid;

  const handleSave = async () => {
    if (!editing || !canSave) return;
    try {
      setSaving(true);
      const order = sortOrder.trim() === '' ? undefined : Number(sortOrder);
      if (editing === 'new') {
        await AdjustmentTypeService.create({ name: name.trim(), sort_order: order });
        onSuccess(`Se agregó el tipo de actualización "${name.trim()}".`);
      } else {
        await AdjustmentTypeService.update(editing.id, { name: name.trim(), sort_order: order });
        onSuccess('Tipo de actualización actualizado.');
      }
      setEditing(null);
      await reloadAdjustmentTypes();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Error al guardar el tipo de actualización');
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (type: AdjustmentTypeRecord) => {
    try {
      setTogglingId(type.id);
      await AdjustmentTypeService.update(type.id, { active: !type.active });
      onSuccess(type.active ? `"${type.name}" se desactivó: ya no se ofrece en altas nuevas.` : `"${type.name}" volvió a estar activo.`);
      await reloadAdjustmentTypes();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Error al cambiar el estado del tipo de actualización');
    } finally {
      setTogglingId(null);
    }
  };

  return (
    <Card sx={{ maxWidth: 560, borderRadius: 3, mt: 3 }}>
      <CardContent sx={{ p: 3 }}>
        <Typography variant="h6" fontWeight={600} mb={0.5}>Tipos de actualización</Typography>
        <Typography variant="body2" color="text.secondary" mb={2}>
          Las formas de actualizar precios que se pueden elegir en la OC del cliente y en los ajustes de factura (IPC, UOCRA…). Para sumar una nueva
          (por ejemplo &ldquo;Dólar&rdquo;) usá <strong>Agregar</strong>. Un tipo no se borra: si lo desactivás deja de ofrecerse en altas nuevas, pero
          lo que ya lo usa lo sigue mostrando.
        </Typography>

        {loading ? (
          <Box display="flex" justifyContent="center" py={3}><GearSpinner size={28} /></Box>
        ) : (
          <Stack spacing={1} mb={2}>
            {types.map((type) => (
              <Box
                key={type.id}
                display="flex" alignItems="center" gap={1} px={1.5} py={0.5}
                sx={{ border: 1, borderColor: 'divider', borderRadius: 2, opacity: type.active ? 1 : 0.6 }}
              >
                <Box flex={1} minWidth={0} display="flex" alignItems="center" gap={1} flexWrap="wrap">
                  <Typography variant="body2" fontWeight={600}>{type.name}</Typography>
                  {type.is_system && <Chip size="small" label="Del sistema" />}
                  {!type.active && <Chip size="small" color="warning" label="Desactivado" />}
                </Box>
                <Typography variant="caption" color="text.secondary">Orden {type.sort_order}</Typography>
                <Tooltip title="Editar nombre y orden">
                  <IconButton size="small" onClick={() => openEdit(type)} aria-label={`Editar ${type.name}`}><EditIcon fontSize="small" /></IconButton>
                </Tooltip>
                <Tooltip title={type.is_system ? 'Los tipos del sistema no se pueden desactivar' : type.active ? 'Desactivar' : 'Activar'}>
                  <span>
                    <Switch
                      size="small" checked={type.active} disabled={type.is_system || togglingId === type.id} onChange={() => handleToggle(type)}
                      inputProps={{ 'aria-label': `${type.active ? 'Desactivar' : 'Activar'} ${type.name}` }}
                    />
                  </span>
                </Tooltip>
              </Box>
            ))}
          </Stack>
        )}

        <Button variant="outlined" onClick={openNew}>Agregar</Button>
      </CardContent>

      <AppDialog open={editing !== null} onClose={() => setEditing(null)} maxWidth="xs" fullWidth>
        <DialogTitle>{editing === 'new' ? 'Nuevo tipo de actualización' : 'Editar tipo de actualización'}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} mt={1}>
            <TextField
              label="Nombre" value={name} onChange={(e) => setName(e.target.value)} autoFocus fullWidth required
              inputProps={{ maxLength: NAME_MAX }} helperText={editing === 'new' ? 'Por ejemplo: Dólar BNA. Después no se puede cambiar la clave interna, pero sí el nombre.' : undefined}
            />
            <TextField
              label="Orden (opcional)" value={sortOrder} onChange={(e) => setSortOrder(e.target.value.replace(/[^\d]/g, ''))}
              inputProps={{ inputMode: 'numeric', maxLength: 4 }} helperText="Los números más chicos se ofrecen primero. Vacío = al final."
              error={orderInvalid}
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEditing(null)} disabled={saving}>Cancelar</Button>
          <Button variant="contained" onClick={handleSave} disabled={saving || !canSave}>
            {saving ? <GearSpinner size={20} /> : 'Guardar'}
          </Button>
        </DialogActions>
      </AppDialog>
    </Card>
  );
}
