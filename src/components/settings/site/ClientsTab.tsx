'use client';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Alert, Avatar, Box, Button, Card, Chip, DialogActions, DialogContent, DialogTitle, IconButton, Paper, Stack, Switch,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField, Tooltip, Typography,
} from '@mui/material';
import {
  CloudUploadOutlined as UploadIcon, DeleteOutlined as DeleteIcon, EditOutlined as EditIcon, SwapVertOutlined as SortIcon,
} from '@mui/icons-material';
import AppDialog from '@/components/common/AppDialog';
import GearSpinner from '@/components/GearSpinner';
import ListFilters, { FilterSwitch } from '@/components/common/ListFilters';
import { SiteContentService, type SiteWebClient } from '@/utils/api';
import SiteSortModal from './SiteSortModal';
import type { SiteTabProps } from './types';

// Logos: sin shrinkImage a propósito (convierte a JPEG y se perdería la transparencia del PNG). La API valida 2 MB.
const LOGO_ACCEPT = 'image/png,image/jpeg,image/webp';

function ClientAvatar({ client }: { client: SiteWebClient }) {
  return client.logo ? (
    <Box
      component="img"
      src={client.logo}
      alt=""
      sx={{ width: 56, height: 40, objectFit: 'contain', borderRadius: 1, bgcolor: 'grey.50', border: 1, borderColor: 'divider', flexShrink: 0 }}
    />
  ) : (
    <Avatar sx={{ width: 40, height: 40, bgcolor: 'primary.main', fontSize: 14, fontWeight: 700 }}>{client.initials}</Avatar>
  );
}

/**
 * Pestaña «Clientes» del Sitio web público (FLOWS.md §90 Etapa 6): el listado REAL del módulo Clientes, todos ocultos
 * hasta que se prenda el switch. Desde acá no se crean ni se borran clientes: se elige cuáles se ven, con qué nombre
 * y con qué logo. No usa los datos de la página (`data`): tiene su propio endpoint con filtros server-side.
 */
