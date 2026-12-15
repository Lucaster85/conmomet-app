'use client';
import React, { useState, useEffect, useRef } from 'react';
import {
  Box, Typography, Button, Paper, Card, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, IconButton, DialogTitle, DialogContent,
  DialogActions, Tooltip, TextField, Stack,
  Chip, Link, Grid, ToggleButton, ToggleButtonGroup, useTheme, useMediaQuery
} from '@mui/material';
import NextLink from 'next/link';
import { useFileViewer } from '@/components/common/FileViewer';
import AppDialog from '@/components/common/AppDialog';
import dayjs from 'dayjs';
import FeedbackModal from '../../../components/FeedbackModal';
import GearSpinner from '../../../components/GearSpinner';
import {
  AddOutlined as AddIcon, EditOutlined as EditIcon,
  RefreshOutlined as RefreshIcon, DeleteOutlined as DeleteIcon,
  AttachFileOutlined as AttachFileIcon, OpenInNewOutlined as OpenIcon,
  EventAvailableOutlined as TitleIcon,
} from '@mui/icons-material';
import DateField from '../../../components/DateField';
import { Attendance, AttendanceService, Employee, EmployeeService } from '../../../utils/api';
import { isFixedSalaryPayType } from '../../../utils/payType';

const STATUS_CONFIG: Record<string, { label: string; color: 'error' | 'warning' | 'info' | 'success' }> = {
  absent: { label: 'Injustificada', color: 'error' },
  justified: { label: 'Justificada', color: 'success' },
  vacation: { label: 'Vacaciones', color: 'info' },
  medical_leave: { label: 'Licencia Médica', color: 'warning' },
};

// En Presentismo solo se cargan faltas; vacaciones y licencias vienen de Licencias y vacaciones.
const ABSENCE_STATUSES = ['absent', 'justified'];

// Los parciales se cargan en fracciones de 15 minutos (la API valida lo mismo).
const MINUTE_STEP = 15;
const MINUTE_OPTIONS = [0, 15, 30, 45];
const HOUR_OPTIONS = [0, 1, 2, 3, 4, 5, 6, 7, 8];

const splitHours = (hours: number) => {
  const totalMinutes = Math.round(hours * 60);
  return { h: Math.floor(totalMinutes / 60), m: totalMinutes % 60 };
};

const statusLabel = (att: Attendance) => {
  const base = STATUS_CONFIG[att.status]?.label || att.status;
  if (att.hours == null) return base;
  const { h, m } = splitHours(Number(att.hours));
  return `${base} · ${[h ? `${h} h` : '', m ? `${m} min` : ''].filter(Boolean).join(' ')}`;
};

const EMPTY_FORM = { employee_id: '', date: '', status: 'absent', partial: false, hours: '0', minutes: '0', notes: '' };

