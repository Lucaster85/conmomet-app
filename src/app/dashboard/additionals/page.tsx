'use client';
import React, { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  Box, Typography, Button, Paper, Card, Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  DialogTitle, DialogContent, DialogActions, TextField, Stack, Chip, Grid, IconButton, Tooltip, Autocomplete, Divider, Tabs, Tab,
} from '@mui/material';
import AppDialog from '@/components/common/AppDialog';
import ListFilters, { FilterSelect, FilterSwitch } from '@/components/common/ListFilters';
import {
  AddOutlined as AddIcon, RefreshOutlined as RefreshIcon, PostAddOutlined as TitleIcon,
  VisibilityOutlined as ViewIcon, OutlinedFlag as FinishIcon, AssignmentIndOutlined as AssignIcon,
} from '@mui/icons-material';
import FeedbackModal from '../../../components/FeedbackModal';
import GearSpinner from '../../../components/GearSpinner';
import ProjectCodeLabel from '../../../components/projects/ProjectCodeLabel';
import NotifyFinishDialog from '../../../components/additionals/NotifyFinishDialog';
import AssignAdditionalDialog, { ASSIGNMENT_COMMENT_MAX } from '../../../components/additionals/AssignAdditionalDialog';
import {
  Additional, AdditionalService, AdditionalStage, AdditionalParentOption, AdditionalClientOption, AdditionalPlantOption, BudgetCurrency, ProjectService,
  LookupAdditionalAssignee, LookupService,
} from '../../../utils/api';
import { useAuth } from '../../../utils/auth';
import { ADDITIONAL_TABS, BUDGET_STATUS_CHIP, PROJECT_STATUS_LABELS, toAdditionalStage, todayLocal } from '../../../utils/additionalStatus';
import { assigneesLabel, canAssign, canNotifyFinish, isFinishNotified } from '../../../utils/additionalFinish';
import { useListReturn } from '../../../utils/listReturn';

// Lo que se recuerda al ir a un detalle y volver (FLOWS.md §103).
interface AdditionalsListFilters { tab: AdditionalStage; search: string; clientId: string; parent: '' | 'true' | 'false'; assignedToMe: boolean }
interface AdditionalsListData { items: Additional[]; counts: Record<AdditionalStage, number> | null }

interface CreateForm {
  name: string;
  client_id: string;
  plant_id: string;
  parent_id: string;
  description: string;
  start_date: string;
  currency: BudgetCurrency;
  // Asignación opcional al crear (FLOWS.md §88).
  assignee_ids: number[];
  assignment_comment: string;
}

const emptyForm = (): CreateForm => ({
  name: '', client_id: '', plant_id: '', parent_id: '', description: '', start_date: todayLocal(), currency: 'ARS',
  assignee_ids: [], assignment_comment: '',
});

function AdditionalsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user } = useAuth();
  const permissions: string[] = Array.isArray((user as unknown as Record<string, unknown>)?.permissions)
    ? ((user as unknown as Record<string, unknown>).permissions as string[])
    : [];
  const hasWrite = permissions.includes('admin_granted') || permissions.includes('additionals_write');
  const hasUpdate = permissions.includes('admin_granted') || permissions.includes('additionals_update');

  // La pestaña vive en la URL (?tab=), así se puede linkear (FLOWS.md §96).
  const tab = toAdditionalStage(searchParams.get('tab'));
  const tabConfig = ADDITIONAL_TABS.find((t) => t.key === tab)!;
  const changeTab = (value: AdditionalStage) => router.replace(`/dashboard/additionals?tab=${value}`, { scroll: false });

  // Al volver de un detalle el listado arranca con los filtros, las filas y el scroll de cuando se salió (solo si es la misma pestaña) y se actualiza en segundo plano (FLOWS.md §103).
  const { saved, leave } = useListReturn<AdditionalsListFilters, AdditionalsListData>('additionals', (s) => s.filters.tab === tab);

  // Se guarda de qué pestaña son las filas: las columnas cambian y no se muestran las de otra.
  const [result, setResult] = useState<{ tab: AdditionalStage; items: Additional[] }>({ tab, items: saved ? saved.data.items : [] });
  const [counts, setCounts] = useState<Record<AdditionalStage, number> | null>(saved ? saved.data.counts : null);
  const items = result.tab === tab ? result.items : [];
  // Descarta respuestas viejas al cambiar rápido de pestaña o de filtro.
  const requestRef = useRef(0);
  const [clients, setClients] = useState<AdditionalClientOption[]>([]);
  const [plants, setPlants] = useState<AdditionalPlantOption[]>([]);
  const [loading, setLoading] = useState(!saved);
  const [error, setError] = useState('');

  // Filtros — consultan al servidor (ver FLOWS.md §52).
  const [search, setSearch] = useState(saved ? saved.filters.search : '');
  const [filterClientId, setFilterClientId] = useState(saved ? saved.filters.clientId : '');
  const [filterParent, setFilterParent] = useState<'' | 'true' | 'false'>(saved ? saved.filters.parent : '');
  const [assignedToMe, setAssignedToMe] = useState(saved ? saved.filters.assignedToMe : false);
  const hasActiveFilters = !!(search || filterClientId || filterParent || assignedToMe);
  const clearFilters = () => {
    setSearch(''); setFilterClientId(''); setFilterParent(''); setAssignedToMe(false);
  };

  // Sale del listado hacia un detalle recordando dónde se estaba para poder volver al mismo lugar.
  const leaveTo = (path: string) => {
    leave({ filters: { tab, search, clientId: filterClientId, parent: filterParent, assignedToMe }, data: { items: result.items, counts } });
    router.push(path);
  };

  // Alta
  const [openDialog, setOpenDialog] = useState(false);
  const [form, setForm] = useState<CreateForm>(emptyForm());
  const [parentOptions, setParentOptions] = useState<AdditionalParentOption[]>([]);
  const [processing, setProcessing] = useState(false);
  const autoOpened = useRef(false);
  // Posibles responsables para el alta: se cargan al abrir el diálogo, solo con additionals_update.
  const [assigneeOptions, setAssigneeOptions] = useState<LookupAdditionalAssignee[]>([]);

  // Notificar finalización (FLOWS.md §50)
  const [finishTarget, setFinishTarget] = useState<Additional | null>(null);
  // Asignar / reasignar (FLOWS.md §88)
  const [assignTarget, setAssignTarget] = useState<Additional | null>(null);
  const [success, setSuccess] = useState('');

  const loadItems = useCallback(async () => {
    const request = ++requestRef.current;
    try {
      setLoading(true);
      setError('');
      const response = await AdditionalService.getByTab(tab, {
        q: search || undefined,
        client_id: filterClientId ? Number(filterClientId) : undefined,
        has_parent: filterParent ? filterParent === 'true' : undefined,
        assigned_to_me: assignedToMe,
      });
      if (request !== requestRef.current) return;
      setResult({ tab, items: response.data });
      setCounts(response.counts);
    } catch (err) {
      if (request !== requestRef.current) return;
      // Sin esto, una falla al cambiar de pestaña dejaría el engranaje girando para siempre.
      setResult({ tab, items: [] });
      setError(err instanceof Error ? err.message : 'Error al cargar los adicionales');
    } finally {
      if (request === requestRef.current) setLoading(false);
    }
  }, [tab, search, filterClientId, filterParent, assignedToMe]);

  useEffect(() => {
    Promise.all([AdditionalService.getCatalogClients(), AdditionalService.getCatalogPlants()])
      .then(([cls, pls]) => { setClients(cls); setPlants(pls); })
      .catch((err) => setError(err instanceof Error ? err.message : 'Error al cargar clientes'));
  }, []);

  // Los filtros consultan al servidor; la búsqueda por texto con un pequeño debounce.
  useEffect(() => {
    const timeout = setTimeout(loadItems, search ? 300 : 0);
    return () => clearTimeout(timeout);
  }, [loadItems, search]);

  const loadParentOptions = async (clientId: string) => {
    if (!clientId) { setParentOptions([]); return; }
    try {
      setParentOptions(await AdditionalService.getParentOptions(Number(clientId)));
    } catch {
      setParentOptions([]);
    }
  };

  const loadAssigneeOptions = () => {
    if (!hasUpdate || assigneeOptions.length > 0) return;
    LookupService.getAdditionalAssignees().then(setAssigneeOptions).catch(() => setAssigneeOptions([]));
  };

  const handleOpenCreate = () => {
    setForm(emptyForm());
    setParentOptions([]);
    loadAssigneeOptions();
    setOpenDialog(true);
  };

  // Atajo desde la pestaña Adicionales de un proyecto: ?parent_id=X abre el alta con ese padre
  // (y su cliente y planta) ya cargados. Solo una vez por visita.
  useEffect(() => {
    const parentId = searchParams.get('parent_id');
    if (!parentId || autoOpened.current || !hasWrite) return;
    autoOpened.current = true;
    ProjectService.getById(Number(parentId))
      .then(async (parent) => {
        setForm({ ...emptyForm(), parent_id: String(parent.id), client_id: String(parent.client_id), plant_id: parent.plant_id ? String(parent.plant_id) : '' });
        await loadParentOptions(String(parent.client_id));
        loadAssigneeOptions();
        setOpenDialog(true);
        router.replace('/dashboard/additionals');
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'No se pudo abrir el alta con ese proyecto'));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams, hasWrite]);

  const handleClientChange = async (clientId: string) => {
    // Cambiar de cliente invalida el padre y la planta elegidos.
    setForm((prev) => ({ ...prev, client_id: clientId, plant_id: '', parent_id: '' }));
    await loadParentOptions(clientId);
  };

  const handleParentChange = (parentId: string) => {
    const parent = parentOptions.find((p) => String(p.id) === parentId);
    // Al elegir un padre se fijan su cliente y su planta (el backend también los fuerza).
    setForm((prev) => ({ ...prev, parent_id: parentId, plant_id: parent ? (parent.plant_id ? String(parent.plant_id) : '') : prev.plant_id }));
  };

  const parentSelected = !!form.parent_id;

  const handleCreate = async () => {
    if (!form.name.trim() || !form.client_id) {
      setError('El nombre y el cliente son obligatorios');
      return;
    }
    if (processing) return;
    setProcessing(true);
    try {
      const created = await AdditionalService.create({
        name: form.name.trim(),
        client_id: Number(form.client_id),
        plant_id: form.plant_id ? Number(form.plant_id) : null,
        parent_id: form.parent_id ? Number(form.parent_id) : null,
        description: form.description || undefined,
        start_date: form.start_date || undefined,
        currency: form.currency,
        ...(form.assignee_ids.length > 0 ? {
          assignee_ids: form.assignee_ids,
          assignment_comment: form.assignment_comment.trim() || undefined,
        } : {}),
      });
      setOpenDialog(false);
      leaveTo(`/dashboard/additionals/${created.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al crear el adicional');
    } finally {
      setProcessing(false);
    }
  };

  const budgetChip = (item: Additional) => {
    const budget = item.current_budget;
    if (!budget) return <Typography variant="caption" color="text.secondary">Sin presupuesto</Typography>;
    const cfg = BUDGET_STATUS_CHIP[budget.status];
    return <Chip size="small" label={`${budget.number} · ${cfg.label}`} color={cfg.color} variant={budget.status === 'draft' ? 'outlined' : 'filled'} />;
  };

  // Acciones por fila. Los botones frenan el click para no disparar la navegación de la fila/card.
  const rowActions = (item: Additional) => {
    const notified = isFinishNotified(item);
    const assignees = assigneesLabel(item);
    return (
      <Box display="flex" gap={0.5} justifyContent={{ xs: 'flex-start', md: 'flex-end' }}>
        <Tooltip title="Ver">
          <IconButton size="small" onClick={(e) => { e.stopPropagation(); leaveTo(`/dashboard/additionals/${item.id}`); }}>
            <ViewIcon fontSize="small" />
          </IconButton>
        </Tooltip>
        {hasUpdate && canAssign(item) && (
          <Tooltip title={assignees ? `Asignado a ${assignees} — reasignar` : 'Asignar'}>
            <IconButton size="small" color={assignees ? 'success' : 'primary'} onClick={(e) => { e.stopPropagation(); setAssignTarget(item); }}>
              <AssignIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        )}
        {hasUpdate && canNotifyFinish(item) && (
          <Tooltip title={notified ? `Finalización notificada a ${assignees} — cambiar responsables` : 'Notificar finalización'}>
            <IconButton size="small" color={notified ? 'success' : 'primary'} onClick={(e) => { e.stopPropagation(); setFinishTarget(item); }}>
              <FinishIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        )}
      </Box>
    );
  };

  const formatHours = (hours: number) => `${hours.toLocaleString('es-AR', { maximumFractionDigits: 1 })} hs`;
  const formatDate = (date?: string) => (date ? new Date(`${date}T00:00:00`).toLocaleDateString('es-AR') : '—');
  // sent_at/approved_at son fecha y hora; start_date/end_date, solo fecha.
  const formatDateTime = (value?: string | null) => (value ? new Date(value).toLocaleDateString('es-AR') : '—');
  // La fecha que importa en cada pestaña.
  const tabDate = (item: Additional) => {
    if (tab === 'to_budget') return formatDate(item.end_date);
    if (tab === 'sent') return formatDateTime(item.current_budget?.sent_at);
    if (tab === 'approved') return formatDateTime(item.current_budget?.approved_at);
    return formatDate(item.start_date);
  };
  // El estado del trabajo solo distingue algo en Activos (activo, pausado, borrador).
  const showStatus = tab === 'active';
  const columns = showStatus ? 9 : 8;
  const statusChip = (item: Additional) => (
    <Chip size="small" label={PROJECT_STATUS_LABELS[item.status]} color={item.status === 'active' ? 'success' : 'default'} />
  );

  return (
    <Box>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={3} flexWrap="wrap" gap={1}>
        <Box display="flex" alignItems="center" gap={1}>
          <TitleIcon color="primary" sx={{ fontSize: 32 }} />
          <Typography variant="h4" fontWeight={700} letterSpacing="-0.02em" color="#1E293B">Adicionales</Typography>
        </Box>
        <Box display="flex" gap={1}>
          <Button variant="outlined" startIcon={<RefreshIcon />} onClick={loadItems} size="small">Actualizar</Button>
          {hasWrite && <Button variant="contained" startIcon={<AddIcon />} onClick={handleOpenCreate} size="small">Nuevo adicional</Button>}
        </Box>
      </Box>

      <FeedbackModal open={!!error} onClose={() => setError('')} message={error} type="error" />
      <FeedbackModal open={!!success} onClose={() => setSuccess('')} message={success} type="success" />

      <Tabs value={tab} onChange={(_e, value: AdditionalStage) => changeTab(value)} sx={{ mb: 2 }} variant="scrollable" scrollButtons="auto" allowScrollButtonsMobile>
        {ADDITIONAL_TABS.map((t) => (
          <Tab
            key={t.key}
            value={t.key}
            label={counts ? `${t.label} (${counts[t.key]})` : t.label}
            sx={t.key === 'cancelled' ? { color: 'text.disabled' } : undefined}
          />
        ))}
      </Tabs>

      <ListFilters
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Buscar por nombre o código…"
        onClear={clearFilters}
        hasActiveFilters={hasActiveFilters}
      >
        <FilterSelect
          label="Cliente"
          value={filterClientId}
          onChange={setFilterClientId}
          emptyLabel="Todos los clientes"
          options={clients.map((c) => ({ value: String(c.id), label: c.razonSocial }))}
        />
        <FilterSelect
          label="Proyecto padre"
          value={filterParent}
          onChange={(v) => setFilterParent(v as '' | 'true' | 'false')}
          emptyLabel="Todos"
          options={[{ value: 'true', label: 'Con padre' }, { value: 'false', label: 'Sin padre' }]}
        />
        <FilterSwitch label="Asignados a mí" checked={assignedToMe} onChange={setAssignedToMe} />
      </ListFilters>

      {(loading && items.length === 0) || result.tab !== tab ? (
        <Box display="flex" justifyContent="center" py={6}><GearSpinner /></Box>
      ) : (
        <>
          {/* Mobile Cards */}
          <Box sx={{ display: { xs: 'block', md: 'none' } }}>
            {items.length === 0 ? (
              <Typography color="text.secondary" textAlign="center" py={4}>{hasActiveFilters ? 'No hay adicionales que coincidan' : tabConfig.empty}</Typography>
            ) : (
              <Stack spacing={2}>
                {items.map((item) => (
                  <Card key={item.id} sx={{ p: 2, borderRadius: 2, cursor: 'pointer' }} onClick={() => leaveTo(`/dashboard/additionals/${item.id}`)}>
                    <ProjectCodeLabel project={item} />
                    <Typography variant="subtitle1" fontWeight="bold">{item.name}</Typography>
                    <Typography variant="body2" color="text.secondary">
                      {item.client?.razonSocial}{item.plant ? ` · ${item.plant.name}` : ''}
                    </Typography>
                    <Box display="flex" gap={1} flexWrap="wrap" alignItems="center" mt={1}>
                      {showStatus && statusChip(item)}
                      {budgetChip(item)}
                    </Box>
                    <Typography variant="body2" color="text.secondary" mt={1}>
                      {formatHours(item.consumed_hours_own)} consumidas · {tabConfig.dateLabel}: {tabDate(item)}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Responsables: {assigneesLabel(item) || '—'}
                    </Typography>
                    <Box mt={1}>{rowActions(item)}</Box>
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
                    <TableCell><strong>Código</strong></TableCell>
                    <TableCell><strong>Nombre</strong></TableCell>
                    <TableCell><strong>Cliente / Planta</strong></TableCell>
                    {showStatus && <TableCell><strong>Estado</strong></TableCell>}
                    <TableCell><strong>Presupuesto</strong></TableCell>
                    <TableCell><strong>Responsables</strong></TableCell>
                    <TableCell align="right"><strong>Horas</strong></TableCell>
                    <TableCell><strong>{tabConfig.dateLabel}</strong></TableCell>
                    <TableCell align="right"><strong>Acciones</strong></TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {items.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={columns} align="center" sx={{ py: 4 }}>
                        <Typography variant="body2" color="text.secondary">{hasActiveFilters ? 'No hay adicionales que coincidan' : tabConfig.empty}</Typography>
                      </TableCell>
                    </TableRow>
                  ) : items.map((item) => (
                    <TableRow key={item.id} hover sx={{ cursor: 'pointer' }} onClick={() => leaveTo(`/dashboard/additionals/${item.id}`)}>
                      <TableCell><ProjectCodeLabel project={item} /></TableCell>
                      <TableCell><Typography fontWeight="medium">{item.name}</Typography></TableCell>
                      <TableCell>
                        {item.client?.razonSocial}
                        {item.plant && <Typography variant="caption" color="text.secondary" display="block">{item.plant.name}</Typography>}
                      </TableCell>
                      {showStatus && <TableCell>{statusChip(item)}</TableCell>}
                      <TableCell>{budgetChip(item)}</TableCell>
                      <TableCell>
                        <Typography variant="body2" color={item.budgetAssignees?.length ? 'text.primary' : 'text.secondary'}>
                          {assigneesLabel(item) || '—'}
                        </Typography>
                      </TableCell>
                      <TableCell align="right">{formatHours(item.consumed_hours_own)}</TableCell>
                      <TableCell>{tabDate(item)}</TableCell>
                      <TableCell align="right">{rowActions(item)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </Box>
        </>
      )}

      <NotifyFinishDialog
        open={!!finishTarget}
        additional={finishTarget}
        onClose={() => setFinishTarget(null)}
        onFinished={(updated) => {
          setSuccess(`Finalización de ${updated.code} notificada a gerencia. Pasó a «Para presupuestar».`);
          loadItems();
        }}
        onError={setError}
      />

      <AssignAdditionalDialog
        open={!!assignTarget}
        additional={assignTarget}
        onClose={() => setAssignTarget(null)}
        onAssigned={(updated) => {
          setSuccess(`${updated.code} asignado a ${assigneesLabel(updated)}`);
          loadItems();
        }}
        onError={setError}
      />

      <AppDialog open={openDialog} onClose={() => setOpenDialog(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Nuevo adicional</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <Typography variant="body2" color="text.secondary">
              Al crearlo se genera el proyecto (activo, listo para cargar horas) y su presupuesto en borrador.
            </Typography>
            <TextField label="Nombre *" fullWidth value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} inputProps={{ maxLength: 150 }} />
            <TextField label="Cliente *" select fullWidth value={form.client_id} onChange={(e) => handleClientChange(e.target.value)}
              SelectProps={{ native: true }} InputLabelProps={{ shrink: true }}>
              <option value="">— Seleccionar —</option>
              {clients.map((c) => <option key={c.id} value={c.id}>{c.razonSocial}</option>)}
            </TextField>
            <TextField label="Adicional de (opcional)" select fullWidth value={form.parent_id} onChange={(e) => handleParentChange(e.target.value)}
              disabled={!form.client_id} SelectProps={{ native: true }} InputLabelProps={{ shrink: true }}
              helperText={form.client_id ? 'Vacío: es un adicional sin proyecto padre. Se puede asignar o cambiar después.' : 'Elegí primero el cliente.'}>
              <option value="">— Sin proyecto padre —</option>
              {parentOptions.map((p) => <option key={p.id} value={p.id}>{p.code} - {p.name}</option>)}
            </TextField>
            <TextField label="Planta" select fullWidth value={form.plant_id} onChange={(e) => setForm({ ...form, plant_id: e.target.value })}
              disabled={!form.client_id || parentSelected} SelectProps={{ native: true }} InputLabelProps={{ shrink: true }}
              helperText={parentSelected ? 'Se toma del proyecto padre' : undefined}>
              <option value="">— Ninguna —</option>
              {plants.filter((p) => p.client_id === Number(form.client_id)).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </TextField>
            <TextField label="Descripción" fullWidth multiline rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            <Grid container spacing={2}>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField label="Fecha de inicio" type="date" fullWidth value={form.start_date} onChange={(e) => setForm({ ...form, start_date: e.target.value })} InputLabelProps={{ shrink: true }} />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField label="Moneda del presupuesto" select fullWidth value={form.currency} onChange={(e) => setForm({ ...form, currency: e.target.value as BudgetCurrency })}
                  SelectProps={{ native: true }} InputLabelProps={{ shrink: true }}>
                  <option value="ARS">ARS ($)</option>
                  <option value="USD">USD (US$)</option>
                </TextField>
              </Grid>
            </Grid>
            {/* Asignación opcional (FLOWS.md §88): solo quien puede editar adicionales puede asignar. */}
            {hasUpdate && (
              <>
                <Divider />
                <Autocomplete
                  multiple
                  options={assigneeOptions}
                  getOptionLabel={(u) => `${u.name} ${u.lastname}`}
                  value={assigneeOptions.filter((u) => form.assignee_ids.includes(u.id))}
                  onChange={(_e, value) => setForm({ ...form, assignee_ids: value.map((u) => u.id) })}
                  renderInput={(params) => (
                    <TextField {...params} label="Asignar a (opcional)" placeholder="Elegir responsables"
                      helperText="Reciben un aviso y lo ven en su tablero. Se puede asignar o cambiar después." />
                  )}
                  isOptionEqualToValue={(a, b) => a.id === b.id}
                />
                {form.assignee_ids.length > 0 && (
                  <TextField
                    label="Comentario de la asignación (opcional)"
                    multiline minRows={2} fullWidth
                    value={form.assignment_comment}
                    onChange={(e) => setForm({ ...form, assignment_comment: e.target.value })}
                    inputProps={{ maxLength: ASSIGNMENT_COMMENT_MAX }}
                    helperText={`${form.assignment_comment.length}/${ASSIGNMENT_COMMENT_MAX}`}
                  />
                )}
              </>
            )}
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenDialog(false)}>Cancelar</Button>
          <Button onClick={handleCreate} variant="contained" disabled={processing}>{processing ? <GearSpinner size={20} /> : 'Crear'}</Button>
        </DialogActions>
      </AppDialog>
    </Box>
  );
}

export default function AdditionalsPage() {
  return (
    <Suspense fallback={<Box display="flex" justifyContent="center" py={6}><GearSpinner /></Box>}>
      <AdditionalsContent />
    </Suspense>
  );
}