export default function ClientsTab({ onSuccess, onError }: SiteTabProps) {
  const [clients, setClients] = useState<SiteWebClient[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [onlyVisible, setOnlyVisible] = useState(false);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [naming, setNaming] = useState<SiteWebClient | null>(null);
  const [nameDraft, setNameDraft] = useState('');
  const [sorting, setSorting] = useState<SiteWebClient[] | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const logoTarget = useRef<SiteWebClient | null>(null);

  const load = useCallback(async () => {
    try {
      setClients(await SiteContentService.getClients({ search, onlyVisible }));
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Error al obtener los clientes');
    } finally {
      setLoading(false);
    }
  }, [search, onlyVisible, onError]);

  // Debounce solo en la búsqueda de texto, como el resto de los listados.
  useEffect(() => {
    const timer = setTimeout(load, search ? 300 : 0);
    return () => clearTimeout(timer);
  }, [load, search]);

  /** Aplica una acción sobre un cliente y reemplaza su fila con lo que devuelve la API. */
  const act = async (client: SiteWebClient, action: () => Promise<SiteWebClient>, done?: string) => {
    setBusyId(client.id);
    try {
      const updated = await action();
      setClients((prev) =>
        onlyVisible && !updated.is_visible ? prev.filter((c) => c.id !== updated.id) : prev.map((c) => (c.id === updated.id ? updated : c)),
      );
      if (done) onSuccess(done);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Error al guardar');
    } finally {
      setBusyId(null);
    }
  };

  const toggleVisible = (client: SiteWebClient) =>
    act(client, () => SiteContentService.updateClient(client.id, { is_visible: !client.is_visible }));

  const pickLogo = (client: SiteWebClient) => {
    logoTarget.current = client;
    fileInput.current?.click();
  };

  const onLogoPicked = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    const client = logoTarget.current;
    if (!file || !client) return;
    act(client, () => SiteContentService.uploadClientLogo(client.id, file), 'Logo guardado.');
  };

  const removeLogo = (client: SiteWebClient) =>
    act(client, () => SiteContentService.removeClientLogo(client.id), 'Se quitó el logo: en la web se ven las iniciales.');

  const saveName = async () => {
    const client = naming;
    if (!client) return;
    await act(client, () => SiteContentService.updateClient(client.id, { display_name: nameDraft }), 'Nombre para la web guardado.');
    setNaming(null);
  };

  const openSort = async () => {
    try {
      const visible = await SiteContentService.getClients({ onlyVisible: true });
      setSorting([...visible].sort((a, b) => (a.display_order ?? 0) - (b.display_order ?? 0)));
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Error al obtener los clientes');
    }
  };

  const webName = (c: SiteWebClient) => c.display_name || c.razonSocial;

  const visibleSwitch = (client: SiteWebClient) => (
    <Tooltip title={client.is_visible ? 'Ocultar del sitio' : 'Mostrar en el sitio'}>
      <Switch size="small" checked={client.is_visible} disabled={busyId === client.id} onChange={() => toggleVisible(client)} />
    </Tooltip>
  );

  const actions = (client: SiteWebClient) => (
    <>
      <Tooltip title="Nombre para la web">
        <IconButton size="small" color="primary" onClick={() => { setNaming(client); setNameDraft(client.display_name); }}>
          <EditIcon fontSize="small" />
        </IconButton>
      </Tooltip>
      <Tooltip title={client.logo ? 'Cambiar logo' : 'Subir logo'}>
        <span>
          <IconButton size="small" color="primary" disabled={busyId === client.id} onClick={() => pickLogo(client)}>
            <UploadIcon fontSize="small" />
          </IconButton>
        </span>
      </Tooltip>
      {client.logo && (
        <Tooltip title="Quitar logo">
          <span>
            <IconButton size="small" color="error" disabled={busyId === client.id} onClick={() => removeLogo(client)}>
              <DeleteIcon fontSize="small" />
            </IconButton>
          </span>
        </Tooltip>
      )}
    </>
  );

  const nameLines = (client: SiteWebClient) => (
    <>
      <Box display="flex" alignItems="center" gap={1} flexWrap="wrap">
        <Typography fontWeight={600} sx={{ wordBreak: 'break-word' }}>{client.razonSocial}</Typography>
        {!client.is_active && <Chip size="small" label="Inactivo" variant="outlined" />}
      </Box>
      <Typography variant="body2" color="text.secondary" sx={{ wordBreak: 'break-word' }}>
        En la web: {webName(client)}
      </Typography>
    </>
  );

  return (
    <Box mb={5}>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={1} flexWrap="wrap" gap={1}>
        <Typography variant="h6" fontWeight={600}>Clientes</Typography>
        <Button variant="outlined" size="small" startIcon={<SortIcon />} onClick={openSort}>Ordenar visibles</Button>
      </Box>
      <Typography variant="body2" color="text.secondary" mb={2}>
        El listado de Clientes del sistema. Todos arrancan ocultos: prendé «Visible» en los que quieras mostrar en la
        sección «Clientes» de la web. Sin ninguno visible, la sección no aparece.
      </Typography>
      <Alert severity="info" sx={{ mb: 2 }}>
        Logo: ideal PNG con fondo transparente y horizontal (también JPG o WebP), hasta 2 MB. Sin logo, la web muestra
        las iniciales en un círculo.
      </Alert>

      <ListFilters
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Buscar por razón social o nombre para la web"
        onClear={() => { setSearch(''); setOnlyVisible(false); }}
        hasActiveFilters={!!search || onlyVisible}
      >
        <FilterSwitch label="Solo visibles" checked={onlyVisible} onChange={setOnlyVisible} />
      </ListFilters>

      {loading ? (
        <Box display="flex" justifyContent="center" py={6}><GearSpinner /></Box>
      ) : (
        <>
          {/* Mobile Cards */}
          <Box sx={{ display: { xs: 'block', md: 'none' } }}>
            {clients.length === 0 ? (
              <Typography color="text.secondary" textAlign="center" py={4}>No hay clientes</Typography>
            ) : (
              <Stack spacing={2}>
                {clients.map((client) => (
                  <Card key={client.id} sx={{ p: 2, borderRadius: 2, borderLeft: client.is_visible ? '4px solid #10B981' : '4px solid #94A3B8' }}>
                    <Box display="flex" gap={1.5} alignItems="flex-start">
                      <ClientAvatar client={client} />
                      <Box minWidth={0} flex={1}>{nameLines(client)}</Box>
                    </Box>
                    <Box display="flex" justifyContent="space-between" alignItems="center" mt={1}>
                      <Box display="flex" alignItems="center">
                        {visibleSwitch(client)}
                        <Typography variant="body2" color="text.secondary">{client.is_visible ? 'Visible' : 'Oculto'}</Typography>
                      </Box>
                      <Box display="flex">{actions(client)}</Box>
                    </Box>
                  </Card>
                ))}
              </Stack>
            )}
          </Box>

          {/* Desktop Table */}
          <Box sx={{ display: { xs: 'none', md: 'block' } }}>
            <TableContainer component={Paper} elevation={2}>
              <Table>
                <TableHead>
                  <TableRow sx={{ bgcolor: 'grey.50' }}>
                    <TableCell width={80}><strong>Logo</strong></TableCell>
                    <TableCell><strong>Cliente</strong></TableCell>
                    <TableCell><strong>Visible</strong></TableCell>
                    <TableCell align="center"><strong>Acciones</strong></TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {clients.length === 0 ? (
                    <TableRow><TableCell colSpan={4} align="center"><Typography color="text.secondary" py={2}>No hay clientes</Typography></TableCell></TableRow>
                  ) : clients.map((client) => (
                    <TableRow key={client.id} hover>
                      <TableCell><ClientAvatar client={client} /></TableCell>
                      <TableCell>{nameLines(client)}</TableCell>
                      <TableCell>{visibleSwitch(client)}</TableCell>
                      <TableCell align="center">{actions(client)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </Box>
        </>
      )}

      <input ref={fileInput} type="file" accept={LOGO_ACCEPT} hidden onChange={onLogoPicked} />

      <AppDialog open={!!naming} onClose={() => setNaming(null)} fullWidth maxWidth="xs">
        <DialogTitle>Nombre para la web</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary" mb={2}>
            Cómo se llama a {naming?.razonSocial} en la web. Vacío = la razón social.
          </Typography>
          <TextField
            label="Nombre para la web"
            value={nameDraft}
            onChange={(e) => setNameDraft(e.target.value)}
            placeholder={naming?.razonSocial}
            fullWidth
            autoFocus
            inputProps={{ maxLength: 100 }}
          />
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setNaming(null)}>Cancelar</Button>
          <Button variant="contained" onClick={saveName} disabled={!!naming && busyId === naming.id}>Guardar</Button>
        </DialogActions>
      </AppDialog>

      <SiteSortModal
        open={!!sorting}
        title="Ordenar clientes visibles"
        entries={(sorting ?? []).map((c) => ({ id: c.id, label: webName(c) }))}
        onClose={() => setSorting(null)}
        onSave={async (orderedIds) => {
          await SiteContentService.reorderClients(orderedIds);
          onSuccess('Orden actualizado.');
          await load();
        }}
      />
    </Box>
  );
}