export default function AttendancePage() {
  const { fileLinkProps } = useFileViewer();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));

  const [attendances, setAttendances] = useState<Attendance[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [openDialog, setOpenDialog] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [editingAttendance, setEditingAttendance] = useState<Attendance | null>(null);

  // Filters
  const [filterEmployee, setFilterEmployee] = useState<number | ''>('');
  const [filterPreset, setFilterPreset] = useState('this_fortnight');
  const [filterDateFrom, setFilterDateFrom] = useState(() => {
    const today = dayjs();
    return today.date() <= 15 
      ? today.startOf('month').format('YYYY-MM-DD')
      : today.date(16).format('YYYY-MM-DD');
  });
  const [filterDateTo, setFilterDateTo] = useState(() => {
    const today = dayjs();
    return today.date() <= 15 
      ? today.date(15).format('YYYY-MM-DD')
      : today.endOf('month').format('YYYY-MM-DD');
  });

  const getPresetDates = (preset: string) => {
    const today = dayjs();
    let from = '';
    let to = '';

    switch (preset) {
      case 'this_fortnight': {
        if (today.date() <= 15) {
          from = today.startOf('month').format('YYYY-MM-DD');
          to = today.date(15).format('YYYY-MM-DD');
        } else {
          from = today.date(16).format('YYYY-MM-DD');
          to = today.endOf('month').format('YYYY-MM-DD');
        }
        break;
      }
      case 'last_fortnight': {
        const lastFortnight = today.date() <= 15 
          ? today.subtract(1, 'month')
          : today;
        
        if (today.date() <= 15) {
          from = lastFortnight.date(16).format('YYYY-MM-DD');
          to = lastFortnight.endOf('month').format('YYYY-MM-DD');
        } else {
          from = today.startOf('month').format('YYYY-MM-DD');
          to = today.date(15).format('YYYY-MM-DD');
        }
        break;
      }
      case 'this_month': {
        from = today.startOf('month').format('YYYY-MM-DD');
        to = today.endOf('month').format('YYYY-MM-DD');
        break;
      }
      case 'last_month': {
        const lastMonth = today.subtract(1, 'month');
        from = lastMonth.startOf('month').format('YYYY-MM-DD');
        to = lastMonth.endOf('month').format('YYYY-MM-DD');
        break;
      }
      case 'all':
      default: {
        from = '';
        to = '';
        break;
      }
    }
    return { from, to };
  };

  const handlePresetChange = (preset: string) => {
    setFilterPreset(preset);
    if (preset !== 'custom') {
      const { from, to } = getPresetDates(preset);
      setFilterDateFrom(from);
      setFilterDateTo(to);
    }
  };

  // Form
  const [form, setForm] = useState(EMPTY_FORM);
  const [deletingAttendance, setDeletingAttendance] = useState<Attendance | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const loadData = async () => {
    try {
      setLoading(true);
      const emps = await EmployeeService.getAll();
      setEmployees(emps);
      await loadAttendances();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al cargar datos');
    } finally {
      setLoading(false);
    }
  };

  const loadAttendances = async () => {
    try {
      const filters: Record<string, string | number> = {};
      if (filterEmployee) filters.employee_id = filterEmployee;
      if (filterDateFrom) filters.date_from = filterDateFrom;
      if (filterDateTo) filters.date_to = filterDateTo;
      
      const data = await AttendanceService.getAll(filters);
      setAttendances(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al cargar presentismo');
    }
  };

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { loadData(); }, []);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { if (!loading) loadAttendances(); }, [filterEmployee, filterDateFrom, filterDateTo]);

  const handleOpenCreate = () => {
    setEditingAttendance(null);
    setForm({ ...EMPTY_FORM, date: new Date().toISOString().split('T')[0] });
    setFile(null);
    setOpenDialog(true);
  };

  const handleOpenEdit = (att: Attendance) => {
    setEditingAttendance(att);
    // Un parcial viejo con minutos sueltos se redondea a la fracción más cercana para poder elegirlo.
    const partial = att.hours != null
      ? splitHours(Math.round((Number(att.hours) * 60) / MINUTE_STEP) * MINUTE_STEP / 60)
      : null;
    setForm({
      employee_id: String(att.employee_id),
      date: att.date,
      status: att.status,
      partial: !!partial,
      hours: String(partial?.h ?? 0),
      minutes: String(partial?.m ?? 0),
      notes: att.notes || ''
    });
    setFile(null);
    setOpenDialog(true);
  };

  const selectedEmployeeIsFixedSalary = isFixedSalaryPayType(employees.find(e => String(e.id) === form.employee_id)?.pay_type);
  const showPartialHours = selectedEmployeeIsFixedSalary;

  const handleSubmit = async () => {
    if (!form.employee_id || !form.date || !form.status) {
      setError('Empleado, fecha y estado son obligatorios');
      return;
    }
    let hours: number | null = null;
    if (showPartialHours && form.partial) {
      const total = Number(form.hours) + Number(form.minutes) / 60;
      if (total <= 0 || total > 8) {
        setError('Indicá cuánto tiempo faltó: entre 15 minutos y 8 horas');
        return;
      }
      hours = total;
    }
    if (processing) return;
    setProcessing(true);
    try {
      if (editingAttendance) {
        await AttendanceService.update(editingAttendance.id, {
          status: form.status,
          hours,
          notes: form.notes,
          file: file || undefined
        });
        setSuccess('Registro actualizado');
      } else {
        await AttendanceService.create({
          employee_id: Number(form.employee_id),
          date: form.date,
          status: form.status,
          hours,
          notes: form.notes,
          file: file || undefined
        });
        setSuccess('Registro creado');
      }
      setOpenDialog(false);
      loadAttendances();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al guardar');
    } finally {
      setProcessing(false);
    }
  };

  const handleDelete = async () => {
    if (!deletingAttendance || processing) return;
    setProcessing(true);
    try {
      await AttendanceService.remove(deletingAttendance.id);
      setSuccess('Registro eliminado');
      loadAttendances();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al eliminar');
    } finally {
      setDeletingAttendance(null);
      setProcessing(false);
    }
  };

  // Lo que viene de una solicitud se corrige desde Licencias. Las vacaciones o licencias cargadas
  // directo acá (registros viejos) no se editan, pero sí se pueden eliminar.
  const renderActions = (att: Attendance) => {
    if (att.from_leave_request) {
      return <Typography variant="caption" color="text.secondary">Desde Licencias</Typography>;
    }
    return (
      <Box display="flex" justifyContent="center">
        {ABSENCE_STATUSES.includes(att.status) && (
          <Tooltip title="Editar"><IconButton size="small" color="primary" onClick={() => handleOpenEdit(att)}><EditIcon fontSize="small" /></IconButton></Tooltip>
        )}
        <Tooltip title="Eliminar"><IconButton size="small" color="error" onClick={() => setDeletingAttendance(att)}><DeleteIcon fontSize="small" /></IconButton></Tooltip>
      </Box>
    );
  };

  const formatDate = (d: string) => {
    return new Date(d + 'T12:00:00').toLocaleDateString('es-AR');
  };

  if (loading) return <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px"><GearSpinner /></Box>;

  return (
    <Box>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={2} flexWrap="wrap" gap={1}>
        <Box display="flex" alignItems="center" gap={1}>
          <TitleIcon color="primary" sx={{ fontSize: 32 }} />
          <Typography variant="h4" fontWeight={700} letterSpacing="-0.02em" color="#1E293B">Presentismo</Typography>
        </Box>
        <Box display="flex" gap={1}>
          <Button variant="outlined" startIcon={<RefreshIcon />} onClick={loadAttendances} size="small">Actualizar</Button>
          <Button variant="contained" startIcon={<AddIcon />} onClick={handleOpenCreate} size="small">Registrar Ausencia</Button>
        </Box>
      </Box>

      <FeedbackModal open={!!error} onClose={() => setError('')} message={error} type="error" />
      <FeedbackModal open={!!success} onClose={() => setSuccess('')} message={success} type="success" />

      <Typography variant="body2" color="text.secondary" mb={2}>
        Acá se cargan las faltas. Las vacaciones y licencias médicas se cargan en{' '}
        <Link component={NextLink} href="/dashboard/leave-requests">Licencias y vacaciones</Link>.
      </Typography>

      {/* Filters */}
      <Paper sx={{ p: 2, mb: 2 }}>
        <Grid container spacing={2} alignItems="center">
          <Grid size={{ xs: 12, md: filterPreset === 'custom' ? 3 : 6 }}>
            <TextField
              label="Empleado"
              select
              size="small"
              fullWidth
              value={filterEmployee}
              onChange={(e) => setFilterEmployee(e.target.value ? Number(e.target.value) : '')}
              SelectProps={{ native: true }}
              InputLabelProps={{ shrink: true }}
            >
              <option value="">Todos los empleados</option>
              {employees.map(e => <option key={e.id} value={e.id}>{e.lastname}, {e.name}</option>)}
            </TextField>
          </Grid>
          
          <Grid size={{ xs: 12, md: filterPreset === 'custom' ? 3 : 6 }}>
            <TextField
              label="Período"
              select
              size="small"
              fullWidth
              value={filterPreset}
              onChange={(e) => handlePresetChange(e.target.value)}
              SelectProps={{ native: true }}
              InputLabelProps={{ shrink: true }}
            >
              <option value="this_fortnight">Esta Quincena</option>
              <option value="last_fortnight">Quincena Anterior</option>
              <option value="this_month">Este Mes</option>
              <option value="last_month">Mes Anterior</option>
              <option value="all">Ver Todos (Sin filtro de fecha)</option>
              <option value="custom">Rango Personalizado</option>
            </TextField>
          </Grid>

          {filterPreset === 'custom' && (
            <>
              <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                <DateField
                  label="Desde"
                  size="small"
                  fullWidth
                  value={filterDateFrom}
                  onChange={(val) => setFilterDateFrom(val)}
                  InputLabelProps={{ shrink: true }}
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                <DateField
                  label="Hasta"
                  size="small"
                  fullWidth
                  value={filterDateTo}
                  onChange={(val) => setFilterDateTo(val)}
                  InputLabelProps={{ shrink: true }}
                />
              </Grid>
            </>
          )}
        </Grid>
      </Paper>

      {/* Mobile view */}
      <Box sx={{ display: { xs: 'block', md: 'none' } }}>
        {attendances.length === 0 ? (
          <Typography color="text.secondary" textAlign="center" py={4}>No hay registros</Typography>
        ) : (
          <Stack spacing={2}>
            {attendances.map((att) => (
              <Card key={att.id} sx={{ p: 2 }}>
                <Box display="flex" justifyContent="space-between" alignItems="flex-start">
                  <Box>
                    <Typography variant="subtitle1" fontWeight="bold">{att.employee?.lastname}, {att.employee?.name}</Typography>
                    <Typography variant="body2">{formatDate(att.date)}</Typography>
                    <Chip label={statusLabel(att)} color={STATUS_CONFIG[att.status]?.color || 'default'} size="small" sx={{ mt: 1, mb: 1 }} />
                    {att.notes && <Typography variant="body2" color="text.secondary">Notas: {att.notes}</Typography>}
                    {att.document_url && (
                      <Link {...fileLinkProps(att.document_url, att.document_name)} variant="body2" sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mt: 1 }}>
                        <OpenIcon fontSize="small" /> Ver justificativo
                      </Link>
                    )}
                  </Box>
                  {renderActions(att)}
                </Box>
              </Card>
            ))}
          </Stack>
        )}
      </Box>

      {/* Desktop view */}
      <Box sx={{ display: { xs: 'none', md: 'block' } }}>
        <TableContainer component={Paper} elevation={2}>
          <Table>
            <TableHead>
              <TableRow sx={{ bgcolor: 'grey.50' }}>
                <TableCell><strong>Fecha</strong></TableCell>
                <TableCell><strong>Empleado</strong></TableCell>
                <TableCell><strong>Estado</strong></TableCell>
                <TableCell><strong>Justificativo</strong></TableCell>
                <TableCell><strong>Notas</strong></TableCell>
                <TableCell align="center"><strong>Acciones</strong></TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {attendances.length === 0 ? (
                <TableRow><TableCell colSpan={6} align="center" sx={{ py: 4 }}><Typography color="text.secondary">No hay registros</Typography></TableCell></TableRow>
              ) : (
                attendances.map((att) => (
                  <TableRow key={att.id} hover>
                    <TableCell>{formatDate(att.date)}</TableCell>
                    <TableCell><Typography fontWeight="medium">{att.employee?.lastname}, {att.employee?.name}</Typography></TableCell>
                    <TableCell><Chip label={statusLabel(att)} color={STATUS_CONFIG[att.status]?.color || 'default'} size="small" /></TableCell>
                    <TableCell>
                      {att.document_url ? (
                        <Tooltip title="Ver documento adjunto">
                          <IconButton component="a" {...fileLinkProps(att.document_url, att.document_name)} size="small" color="info">
                            <OpenIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      ) : '—'}
                    </TableCell>
                    <TableCell>{att.notes || '—'}</TableCell>
                    <TableCell align="center">{renderActions(att)}</TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </Box>

      <AppDialog open={openDialog} onClose={() => setOpenDialog(false)} maxWidth="sm" fullWidth fullScreen={isMobile}>
        <DialogTitle>{editingAttendance ? 'Editar Registro' : 'Registrar Ausencia'}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <TextField label="Empleado *" select fullWidth value={form.employee_id} onChange={(e) => setForm({ ...form, employee_id: e.target.value })}
              SelectProps={{ native: true }} InputLabelProps={{ shrink: true }} disabled={!!editingAttendance}>
              <option value="">Seleccionar empleado</option>
              {employees.map(e => <option key={e.id} value={e.id}>{e.lastname}, {e.name}</option>)}
            </TextField>

            <DateField label="Fecha *" fullWidth value={form.date} onChange={(val) => setForm({ ...form, date: val })}
              InputLabelProps={{ shrink: true }} />

            <TextField label="Estado *" select fullWidth value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}
              SelectProps={{ native: true }} InputLabelProps={{ shrink: true }}>
              <option value="absent">Falta Injustificada</option>
              <option value="justified">Falta Justificada</option>
            </TextField>

            {showPartialHours && (
              <Box>
                <ToggleButtonGroup exclusive size="small" color="primary" value={form.partial ? 'partial' : 'full'}
                  onChange={(_, v) => v && setForm({ ...form, partial: v === 'partial' })}>
                  <ToggleButton value="full">Día completo</ToggleButton>
                  <ToggleButton value="partial">Parcial (llegada tarde)</ToggleButton>
                </ToggleButtonGroup>
                {form.partial && (
                  <Box display="flex" gap={2} mt={2}>
                    <TextField label="Horas" select fullWidth value={form.hours}
                      onChange={(e) => setForm({ ...form, hours: e.target.value })}
                      SelectProps={{ native: true }} InputLabelProps={{ shrink: true }}>
                      {HOUR_OPTIONS.map((h) => <option key={h} value={h}>{h} h</option>)}
                    </TextField>
                    <TextField label="Minutos" select fullWidth value={form.minutes}
                      onChange={(e) => setForm({ ...form, minutes: e.target.value })}
                      SelectProps={{ native: true }} InputLabelProps={{ shrink: true }}>
                      {MINUTE_OPTIONS.map((m) => <option key={m} value={m}>{m} min</option>)}
                    </TextField>
                  </Box>
                )}
              </Box>
            )}

            <TextField label="Notas" fullWidth multiline rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />

            <Box>
              <Typography variant="body2" color="text.secondary" mb={1}>
                {editingAttendance?.document_url ? 'Actualizar certificado o justificativo (opcional)' : 'Certificado o justificativo (opcional, foto o PDF)'}
              </Typography>
              <Button variant="outlined" component="label" startIcon={<AttachFileIcon />}>
                Seleccionar Archivo
                <input type="file" hidden accept="image/*,.pdf" ref={fileInputRef} onChange={(e) => setFile(e.target.files?.[0] || null)} />
              </Button>
              {file && <Typography variant="caption" display="block" mt={1}>Archivo seleccionado: {file.name}</Typography>}
            </Box>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenDialog(false)}>Cancelar</Button>
          <Button onClick={handleSubmit} variant="contained" disabled={processing}>{processing ? <GearSpinner size={20} /> : (editingAttendance ? 'Guardar' : 'Registrar')}</Button>
        </DialogActions>
      </AppDialog>

      <AppDialog open={!!deletingAttendance} onClose={() => setDeletingAttendance(null)} maxWidth="xs" fullWidth>
        <DialogTitle>Eliminar registro</DialogTitle>
        <DialogContent>
          {deletingAttendance && (
            <Typography variant="body2">
              ¿Eliminar {statusLabel(deletingAttendance).toLowerCase()} de {deletingAttendance.employee?.lastname}, {deletingAttendance.employee?.name} del {formatDate(deletingAttendance.date)}?
            </Typography>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeletingAttendance(null)}>Cancelar</Button>
          <Button onClick={handleDelete} variant="contained" color="error" disabled={processing}>{processing ? <GearSpinner size={20} /> : 'Eliminar'}</Button>
        </DialogActions>
      </AppDialog>
    </Box>
  );
}
