'use client';

import { useState, useEffect, useCallback, Suspense } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import {
  Box, Typography, Paper, Tabs, Tab,
  Button, IconButton, Chip, Table, TableBody, TableCell,
  TableContainer, TableHead, TableRow, Tooltip, Stack,
  DialogTitle, DialogContent, DialogActions, TextField,
  Switch, FormControlLabel, Card, CardContent, Divider, Grid,
  LinearProgress, Alert, Link as MuiLink
} from '@mui/material';
import { vacationBalanceNote } from '@/utils/vacationBalance';
import { useFileViewer } from '@/components/common/FileViewer';
import AppDialog from '@/components/common/AppDialog';
import { FilterSwitch } from '@/components/common/ListFilters';
import GearSpinner from '@/components/GearSpinner';
import DateField from '../../../../components/DateField';
import ArrowBackIcon from '@mui/icons-material/ArrowBackOutlined';
import CloudUploadIcon from '@mui/icons-material/CloudUploadOutlined';
import DeleteIcon from '@mui/icons-material/DeleteOutlined';
import EditIcon from '@mui/icons-material/EditOutlined';
import VisibilityIcon from '@mui/icons-material/VisibilityOutlined';
import WarningIcon from '@mui/icons-material/WarningOutlined';
import ErrorIcon from '@mui/icons-material/ErrorOutlined';
import RefreshIcon from '@mui/icons-material/RefreshOutlined';
import PaymentIcon from '@mui/icons-material/PaymentOutlined';
import HistoryIcon from '@mui/icons-material/HistoryOutlined';
import CheckCircleIcon from '@mui/icons-material/CheckCircleOutlined';
import BadgeIcon from '@mui/icons-material/BadgeOutlined';
import WorkIcon from '@mui/icons-material/WorkOutlined';
import AttachMoneyIcon from '@mui/icons-material/AttachMoneyOutlined';
import CheckroomIcon from '@mui/icons-material/CheckroomOutlined';
import PersonIcon from '@mui/icons-material/PersonOutlined';
import BeachAccessIcon from '@mui/icons-material/BeachAccessOutlined';
import LocalHospitalIcon from '@mui/icons-material/LocalHospitalOutlined';
import FactCheckIcon from '@mui/icons-material/FactCheckOutlined';
import EventBusyIcon from '@mui/icons-material/EventBusyOutlined';
import SearchIcon from '@mui/icons-material/SearchOutlined';
import ThumbUpIcon from '@mui/icons-material/ThumbUpOutlined';
import ThumbDownIcon from '@mui/icons-material/ThumbDownOutlined';
import WhatsAppIcon from '@mui/icons-material/WhatsApp';
import ContentCopyIcon from '@mui/icons-material/ContentCopyOutlined';
import PersonOffIcon from '@mui/icons-material/PersonOffOutlined';
import dayjs from 'dayjs';

import {
  EmployeeService, Employee, EntityDocumentService, EntityDocument,
  AttendanceService, Attendance, LeaveRequestService, LeaveRequest, LeaveBalance,
  EmployeeRateService, EmployeeRate, PayrollConceptService, PayrollConcept,
  CategoryService, Category,
  DocumentCategoryService, DocumentCategory, PlantService, Plant,
  EmployeeInvitationService, EmployeeInvitationStatus, InviteResult,
  SafetyEquipment, SafetyEquipmentService,
  EppItem, EppItemService,
  EmployeeTermination, EmployeeTerminationService,
} from '@/utils/api';
import FeedbackModal from '@/components/FeedbackModal';
import CurrencyInput from '@/components/CurrencyInput';
import InviteEmployeeDialog, { buildInviteMessage } from '@/components/InviteEmployeeDialog';
import DocumentCategorySelect from '@/components/documents/DocumentCategorySelect';
import EppDeliveriesList from '@/components/safety-equipment/EppDeliveriesList';
import EmployeeSizesPanel from '@/components/safety-equipment/EmployeeSizesPanel';
import EmployeeTerminationPanel from '@/components/employees/EmployeeTerminationPanel';
import TerminationFormDialog from '@/components/employees/TerminationFormDialog';
import { buildWhatsAppLink } from '@/utils/whatsapp';
import { isFixedSalaryPayType, payTypeLabel } from '@/utils/payType';
import { TokenManager, userHasPermission } from '@/utils/auth';
import { useAppEnvironment } from '@/components/EnvironmentProvider';

const STATUS_CONFIG = {
  permanent: { label: 'Permanente', color: 'default', icon: <CheckCircleIcon fontSize="small" /> },
  valid: { label: 'Al Día', color: 'success', icon: <CheckCircleIcon fontSize="small" /> },
  expiring_soon: { label: 'Vence Pronto', color: 'warning', icon: <WarningIcon fontSize="small" /> },
  expired: { label: 'Vencido', color: 'error', icon: <ErrorIcon fontSize="small" /> },
  resolved: { label: 'Resuelto', color: 'default', icon: <CheckCircleIcon fontSize="small" /> },
} as const;

export default function EmployeeDetailPage() {
  return (
    <Suspense fallback={<Box display="flex" justifyContent="center" py={8}><GearSpinner /></Box>}>
      <EmployeeDetailPageContent />
    </Suspense>
  );
}

function EmployeeDetailPageContent() {
  const { appName } = useAppEnvironment();
  const { openFile } = useFileViewer();
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const employeeId = Number(params.id);

  // Separado de employees_read: quien no tiene este permiso no ve montos de sueldo ni la
  // pestaña "Tarifas" (ver helpers/seed.js#employee_salaries_read en el backend).
  const currentUser = TokenManager.getUser();
  const canSeeSalaries = userHasPermission(currentUser, 'employee_salaries_read');
  // Egresos (ver PLAN_EGRESOS.md): la pestaña "Egreso" y el botón "Dar de baja" salen de estos permisos.
  const canReadTerminations = userHasPermission(currentUser, 'employee_terminations_read');
  const canWriteTerminations = userHasPermission(currentUser, 'employee_terminations_write');
  const canConfirmTerminations = userHasPermission(currentUser, 'employee_terminations_confirm');

  const [employee, setEmployee] = useState<Employee | null>(null);
  const [documents, setDocuments] = useState<EntityDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [tabValue, setTabValue] = useState(searchParams.get('tab') === 'documents' ? 1 : searchParams.get('tab') === 'termination' ? 6 : 0);
  const highlightDocId = Number(searchParams.get('doc')) || null;
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // General View State
  const [showResolved, setShowResolved] = useState(false);

  // Modals State
  const [uploadDialog, setUploadDialog] = useState(false);
  const [renewDialog, setRenewDialog] = useState(false);
  const [resolveDialog, setResolveDialog] = useState(false);
  const [historyDialog, setHistoryDialog] = useState(false);

  // Form State
  const [hasExpiration, setHasExpiration] = useState(false);
  const [isRenewable, setIsRenewable] = useState(true);
  const [editingDoc, setEditingDoc] = useState<EntityDocument | null>(null);
  const [form, setForm] = useState({ title: '', notes: '', expiration_date: '', notify_days_before: 15 });
  const [file, setFile] = useState<File | null>(null);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('');
  const [selectedPlantId, setSelectedPlantId] = useState<string>('');
  const [docCategories, setDocCategories] = useState<DocumentCategory[]>([]);
  const [allPlants, setAllPlants] = useState<Plant[]>([]);
  const [docCategoriesLoaded, setDocCategoriesLoaded] = useState(false);
  
  // History State
  const [historyDocs, setHistoryDocs] = useState<EntityDocument[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  // Attendance tab state
  const [attendances, setAttendances] = useState<Attendance[]>([]);
  const [loadingAttendance, setLoadingAttendance] = useState(false);
  const [attDateFrom, setAttDateFrom] = useState(dayjs().startOf('month').format('YYYY-MM-DD'));
  const [attDateTo, setAttDateTo] = useState(dayjs().format('YYYY-MM-DD'));

  // Leave tab state
  const [leaveRequests, setLeaveRequests] = useState<LeaveRequest[]>([]);
  const [leaveBalance, setLeaveBalance] = useState<LeaveBalance | null>(null);
  const [loadingLeave, setLoadingLeave] = useState(false);
  const [leaveLoaded, setLeaveLoaded] = useState(false);

  // Rates tab state
  const [empRates, setEmpRates] = useState<EmployeeRate[]>([]);
  const [concepts, setConcepts] = useState<PayrollConcept[]>([]);
  const [loadingRates, setLoadingRates] = useState(false);
  const [ratesLoaded, setRatesLoaded] = useState(false);

  // EPP tab state
  const [eppDeliveries, setEppDeliveries] = useState<SafetyEquipment[]>([]);
  const [loadingEpp, setLoadingEpp] = useState(false);
  const [eppLoaded, setEppLoaded] = useState(false);

  // Talles adicionales (card "Talles (EPP)" en Información General) — catálogo para
  // EmployeeSizesPanel, que maneja su propio diálogo de alta/edición.
  const [eppCatalog, setEppCatalog] = useState<EppItem[]>([]);
  const [rateForm, setRateForm] = useState<{
    concept_id: number | '';
    rate: number;
    guild_rate: number;
    extras_rate: number;
  }>({ concept_id: '', rate: 0, guild_rate: 0, extras_rate: 0 });
  const [rateDialogOpen, setRateDialogOpen] = useState(false);
  const [editingRate, setEditingRate] = useState<EmployeeRate | null>(null);

  // Base Config State
  const [baseConfigDialogOpen, setBaseConfigDialogOpen] = useState(false);
  const [baseConfigForm, setBaseConfigForm] = useState({
    pay_type: 'hourly',
    hourly_rate: 0,
    monthly_salary: 0,
    
    category_id: null as number | null,
  });
  const [categories, setCategories] = useState<Category[]>([]);

  // Portal invitation state
  const [invitationStatus, setInvitationStatus] = useState<EmployeeInvitationStatus | null>(null);
  const [inviteDialogOpen, setInviteDialogOpen] = useState(false);
  const [inviteResult, setInviteResult] = useState<InviteResult | null>(null);

  // Egresos
  const [terminations, setTerminations] = useState<EmployeeTermination[]>([]);
  const [terminationDialogOpen, setTerminationDialogOpen] = useState(false);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const empData = await EmployeeService.getById(employeeId);
      setEmployee(empData);

      const docsData = await EntityDocumentService.getAll('employee', employeeId);
      setDocuments(docsData);

      const catalog = await EppItemService.getAll();
      setEppCatalog(catalog);

      if (canReadTerminations) {
        setTerminations(await EmployeeTerminationService.getAll({ employee_id: employeeId }));
      }
    } catch (err: unknown) {
      const e = err as Error;
      setError(e.message || 'Error al cargar los datos del empleado');
    } finally {
      setLoading(false);
    }
  }, [employeeId, canReadTerminations]);

  useEffect(() => {
    if (employeeId) {
      loadData();
    }
  }, [employeeId, loadData]);

  // Load rates when tab 4 is selected
  useEffect(() => {
    if (tabValue === 4 && canSeeSalaries && !ratesLoaded) {
      setLoadingRates(true);
      Promise.all([
        EmployeeRateService.getByEmployee(employeeId),
        PayrollConceptService.getAll(true),
      ]).then(([rates, concepts]) => {
        setEmpRates(rates);
        setConcepts(concepts);
        setRatesLoaded(true);
      }).catch(err => {
        setError(err instanceof Error ? err.message : 'Error al cargar tarifas');
      }).finally(() => setLoadingRates(false));
    }
  }, [tabValue, ratesLoaded, employeeId, canSeeSalaries]);

  // Tras dar de baja / confirmar / anular un egreso cambian el estado del empleado y la lista de
  // egresos. Se recargan sin el spinner de página completa de loadData, para no desmontar la pestaña.
  const refreshAfterTermination = useCallback(async () => {
    try {
      setEmployee(await EmployeeService.getById(employeeId));
      if (canReadTerminations) {
        setTerminations(await EmployeeTerminationService.getAll({ employee_id: employeeId }));
      }
      setDocuments(await EntityDocumentService.getAll('employee', employeeId));
    } catch (err: unknown) {
      setError((err as Error).message || 'Error al actualizar los datos del empleado');
    }
  }, [employeeId, canReadTerminations]);

  // Desde la grilla de empleados, "Dar de baja" llega con ?action=terminate: abre el diálogo una sola vez.
  const [terminateHandled, setTerminateHandled] = useState(false);
  useEffect(() => {
    if (terminateHandled || loading || !employee) return;
    if (searchParams.get('action') !== 'terminate') return;
    setTerminateHandled(true);
    if (canWriteTerminations && employee.status !== 'inactive' && !terminations.some((t) => t.status !== 'cancelled')) {
      setTerminationDialogOpen(true);
    }
  }, [terminateHandled, loading, employee, terminations, searchParams, canWriteTerminations]);

  // Portal invitation: solo consulta si el empleado no tiene ya un usuario vinculado.
  useEffect(() => {
    if (employee && !employee.user) {
      EmployeeInvitationService.getStatus(employee.id)
        .then(setInvitationStatus)
        .catch(() => setInvitationStatus(null));
    }
  }, [employee]);

  // El envío por email queda oculto hasta tener un servicio de mail propio del cliente
  // (el de prueba no está funcionando) — por ahora la invitación solo sale por WhatsApp.
  const handleOpenInviteDialog = () => {
    setInviteResult(null);
    setInviteDialogOpen(true);
  };

  const handleInviteSent = async (result: InviteResult) => {
    setInviteResult(result);
    setInviteDialogOpen(false);
    setSuccess('Invitación generada. Se abrió WhatsApp para enviarla.');
    if (employee) {
      const status = await EmployeeInvitationService.getStatus(employee.id);
      setInvitationStatus(status);
    }
  };

  const handleCopyInviteLink = () => {
    if (!inviteResult) return;
    navigator.clipboard.writeText(inviteResult.invite_link);
    setSuccess('Link copiado al portapapeles.');
  };

  const handleUploadSubmit = async () => {
    if (!form.title) return setError('El título es obligatorio');
    
    try {
      if (editingDoc) {
        await EntityDocumentService.update(editingDoc.id, {
          title: form.title,
          notes: form.notes,
          expiration_date: hasExpiration && form.expiration_date ? form.expiration_date : undefined,
          notify_days_before: hasExpiration ? form.notify_days_before : undefined,
        }, file);
        setSuccess('Documento actualizado correctamente');
      } else {
        await EntityDocumentService.create({
          title: form.title,
          notes: form.notes,
          entity_type: 'employee',
          entity_id: employeeId,
          expiration_date: hasExpiration && form.expiration_date ? form.expiration_date : undefined,
          notify_days_before: hasExpiration ? form.notify_days_before : undefined,
          is_renewable: isRenewable,
          document_category_id: selectedCategoryId ? Number(selectedCategoryId) : undefined,
          target_plant_id: selectedPlantId ? Number(selectedPlantId) : undefined,
        }, file);
        setSuccess('Documento guardado correctamente');
      }

      setUploadDialog(false);
      setEditingDoc(null);
      setForm({ title: '', notes: '', expiration_date: '', notify_days_before: 15 });
      setFile(null);
      setHasExpiration(false);
      setIsRenewable(true);
      setSelectedCategoryId('');
      setSelectedPlantId('');
      loadData();
    } catch (err: unknown) {
      const e = err as Error;
      setError(e.message || 'Error al guardar el documento');
    }
  };

  const handleRenewSubmit = async () => {
    if (!editingDoc) return;
    if (!file) return setError('El archivo es obligatorio para renovar');
    if (!form.expiration_date) return setError('La nueva fecha de vencimiento es obligatoria');

    try {
      await EntityDocumentService.renew(editingDoc.id, {
        expiration_date: form.expiration_date,
        notify_days_before: form.notify_days_before
      }, file);
      setSuccess('Documento renovado correctamente');
      setRenewDialog(false);
      setEditingDoc(null);
      setFile(null);
      setForm({ title: '', notes: '', expiration_date: '', notify_days_before: 15 });
      loadData();
    } catch (err: unknown) {
      const e = err as Error;
      setError(e.message || 'Error al renovar documento');
    }
  };

  const handleResolveSubmit = async () => {
    if (!editingDoc) return;
    if (!file) return setError('Debe adjuntar el comprobante de pago/resolución');

    try {
      await EntityDocumentService.resolve(editingDoc.id, file);
      setSuccess('Documento marcado como resuelto');
      setResolveDialog(false);
      setEditingDoc(null);
      setFile(null);
      loadData();
    } catch (err: unknown) {
      const e = err as Error;
      setError(e.message || 'Error al resolver documento');
    }
  };

  const handleOpenHistory = async (docId: number) => {
    try {
      setLoadingHistory(true);
      setHistoryDialog(true);
      const history = await EntityDocumentService.getHistory(docId);
      setHistoryDocs(history);
    } catch (err: unknown) {
      const e = err as Error;
      setError(e.message || 'Error al cargar historial');
    } finally {
      setLoadingHistory(false);
    }
  };

  const handleDelete = async (docId: number) => {
    if (!confirm('¿Estás seguro de eliminar este documento?')) return;
    try {
      await EntityDocumentService.delete(docId);
      setSuccess('Documento eliminado');
      loadData();
    } catch (err: unknown) {
      const e = err as Error;
      setError(e.message || 'Error al eliminar');
    }
  };

  const handleOpenEdit = (doc: EntityDocument) => {
    setEditingDoc(doc);
    setForm({
      title: doc.title,
      notes: doc.notes || '',
      expiration_date: doc.expiration_date || '',
      notify_days_before: doc.notify_days_before || 15,
    });
    setHasExpiration(!!doc.expiration_date);
    setIsRenewable(doc.is_renewable !== undefined ? doc.is_renewable : true);
    setSelectedCategoryId(doc.document_category_id ? doc.document_category_id.toString() : '');
    setSelectedPlantId(doc.target_plant_id ? doc.target_plant_id.toString() : '');
    setFile(null);
    loadDocCategoriesIfNeeded();
    setUploadDialog(true);
  };

  const reloadDocCategories = async () => {
    try {
      const cats = await DocumentCategoryService.getAll('employee');
      setDocCategories(Array.isArray(cats) ? cats : []);
    } catch {
      // Non-critical failure — selector just stays as is
    }
  };

  const loadDocCategoriesIfNeeded = async () => {
    if (docCategoriesLoaded) return;
    try {
      const [cats, plants] = await Promise.all([
        DocumentCategoryService.getAll('employee'),
        PlantService.getAll(),
      ]);
      setDocCategories(Array.isArray(cats) ? cats : []);
      setAllPlants(Array.isArray(plants) ? plants : []);
      setDocCategoriesLoaded(true);
    } catch {
      // Non-critical failure — selectors just won't show
    }
  };

  const filteredDocuments = documents.filter(doc => showResolved ? true : doc.alert_status !== 'resolved');

  const loadAttendance = async (from: string, to: string) => {
    try {
      setLoadingAttendance(true);
      const data = await AttendanceService.getAll({ employee_id: employeeId, date_from: from, date_to: to });
      setAttendances(Array.isArray(data) ? data : []);
    } catch (err: unknown) {
      const e = err as Error;
      setError(e.message || 'Error al cargar presentismo');
    } finally {
      setLoadingAttendance(false);
    }
  };

  const loadLeave = async () => {
    try {
      setLoadingLeave(true);
      const [balance, requests] = await Promise.all([
        LeaveRequestService.getBalance(employeeId),
        LeaveRequestService.getAll({ employee_id: employeeId }),
      ]);
      setLeaveBalance(balance);
      setLeaveRequests(Array.isArray(requests) ? requests : []);
      setLeaveLoaded(true);
    } catch (err: unknown) {
      const e = err as Error;
      setError(e.message || 'Error al cargar licencias');
    } finally {
      setLoadingLeave(false);
    }
  };

  const handleApproveLeave = async (id: number) => {
    try {
      await LeaveRequestService.approve(id);
      setSuccess('Solicitud aprobada');
      loadLeave();
    } catch (err: unknown) {
      setError((err as Error).message || 'Error al aprobar');
    }
  };

  const handleRejectLeave = async (id: number) => {
    try {
      await LeaveRequestService.reject(id);
      setSuccess('Solicitud rechazada');
      loadLeave();
    } catch (err: unknown) {
      setError((err as Error).message || 'Error al rechazar');
    }
  };

  const loadEpp = async () => {
    try {
      setLoadingEpp(true);
      const deliveries = await SafetyEquipmentService.getAll({ employee_id: employeeId });
      setEppDeliveries(deliveries);
      setEppLoaded(true);
    } catch (err: unknown) {
      setError((err as Error).message || 'Error al cargar EPP');
    } finally {
      setLoadingEpp(false);
    }
  };

  // Lazy load per tab
  useEffect(() => {
    if (tabValue === 2) loadAttendance(attDateFrom, attDateTo);
    if (tabValue === 3 && !leaveLoaded) loadLeave();
    if (tabValue === 5 && !eppLoaded) loadEpp();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tabValue]);

  const currentTermination = terminations.find((t) => t.status !== 'cancelled') || null;

  if (loading) return <Box display="flex" justifyContent="center" py={4}><GearSpinner /></Box>;
  if (!employee) return <Typography color="error">Empleado no encontrado.</Typography>;

  return (
    <Box>
      <Box display="flex" alignItems="center" gap={2} mb={3}>
        <IconButton onClick={() => router.push('/dashboard/employees')}><ArrowBackIcon /></IconButton>
        <Typography variant="h4" fontWeight="bold">
          {employee.lastname}, {employee.name}
        </Typography>
        {currentTermination?.status === 'draft' && (
          <Chip label="Egreso en curso" color="warning" size="small" onClick={() => setTabValue(6)} />
        )}
        {(currentTermination?.status === 'confirmed' || currentTermination?.status === 'settled') && (
          <Chip label="Dado de baja" color="default" size="small" onClick={() => setTabValue(6)} />
        )}
        <Box flex={1} />
        {canWriteTerminations && employee.status !== 'inactive' && !currentTermination && (
          <Button color="error" variant="outlined" startIcon={<PersonOffIcon />} onClick={() => setTerminationDialogOpen(true)}>
            Dar de baja
          </Button>
        )}
      </Box>

      <FeedbackModal open={!!error} onClose={() => setError('')} message={error} type="error" />
      <FeedbackModal open={!!success} onClose={() => setSuccess('')} message={success} type="success" />

      <Paper sx={{ mb: 3 }}>
        <Tabs value={tabValue} onChange={(_, val) => setTabValue(val)} variant="scrollable" scrollButtons="auto">
          <Tab value={0} label="Información General" />
          <Tab value={1} label="Documentos y Vencimientos" />
          <Tab value={2} label="Presentismo" />
          <Tab value={3} label="Vacaciones y Licencias" />
          {canSeeSalaries && <Tab value={4} label="Tarifas" />}
          <Tab value={5} label="EPP" />
          {canReadTerminations && terminations.length > 0 && <Tab value={6} label="Egreso" />}
        </Tabs>
      </Paper>

      {tabValue === 0 && (
        <Box>
          <Grid container spacing={3}>
            {/* Datos Personales */}
            <Grid size={{ xs: 12, md: 8 }}>
              <Card sx={{ borderRadius: 3, boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.07)' }}>
                <CardContent sx={{ p: 3 }}>
                  <Box display="flex" alignItems="center" gap={1} mb={2}>
                    <BadgeIcon color="primary" />
                    <Typography variant="h6" fontWeight={600}>Datos Personales</Typography>
                  </Box>
                  <Divider sx={{ mb: 3 }} />
                  <Grid container spacing={2.5}>
                    <Grid size={{ xs: 12, sm: 6 }}>
                      <Typography variant="caption" color="text.secondary">Nombre y Apellido</Typography>
                      <Typography variant="body1" fontWeight={500}>{employee.name} {employee.lastname}</Typography>
                    </Grid>
                    <Grid size={{ xs: 12, sm: 6 }}>
                      <Typography variant="caption" color="text.secondary">DNI</Typography>
                      <Typography variant="body1">{employee.dni}</Typography>
                    </Grid>
                    <Grid size={{ xs: 12, sm: 6 }}>
                      <Typography variant="caption" color="text.secondary">CUIL</Typography>
                      <Typography variant="body1">{employee.cuil}</Typography>
                    </Grid>
                    <Grid size={{ xs: 12, sm: 6 }}>
                      <Typography variant="caption" color="text.secondary">Fecha de Nacimiento</Typography>
                      <Typography variant="body1">{employee.birth_date ? dayjs(employee.birth_date).format('DD/MM/YYYY') : '—'}</Typography>
                    </Grid>
                    <Grid size={{ xs: 12, sm: 6 }}>
                      <Typography variant="caption" color="text.secondary">Teléfono</Typography>
                      <Typography variant="body1">{employee.phone || '—'}</Typography>
                    </Grid>
                    <Grid size={{ xs: 12, sm: 6 }}>
                      <Typography variant="caption" color="text.secondary">Email</Typography>
                      <Typography variant="body1">{employee.email || '—'}</Typography>
                    </Grid>
                    <Grid size={{ xs: 12 }}>
                      <Typography variant="caption" color="text.secondary">Dirección</Typography>
                      <Typography variant="body1">{employee.address || '—'}</Typography>
                    </Grid>
                  </Grid>

                  <Box mt={4} mb={2} display="flex" alignItems="center" gap={1}>
                    <WorkIcon color="primary" />
                    <Typography variant="h6" fontWeight={600}>Datos Laborales</Typography>
                  </Box>
                  <Divider sx={{ mb: 3 }} />
                  <Grid container spacing={2.5}>
                    <Grid size={{ xs: 12, sm: 6 }}>
                      <Typography variant="caption" color="text.secondary">Puesto / Cargo</Typography>
                      <Typography variant="body1" fontWeight={500}>{employee.position || '—'}</Typography>
                    </Grid>
                    <Grid size={{ xs: 12, sm: 6 }}>
                      <Typography variant="caption" color="text.secondary">Estado</Typography>
                      <Box mt={0.5}>
                        <Chip
                          label={employee.status === 'active' ? 'Activo' : employee.status === 'vacation' ? 'Vacaciones' : employee.status === 'medical_leave' ? 'Licencia Médica' : 'Inactivo'}
                          color={employee.status === 'active' ? 'success' : employee.status === 'vacation' ? 'info' : employee.status === 'medical_leave' ? 'warning' : 'default'}
                          size="small"
                        />
                      </Box>
                    </Grid>
                    <Grid size={{ xs: 12, sm: 6 }}>
                      <Typography variant="caption" color="text.secondary">Fecha de Ingreso</Typography>
                      <Typography variant="body1">{employee.hire_date ? dayjs(employee.hire_date).format('DD/MM/YYYY') : '—'}</Typography>
                    </Grid>
                    {employee.termination_date && (
                      <Grid size={{ xs: 12, sm: 6 }}>
                        <Typography variant="caption" color="text.secondary">Fecha de Baja</Typography>
                        <Typography variant="body1" color="error">{dayjs(employee.termination_date).format('DD/MM/YYYY')}</Typography>
                      </Grid>
                    )}
                    {employee.vacation_days_override != null && (
                      <Grid size={{ xs: 12, sm: 6 }}>
                        <Typography variant="caption" color="text.secondary">Días de Vacaciones (override)</Typography>
                        <Typography variant="body1">{employee.vacation_days_override} días</Typography>
                      </Grid>
                    )}
                  </Grid>

                  <Box mt={4} mb={2} display="flex" alignItems="center" gap={1}>
                    <AttachMoneyIcon color="primary" />
                    <Typography variant="h6" fontWeight={600}>Remuneración</Typography>
                  </Box>
                  <Divider sx={{ mb: 3 }} />
                  <Grid container spacing={2.5}>
                    <Grid size={{ xs: 12, sm: 6 }}>
                      <Typography variant="caption" color="text.secondary">Tipo de Pago</Typography>
                      <Typography variant="body1" fontWeight={500}>{payTypeLabel(employee.pay_type)}</Typography>
                    </Grid>
                    {canSeeSalaries && (
                      <Grid size={{ xs: 12, sm: 6 }}>
                        <Typography variant="caption" color="text.secondary">
                          {employee.pay_type === 'monthly' ? 'Sueldo Mensual' : employee.pay_type === 'biweekly_fixed' ? 'Sueldo Quincenal' : 'Valor Hora'}
                        </Typography>
                        <Typography variant="body1" fontWeight={600} color="primary">
                          {isFixedSalaryPayType(employee.pay_type)
                            ? `$${Number(employee.monthly_salary || 0).toLocaleString('es-AR')}`
                            : `$${Number(employee.hourly_rate || 0).toLocaleString('es-AR')}/h`}
                        </Typography>
                      </Grid>
                    )}
                  </Grid>
                </CardContent>
              </Card>
            </Grid>

            {/* Columna derecha */}
            <Grid size={{ xs: 12, md: 4 }}>
              <Stack spacing={3}>
                {/* Talles */}
                <Card sx={{ borderRadius: 3, boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.07)' }}>
                  <CardContent sx={{ p: 3 }}>
                    <Box display="flex" alignItems="center" gap={1} mb={2}>
                      <CheckroomIcon color="primary" />
                      <Typography variant="h6" fontWeight={600}>Talles (EPP)</Typography>
                    </Box>
                    <Divider sx={{ mb: 2.5 }} />
                    <EmployeeSizesPanel
                      employeeId={employeeId}
                      sizes={employee.sizes || []}
                      catalog={eppCatalog}
                      onChanged={loadData}
                      onError={setError}
                    />
                  </CardContent>
                </Card>

                {/* Usuario vinculado */}
                <Card sx={{ borderRadius: 3, boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.07)' }}>
                  <CardContent sx={{ p: 3 }}>
                    <Box display="flex" alignItems="center" gap={1} mb={2}>
                      <PersonIcon color="primary" />
                      <Typography variant="h6" fontWeight={600}>Acceso al Portal</Typography>
                    </Box>
                    <Divider sx={{ mb: 2.5 }} />
                    {employee.user ? (
                      <Stack spacing={1}>
                        <Box>
                          <Typography variant="caption" color="text.secondary">Usuario</Typography>
                          <Typography variant="body1" fontWeight={500}>{employee.user.name} {employee.user.lastname}</Typography>
                        </Box>
                        <Box>
                          <Typography variant="caption" color="text.secondary">Email</Typography>
                          <Typography variant="body2">{employee.user.email}</Typography>
                        </Box>
                        <Box mt={0.5}>
                          <Chip label="Con acceso" color="success" size="small" />
                        </Box>
                      </Stack>
                    ) : (
                      <Stack spacing={1.5}>
                        {invitationStatus?.status === 'pending' && (
                          <Chip
                            label={`Invitación pendiente por ${invitationStatus.channel === 'email' ? 'Email' : 'WhatsApp'} (vence ${dayjs(invitationStatus.expires_at).format('DD/MM/YYYY')})`}
                            color="warning"
                            size="small"
                          />
                        )}
                        {invitationStatus?.status === 'expired' && (
                          <Chip label="Invitación expirada" color="default" size="small" />
                        )}
                        {!invitationStatus && (
                          <Typography variant="caption" color="text.secondary">
                            El empleado no tiene usuario vinculado.
                          </Typography>
                        )}

                        <Button size="small" variant="outlined" onClick={handleOpenInviteDialog}>
                          {invitationStatus ? 'Reenviar invitación' : 'Invitar al portal'}
                        </Button>

                        {inviteResult && (
                          <Box>
                            <TextField size="small" fullWidth value={inviteResult.invite_link} InputProps={{ readOnly: true }} />
                            <Stack direction="row" spacing={1} mt={1}>
                              <Button size="small" startIcon={<ContentCopyIcon />} onClick={handleCopyInviteLink}>
                                Copiar link
                              </Button>
                              <Button
                                size="small"
                                startIcon={<WhatsAppIcon />}
                                disabled={!inviteResult.whatsapp_contact}
                                onClick={() => window.open(buildWhatsAppLink(inviteResult.whatsapp_contact!, buildInviteMessage(inviteResult.invite_link, employee.name, appName)), '_blank')}
                              >
                                Compartir por WhatsApp
                              </Button>
                            </Stack>
                            {inviteResult.invitation.channel === 'email' && !inviteResult.email_sent && (
                              <Alert severity="warning" sx={{ mt: 1 }}>
                                No se pudo enviar el email automático. Compartí el link manualmente.
                              </Alert>
                            )}
                            {inviteResult.test_mode && (
                              <Alert severity="info" sx={{ mt: 1 }}>
                                Modo prueba activo: todo envío va a {inviteResult.contact_used} en vez del contacto real del empleado.
                              </Alert>
                            )}
                          </Box>
                        )}
                      </Stack>
                    )}
                  </CardContent>
                </Card>

                {/* Postulación de origen (FLOWS.md §62): solo si el empleado salió de un postulante y quien mira tiene candidates_read */}
                {employee.origin_candidate && (
                  <Card sx={{ borderRadius: 3, boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.07)' }}>
                    <CardContent sx={{ p: 3 }}>
                      <Typography variant="subtitle2" fontWeight={600} gutterBottom>Postulación de origen</Typography>
                      <Typography variant="body2" color="text.secondary">
                        Ingresó a través de una postulación
                        {employee.origin_candidate.converted_at ? ` (dado de alta el ${new Date(employee.origin_candidate.converted_at).toLocaleDateString('es-AR')})` : ''}.
                      </Typography>
                      <MuiLink href={`/dashboard/candidates/${employee.origin_candidate.id}`} underline="hover" sx={{ display: 'inline-block', mt: 1 }}>
                        Ver a {employee.origin_candidate.name} {employee.origin_candidate.lastname} en Postulantes
                      </MuiLink>
                    </CardContent>
                  </Card>
                )}

                {/* Notas */}
                {employee.notes && (
                  <Card sx={{ borderRadius: 3, boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.07)', border: '1px solid', borderColor: 'warning.light' }}>
                    <CardContent sx={{ p: 3 }}>
                      <Typography variant="subtitle2" fontWeight={600} color="warning.dark" gutterBottom>Notas internas</Typography>
                      <Typography variant="body2" color="text.secondary" sx={{ whiteSpace: 'pre-wrap' }}>{employee.notes}</Typography>
                    </CardContent>
                  </Card>
                )}
              </Stack>
            </Grid>
          </Grid>
        </Box>
      )}

      {tabValue === 1 && (
        <Paper sx={{ p: 3 }}>
          <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
            <Box display="flex" alignItems="center" gap={2}>
              <Typography variant="h6">Legajo Virtual</Typography>
              <FilterSwitch label="Mostrar resueltos" checked={showResolved} onChange={setShowResolved} />
            </Box>
            <Button variant="contained" startIcon={<CloudUploadIcon />} onClick={() => {
              setEditingDoc(null);
              setForm({ title: '', notes: '', expiration_date: '', notify_days_before: 15 });
              setHasExpiration(false);
              setIsRenewable(true);
              setFile(null);
              setSelectedCategoryId('');
              setSelectedPlantId('');
              loadDocCategoriesIfNeeded();
              setUploadDialog(true);
            }}>
              Nuevo Documento
            </Button>
          </Box>

          <TableContainer>
            <Table>
              <TableHead>
                <TableRow sx={{ bgcolor: 'grey.50' }}>
                  <TableCell><strong>Documento</strong></TableCell>
                  <TableCell><strong>Vencimiento</strong></TableCell>
                  <TableCell><strong>Estado</strong></TableCell>
                  <TableCell align="center"><strong>Archivo</strong></TableCell>
                  <TableCell align="center"><strong>Acciones</strong></TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {filteredDocuments.length === 0 ? (
                  <TableRow><TableCell colSpan={5} align="center" sx={{ py: 3 }}><Typography color="text.secondary">No hay documentos registrados</Typography></TableCell></TableRow>
                ) : (
                  filteredDocuments.map((doc) => {
                    const statusCfg = STATUS_CONFIG[doc.computed_status] || STATUS_CONFIG.permanent;
                    const isCritical = doc.computed_status === 'expiring_soon' || doc.computed_status === 'expired';
                    
                    return (
                      <TableRow key={doc.id} sx={doc.id === highlightDocId ? { bgcolor: 'warning.50' } : undefined}>
                        <TableCell>
                          <Typography fontWeight="medium">{doc.title}</Typography>
                          {doc.notes && <Typography variant="caption" color="text.secondary" display="block">{doc.notes}</Typography>}
                        </TableCell>
                        <TableCell>
                          {doc.expiration_date ? new Date(doc.expiration_date + 'T00:00:00').toLocaleDateString('es-AR') : '—'}
                        </TableCell>
                        <TableCell>
                          <Chip 
                            icon={statusCfg.icon} 
                            label={statusCfg.label} 
                            color={statusCfg.color as "default" | "primary" | "secondary" | "error" | "info" | "success" | "warning"} 
                            size="small" 
                          />
                        </TableCell>
                        <TableCell align="center">
                          {doc.file_url ? (
                            <Tooltip title="Ver Documento">
                              <IconButton size="small" color="info" onClick={() => openFile(doc.file_url, doc.file_name || doc.title)}>
                                <VisibilityIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                          ) : (
                            <Typography variant="caption" color="text.secondary">—</Typography>
                          )}
                        </TableCell>
                        <TableCell align="center">
                          {isCritical && doc.is_renewable && (
                            <Tooltip title="Renovar">
                              <IconButton size="small" color="warning" onClick={() => {
                                setEditingDoc(doc);
                                setForm({ ...form, title: doc.title, notify_days_before: doc.notify_days_before || 15 });
                                setFile(null);
                                setRenewDialog(true);
                              }}>
                                <RefreshIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                          )}
                          {isCritical && !doc.is_renewable && (
                            <Tooltip title="Pagar / Marcar Resuelto">
                              <IconButton size="small" color="success" onClick={() => {
                                setEditingDoc(doc);
                                setFile(null);
                                setResolveDialog(true);
                              }}>
                                <PaymentIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                          )}
                          {doc.previous_record_id && (
                             <Tooltip title="Ver Historial">
                               <IconButton size="small" color="info" onClick={() => handleOpenHistory(doc.id)}>
                                 <HistoryIcon fontSize="small" />
                               </IconButton>
                             </Tooltip>
                          )}
                          <Tooltip title="Editar">
                            <IconButton size="small" color="primary" onClick={() => handleOpenEdit(doc)}>
                              <EditIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                          <Tooltip title="Eliminar">
                            <IconButton size="small" color="error" onClick={() => handleDelete(doc.id)}>
                              <DeleteIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </Paper>
      )}

      {/* Tab 2 — Presentismo */}
      {tabValue === 2 && (
        <Box>
          <Card sx={{ mb: 3, borderRadius: 3, boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.07)' }}>
            <CardContent sx={{ p: 2 }}>
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems="center">
                <DateField
                  label="Desde"
                  size="small"
                  value={attDateFrom}
                  onChange={(val) => setAttDateFrom(val)}
                  slotProps={{ inputLabel: { shrink: true } }}
                  fullWidth
                />
                <DateField
                  label="Hasta"
                  size="small"
                  value={attDateTo}
                  onChange={(val) => setAttDateTo(val)}
                  slotProps={{ inputLabel: { shrink: true } }}
                  fullWidth
                />
                <Button
                  variant="contained"
                  startIcon={<SearchIcon />}
                  onClick={() => loadAttendance(attDateFrom, attDateTo)}
                  sx={{ whiteSpace: 'nowrap', minWidth: 120 }}
                >
                  Buscar
                </Button>
              </Stack>
            </CardContent>
          </Card>

          <Card sx={{ borderRadius: 3, boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.07)' }}>
            <CardContent sx={{ p: 3 }}>
              <Typography variant="h6" fontWeight={600} mb={2}>
                Registro de Ausencias
              </Typography>
              <Divider sx={{ mb: 2 }} />

              {loadingAttendance ? (
                <Box display="flex" justifyContent="center" py={4}><GearSpinner /></Box>
              ) : attendances.length === 0 ? (
                <Alert severity="success">No hay ausencias registradas en el período seleccionado.</Alert>
              ) : (
                <TableContainer>
                  <Table size="small">
                    <TableHead>
                      <TableRow sx={{ bgcolor: 'grey.50' }}>
                        <TableCell><strong>Fecha</strong></TableCell>
                        <TableCell><strong>Tipo</strong></TableCell>
                        <TableCell><strong>Notas</strong></TableCell>
                        <TableCell align="center"><strong>Comprobante</strong></TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {attendances.map((att) => {
                        const attChipProps: Record<string, { label: string; color: 'primary' | 'error' | 'warning' | 'info'; icon: React.ReactElement }> = {
                          vacation:      { label: 'Vacaciones',    color: 'primary', icon: <BeachAccessIcon /> },
                          medical_leave: { label: 'Lic. Médica',   color: 'error',   icon: <LocalHospitalIcon /> },
                          justified:     { label: 'Justificada',   color: 'warning', icon: <FactCheckIcon /> },
                          absent:        { label: 'Ausente',       color: 'error',   icon: <EventBusyIcon /> },
                        };
                        const cfg = attChipProps[att.status] ?? { label: att.status, color: 'default' as const, icon: <EventBusyIcon /> };
                        return (
                          <TableRow key={att.id}>
                            <TableCell>{dayjs(att.date).format('DD/MM/YYYY')}</TableCell>
                            <TableCell>
                              <Chip size="small" icon={cfg.icon} label={cfg.label} color={cfg.color} variant="outlined" />
                            </TableCell>
                            <TableCell sx={{ color: 'text.secondary', fontSize: '0.875rem' }}>{att.notes || '—'}</TableCell>
                            <TableCell align="center">
                              {att.document_url ? (
                                <Tooltip title="Ver comprobante">
                                  <IconButton size="small" color="info" onClick={() => openFile(att.document_url, att.document_name)}>
                                    <VisibilityIcon fontSize="small" />
                                  </IconButton>
                                </Tooltip>
                              ) : '—'}
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </TableContainer>
              )}
            </CardContent>
          </Card>
        </Box>
      )}

      {/* Tab 3 — Vacaciones y Licencias */}
      {tabValue === 3 && (
        <Box>
          {loadingLeave ? (
            <Box display="flex" justifyContent="center" py={6}><GearSpinner /></Box>
          ) : (
            <Grid container spacing={3}>
              {/* Balance de vacaciones */}
              <Grid size={{ xs: 12, md: 4 }}>
                <Card sx={{ borderRadius: 3, boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.07)', height: '100%' }}>
                  <CardContent sx={{ p: 3 }}>
                    <Box display="flex" alignItems="center" gap={1} mb={2}>
                      <BeachAccessIcon color="primary" />
                      <Typography variant="h6" fontWeight={600}>
                        Saldo de Vacaciones {new Date().getFullYear()}
                      </Typography>
                    </Box>
                    <Divider sx={{ mb: 3 }} />
                    {leaveBalance ? (
                      <Box>
                        <Box display="flex" justifyContent="space-between" mb={1}>
                          <Typography variant="body2" color="text.secondary">Días correspondientes:</Typography>
                          <Typography variant="body2" fontWeight={600}>{leaveBalance.corresponding_days}</Typography>
                        </Box>
                        <Box display="flex" justifyContent="space-between" mb={1}>
                          <Typography variant="body2" color="text.secondary">Días usados:</Typography>
                          <Typography variant="body2" fontWeight={600}>{leaveBalance.used_days}</Typography>
                        </Box>
                        <Divider sx={{ my: 2 }} />
                        <Box display="flex" justifyContent="space-between" mb={1.5}>
                          <Typography variant="body1" fontWeight={700} color="primary">Días disponibles:</Typography>
                          <Typography variant="body1" fontWeight={700} color="primary">{leaveBalance.balance}</Typography>
                        </Box>
                        <LinearProgress
                          variant="determinate"
                          value={leaveBalance.corresponding_days > 0 ? Math.min((leaveBalance.used_days / leaveBalance.corresponding_days) * 100, 100) : 0}
                          sx={{ height: 10, borderRadius: 5, bgcolor: 'rgba(0,0,0,0.06)' }}
                          color={leaveBalance.balance === 0 ? 'error' : 'primary'}
                        />
                        <Typography variant="caption" color="text.secondary" display="block" mt={1.5}>
                          * {vacationBalanceNote(leaveBalance)}
                        </Typography>
                      </Box>
                    ) : (
                      <Typography variant="body2" color="text.secondary">Sin información de balance.</Typography>
                    )}
                  </CardContent>
                </Card>
              </Grid>

              {/* Tabla de solicitudes */}
              <Grid size={{ xs: 12, md: 8 }}>
                <Card sx={{ borderRadius: 3, boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.07)' }}>
                  <CardContent sx={{ p: 3 }}>
                    <Typography variant="h6" fontWeight={600} mb={2}>Solicitudes de Licencia</Typography>
                    <Divider sx={{ mb: 2 }} />
                    {leaveRequests.length === 0 ? (
                      <Alert severity="info">No hay solicitudes registradas.</Alert>
                    ) : (
                      <TableContainer>
                        <Table size="small">
                          <TableHead>
                            <TableRow sx={{ bgcolor: 'grey.50' }}>
                              <TableCell><strong>Tipo</strong></TableCell>
                              <TableCell><strong>Desde</strong></TableCell>
                              <TableCell><strong>Hasta</strong></TableCell>
                              <TableCell align="center"><strong>Días</strong></TableCell>
                              <TableCell><strong>Estado</strong></TableCell>
                              <TableCell align="center"><strong>Acciones</strong></TableCell>
                            </TableRow>
                          </TableHead>
                          <TableBody>
                            {leaveRequests.map((req) => {
                              const typeChips: Record<string, { label: string; color: 'primary' | 'error' | 'warning' | 'default'; icon: React.ReactElement }> = {
                                vacation:      { label: 'Vacaciones',  color: 'primary', icon: <BeachAccessIcon /> },
                                medical_leave: { label: 'Lic. Médica', color: 'error',   icon: <LocalHospitalIcon /> },
                                justified:     { label: 'Justificada', color: 'warning', icon: <FactCheckIcon /> },
                                other:         { label: 'Lic. Especial', color: 'default', icon: <EventBusyIcon /> },
                              };
                              const typeCfg = typeChips[req.leave_type] ?? typeChips.other;
                              const statusChips: Record<string, { label: string; color: 'success' | 'warning' | 'error' | 'default' }> = {
                                approved:  { label: 'Aprobada',  color: 'success' },
                                pending:   { label: 'Pendiente', color: 'warning' },
                                rejected:  { label: 'Rechazada', color: 'error' },
                                cancelled: { label: 'Cancelada', color: 'default' },
                              };
                              const statusCfg = statusChips[req.status] ?? { label: req.status, color: 'default' as const };
                              return (
                                <TableRow key={req.id}>
                                  <TableCell>
                                    <Chip size="small" icon={typeCfg.icon} label={typeCfg.label} color={typeCfg.color} variant="outlined" />
                                  </TableCell>
                                  <TableCell>{dayjs(req.start_date).format('DD/MM/YYYY')}</TableCell>
                                  <TableCell>{dayjs(req.end_date).format('DD/MM/YYYY')}</TableCell>
                                  <TableCell align="center"><strong>{req.total_days}</strong></TableCell>
                                  <TableCell>
                                    <Chip size="small" label={statusCfg.label} color={statusCfg.color} />
                                  </TableCell>
                                  <TableCell align="center">
                                    {req.status === 'pending' && (
                                      <>
                                        <Tooltip title="Aprobar">
                                          <IconButton size="small" color="success" onClick={() => handleApproveLeave(req.id)}>
                                            <ThumbUpIcon fontSize="small" />
                                          </IconButton>
                                        </Tooltip>
                                        <Tooltip title="Rechazar">
                                          <IconButton size="small" color="error" onClick={() => handleRejectLeave(req.id)}>
                                            <ThumbDownIcon fontSize="small" />
                                          </IconButton>
                                        </Tooltip>
                                      </>
                                    )}
                                    {req.document_url && (
                                      <Tooltip title="Ver comprobante">
                                        <IconButton size="small" color="info" onClick={() => openFile(req.document_url, req.document_name)}>
                                          <VisibilityIcon fontSize="small" />
                                        </IconButton>
                                      </Tooltip>
                                    )}
                                  </TableCell>
                                </TableRow>
                              );
                            })}
                          </TableBody>
                        </Table>
                      </TableContainer>
                    )}
                  </CardContent>
                </Card>
              </Grid>
            </Grid>
          )}
        </Box>
      )}

      {/* Tab 4 — Tarifas */}
      {tabValue === 4 && canSeeSalaries && (
        <Box>
          {loadingRates ? (
            <Box display="flex" justifyContent="center" py={6}><GearSpinner /></Box>
          ) : (
            <Stack spacing={3}>
              <Box display="flex" justifyContent="space-between" alignItems="center">
                <Typography variant="h6" fontWeight="bold">Configuración Salarial Base</Typography>
              </Box>
              <Paper variant="outlined" sx={{ p: 2, bgcolor: 'primary.50' }}>
                <Grid container spacing={2} alignItems="center">
                  <Grid size={{ xs: 12, md: 3 }}>
                    <Typography variant="caption" color="text.secondary">Modalidad</Typography>
                    <Typography variant="body1" fontWeight="bold">{payTypeLabel(employee?.pay_type)}</Typography>
                  </Grid>
                  <Grid size={{ xs: 12, md: 3 }}>
                    <Typography variant="caption" color="text.secondary">{employee?.pay_type === 'monthly' ? 'Sueldo Base' : employee?.pay_type === 'biweekly_fixed' ? 'Sueldo Base Quincenal' : 'Valor Hora Base'}</Typography>
                    <Typography variant="body1" fontWeight="bold">${Number(isFixedSalaryPayType(employee?.pay_type) ? employee?.monthly_salary : employee?.hourly_rate).toLocaleString('es-AR', { minimumFractionDigits: 2 })}</Typography>
                    {/* Valor hora CCT si corresponde */}
                    {employee?.category && employee.category.guild_hourly_rate && (
                      <Box mt={1}>
                        <Typography variant="caption" color="text.secondary">Valor hora CCT</Typography>
                        <Typography variant="body2" fontWeight={700} color="primary.main">
                          ${Number(employee.category.guild_hourly_rate).toLocaleString('es-AR', { minimumFractionDigits: 2 })} / hora
                        </Typography>
                      </Box>
                    )}
                  </Grid>

                  <Grid size={{ xs: 12, md: 3 }} sx={{ textAlign: "right" }}>
                    <Button variant="outlined" size="small" onClick={async () => {
                      setBaseConfigForm({
                        pay_type: employee?.pay_type || 'hourly',
                        hourly_rate: Number(employee?.hourly_rate) || 0,
                        monthly_salary: Number(employee?.monthly_salary) || 0,
                        
                        category_id: employee?.category_id || null,
                      });
                      if (categories.length === 0) {
                        try {
                          const cats = await CategoryService.getAll();
                          setCategories(cats);
                        } catch { /* ignore */ }
                      }
                      setBaseConfigDialogOpen(true);
                    }}>Editar Base</Button>
                  </Grid>
                </Grid>
              </Paper>

              <Divider />

              <Box display="flex" justifyContent="space-between" alignItems="center">
                <Typography variant="h6" fontWeight="bold">Tarifas Especiales por Concepto</Typography>
                <Button variant="contained" size="small" onClick={() => {
                  setEditingRate(null);
                  setRateForm({ concept_id: '', rate: 0, guild_rate: 0, extras_rate: 0 });
                  setRateDialogOpen(true);
                }}>+ Agregar Tarifa</Button>
              </Box>

              {isFixedSalaryPayType(employee?.pay_type) ? (
                <Alert severity="info">Empleado {employee?.pay_type === 'biweekly_fixed' ? 'quincenal' : 'mensualizado'}: aquí puedes configurar la tarifa de extras. La hora de gremio para licencia médica se toma de la Categoría (CCT) asignada en &quot;Editar Base&quot;.</Alert>
              ) : (
                <Alert severity="info">Empleado jornalizado: configurar tarifa por hora para cada tipo de trabajo (ej: Horas Grúa) y su tarifa de gremio (feriados).</Alert>
              )}

              {empRates.length === 0 ? (
                <Paper sx={{ p: 4, textAlign: 'center' }}>
                  <Typography color="text.secondary">No hay tarifas configuradas. El sistema usará la tarifa clásica del legajo.</Typography>
                </Paper>
              ) : (
                <TableContainer component={Paper}>
                  <Table size="small">
                    <TableHead>
                      <TableRow>
                        <TableCell><strong>Concepto</strong></TableCell>
                        <TableCell align="right"><strong>{isFixedSalaryPayType(employee?.pay_type) ? 'Sueldo' : 'Tarifa'}</strong></TableCell>
                        {!isFixedSalaryPayType(employee?.pay_type) && (
                          <TableCell align="right"><strong>Tarifa Gremio</strong></TableCell>
                        )}
                        {isFixedSalaryPayType(employee?.pay_type) && (
                          <TableCell align="right"><strong>Tarifa Extras</strong></TableCell>
                        )}
                        <TableCell align="right"><strong>Acciones</strong></TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {empRates.map((r) => (
                        <TableRow key={r.id}>
                          <TableCell>
                            <Chip label={r.concept?.name || 'General'} size="small" color="primary" variant="outlined" />
                          </TableCell>
                          <TableCell align="right">{'$' + Number(r.rate).toLocaleString('es-AR', { minimumFractionDigits: 2 })}</TableCell>
                          {!isFixedSalaryPayType(employee?.pay_type) && (
                            <TableCell align="right">{r.guild_rate ? '$' + Number(r.guild_rate).toLocaleString('es-AR', { minimumFractionDigits: 2 }) : '—'}</TableCell>
                          )}
                          {isFixedSalaryPayType(employee?.pay_type) && (
                            <TableCell align="right">{r.extras_rate ? '$' + Number(r.extras_rate).toLocaleString('es-AR', { minimumFractionDigits: 2 }) : '—'}</TableCell>
                          )}
                          <TableCell align="right">
                            <Tooltip title="Editar">
                              <IconButton size="small" onClick={() => {
                                setEditingRate(r);
                                setRateForm({
                                  concept_id: r.concept_id || '',
                                  rate: Number(r.rate),
                                  guild_rate: Number(r.guild_rate || 0),
                                  extras_rate: Number(r.extras_rate || 0),
                                });
                                setRateDialogOpen(true);
                              }}><EditIcon fontSize="small" /></IconButton>
                            </Tooltip>
                            <Tooltip title="Eliminar">
                              <IconButton size="small" color="error" onClick={async () => {
                                try {
                                  await EmployeeRateService.delete(r.id);
                                  setSuccess('Tarifa eliminada');
                                  const updated = await EmployeeRateService.getByEmployee(employeeId);
                                  setEmpRates(updated);
                                } catch (err) {
                                  setError(err instanceof Error ? err.message : 'Error');
                                }
                              }}><DeleteIcon fontSize="small" /></IconButton>
                            </Tooltip>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              )}

              {/* Preview: cómo se verían las extras */}
              {!isFixedSalaryPayType(employee?.pay_type) && (
                <Paper sx={{ p: 2 }} variant="outlined">
                  <Typography variant="subtitle2" gutterBottom>Vista previa: Tarifas derivadas</Typography>
                  <Table size="small">
                    <TableBody>
                      {/* Fila de la hora base del legajo */}
                      <TableRow>
                        <TableCell><strong>Hora Base (legajo)</strong></TableCell>
                        <TableCell>Extras 50%: {'$' + (Number(employee?.hourly_rate) * 1.5).toLocaleString('es-AR', { minimumFractionDigits: 2 })}</TableCell>
                        <TableCell>Extras 100%: {'$' + (Number(employee?.hourly_rate) * 2.0).toLocaleString('es-AR', { minimumFractionDigits: 2 })}</TableCell>
                      </TableRow>
                      {empRates.map(r => (
                        <TableRow key={`preview-${r.id}`}>
                          <TableCell>{r.concept?.name || 'General'}</TableCell>
                          <TableCell>Extras 50%: {'$' + (Number(r.rate) * 1.5).toLocaleString('es-AR', { minimumFractionDigits: 2 })}</TableCell>
                          <TableCell>Extras 100%: {'$' + (Number(r.rate) * 2.0).toLocaleString('es-AR', { minimumFractionDigits: 2 })}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </Paper>
              )}
            </Stack>
          )}

          {/* Rate Dialog */}
          <AppDialog open={rateDialogOpen} onClose={() => setRateDialogOpen(false)} maxWidth="sm" fullWidth>
            <DialogTitle>{editingRate ? 'Editar Tarifa' : 'Agregar Tarifa'}</DialogTitle>
            <DialogContent>
              <Stack spacing={2} sx={{ mt: 1 }}>
                {!isFixedSalaryPayType(employee?.pay_type) && (
                  <TextField label="Concepto" select fullWidth value={rateForm.concept_id}
                    onChange={(e) => setRateForm({ ...rateForm, concept_id: e.target.value ? Number(e.target.value) : '' })}
                    SelectProps={{ native: true }} InputLabelProps={{ shrink: true }}
                    disabled={!!editingRate}>
                    <option value="">— Sin concepto —</option>
                    {concepts.filter(c => c.is_active).map(c => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </TextField>
                )}
                <CurrencyInput
                  label={isFixedSalaryPayType(employee?.pay_type) ? 'Sueldo base *' : 'Tarifa por hora *'}
                  fullWidth
                  value={rateForm.rate}
                  onChange={(v) => setRateForm({ ...rateForm, rate: v ?? 0 })}
                />
                {!isFixedSalaryPayType(employee?.pay_type) && (
                  <CurrencyInput
                    label="Tarifa Gremio (para feriados)"
                    fullWidth
                    value={rateForm.guild_rate}
                    onChange={(v) => setRateForm({ ...rateForm, guild_rate: v ?? 0 })}
                    helperText="Tarifa base del gremio sin acuerdo particular"
                  />
                )}
                <CurrencyInput
                  label="Tarifa de extras (Para mensualizados y quincenales)"
                    fullWidth
                    value={rateForm.extras_rate}
                    onChange={(v) => setRateForm({ ...rateForm, extras_rate: v ?? 0 })}
                    helperText="Valor de la hora extra para mensualizados y quincenales"
                  />
              </Stack>
            </DialogContent>
            <DialogActions>
              <Button onClick={() => setRateDialogOpen(false)}>Cancelar</Button>
              <Button variant="contained" onClick={async () => {
                try {
                  await EmployeeRateService.upsert({
                    employee_id: employeeId,
                    concept_id: rateForm.concept_id || null,
                    rate: rateForm.rate,
                    guild_rate: rateForm.guild_rate || null,
                    extras_rate: rateForm.extras_rate || null,
                  });
                  setSuccess(editingRate ? 'Tarifa actualizada' : 'Tarifa creada');
                  setRateDialogOpen(false);
                  const updated = await EmployeeRateService.getByEmployee(employeeId);
                  setEmpRates(updated);
                } catch (err) {
                  setError(err instanceof Error ? err.message : 'Error al guardar');
                }
              }}>{editingRate ? 'Guardar' : 'Crear'}</Button>
            </DialogActions>
          </AppDialog>

          {/* Base Config Dialog */}
          <AppDialog open={baseConfigDialogOpen} onClose={() => setBaseConfigDialogOpen(false)} maxWidth="sm" fullWidth>
            <DialogTitle>Editar Configuración Salarial Base</DialogTitle>
            <DialogContent>
              <Stack spacing={2} sx={{ mt: 1 }}>
                <TextField label="Modalidad de Pago" select fullWidth value={baseConfigForm.pay_type}
                  onChange={(e) => setBaseConfigForm({ ...baseConfigForm, pay_type: e.target.value })}
                  SelectProps={{ native: true }} InputLabelProps={{ shrink: true }}>
                  <option value="hourly">Jornalizado (Por Hora)</option>
                  <option value="monthly">Mensualizado (Sueldo Fijo Mensual)</option>
                  <option value="biweekly_fixed">Quincenal (Sueldo Fijo por Quincena)</option>
                </TextField>

                {isFixedSalaryPayType(baseConfigForm.pay_type) ? (
                  <CurrencyInput
                    label={baseConfigForm.pay_type === 'biweekly_fixed' ? 'Sueldo Fijo Quincenal' : 'Sueldo Fijo Mensual'}
                    fullWidth
                    value={baseConfigForm.monthly_salary}
                    onChange={(v) => setBaseConfigForm({ ...baseConfigForm, monthly_salary: v ?? 0 })}
                  />
                ) : (
                  <CurrencyInput label="Arreglo Particular (valor hora)" fullWidth value={baseConfigForm.hourly_rate} onChange={(v) => setBaseConfigForm({ ...baseConfigForm, hourly_rate: v ?? 0 })} helperText="Valor hora acordado con el empleado (puede diferir del gremio)" />
                )}

                

                <Box>
                    <TextField
                      label="Categoría (CCT) *"
                      select
                      fullWidth
                      value={baseConfigForm.category_id ?? ''}
                      onChange={(e) => setBaseConfigForm({ ...baseConfigForm, category_id: e.target.value ? Number(e.target.value) : null })}
                      SelectProps={{ native: true }}
                      InputLabelProps={{ shrink: true }}
                      helperText={isFixedSalaryPayType(baseConfigForm.pay_type) ? 'Determina la hora de gremio usada para pagar la licencia médica' : 'Obligatorio. Determina los aumentos retroactivos y feriados'}
                    >
                      <option value="">— Sin categoría —</option>
                      {categories.map(c => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                      ))}
                    </TextField>
                    {baseConfigForm.category_id && categories.find(c => c.id === baseConfigForm.category_id) && (
                      <Box mt={1} p={1.5} sx={{ bgcolor: 'primary.50', borderRadius: 1, border: '1px solid', borderColor: 'primary.200' }}>
                        <Typography variant="caption" color="text.secondary">Valor hora CCT</Typography>
                        <Typography variant="body2" fontWeight={700} color="primary.main">
                          ${Number(categories.find(c => c.id === baseConfigForm.category_id)!.guild_hourly_rate).toLocaleString('es-AR', { minimumFractionDigits: 2 })} / hora
                        </Typography>
                      </Box>
                    )}
                  </Box>
              </Stack>
            </DialogContent>
            <DialogActions>
              <Button onClick={() => setBaseConfigDialogOpen(false)}>Cancelar</Button>
              <Button variant="contained" onClick={async () => {
                try {
                  await EmployeeService.update(employeeId, {
                    pay_type: baseConfigForm.pay_type,
                    hourly_rate: baseConfigForm.pay_type === 'hourly' ? baseConfigForm.hourly_rate : 0,
                    monthly_salary: isFixedSalaryPayType(baseConfigForm.pay_type) ? baseConfigForm.monthly_salary : 0,
                    category_id: baseConfigForm.category_id,
                  });
                  setSuccess('Configuración salarial base actualizada');
                  setBaseConfigDialogOpen(false);
                  loadData(); // reload employee
                } catch (err) {
                  setError(err instanceof Error ? err.message : 'Error al guardar');
                }
              }}>Guardar Configuración</Button>
            </DialogActions>
          </AppDialog>

        </Box>
      )}

      {/* Tab 5 — EPP */}
      {tabValue === 6 && canReadTerminations && (
        <EmployeeTerminationPanel
          employee={employee}
          terminations={terminations}
          canWrite={canWriteTerminations}
          canConfirm={canConfirmTerminations}
          canSeeAmounts={canSeeSalaries}
          onChanged={refreshAfterTermination}
          onError={setError}
          onSuccess={setSuccess}
        />
      )}

      <TerminationFormDialog
        open={terminationDialogOpen}
        employee={employee}
        canSeeAmounts={canSeeSalaries}
        onClose={() => setTerminationDialogOpen(false)}
        onSaved={async () => {
          setTerminationDialogOpen(false);
          setSuccess('Egreso cargado como borrador.');
          await refreshAfterTermination();
          setTabValue(6);
        }}
        onError={setError}
      />

      {tabValue === 5 && (
        <Box>
          {loadingEpp ? (
            <Box display="flex" justifyContent="center" py={6}><GearSpinner /></Box>
          ) : (
            <Stack spacing={2}>
              <Box display="flex" justifyContent="flex-end">
                <Button
                  variant="contained"
                  startIcon={<CheckroomIcon />}
                  onClick={() => router.push(`/dashboard/safety-equipment?employee_id=${employeeId}`)}
                >
                  Registrar Entrega
                </Button>
              </Box>
              <EppDeliveriesList deliveries={eppDeliveries} variant="compact" emptyMessage="No hay entregas de EPP registradas" />
            </Stack>
          )}
        </Box>
      )}

      {/* Upload/Edit Dialog */}
      <AppDialog open={uploadDialog} onClose={() => setUploadDialog(false)} maxWidth="sm" fullWidth>
        <DialogTitle>{editingDoc ? 'Editar Documento' : 'Registrar Documento / Vencimiento'}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <TextField label="Título *" fullWidth value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Ej: Licencia de Conducir, Examen Médico..." />
            
            {!editingDoc && (
              <DocumentCategorySelect
                appliesTo="employee"
                label="Categoría de Documento"
                categories={docCategories}
                value={selectedCategoryId ? Number(selectedCategoryId) : null}
                onChange={(cat) => {
                  setSelectedCategoryId(cat ? String(cat.id) : '');
                  // Reset plant if the new category is not plant-specific
                  if (!cat?.is_plant_specific) setSelectedPlantId('');
                }}
                onCategoriesChanged={reloadDocCategories}
                helperText="Opcional. Clasificar para el sistema de habilitaciones."
              />
            )}

            {!editingDoc && selectedCategoryId && docCategories.find(c => c.id === Number(selectedCategoryId))?.is_plant_specific && (
              <TextField label="Planta Destino" select fullWidth value={selectedPlantId}
                onChange={(e) => setSelectedPlantId(e.target.value)}
                SelectProps={{ native: true }} InputLabelProps={{ shrink: true }}
                helperText="Este documento aplica a una planta específica."
                size="small"
              >
                <option value="">— Seleccionar planta —</option>
                {allPlants.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
              </TextField>
            )}

            <FormControlLabel
              control={<Switch checked={hasExpiration} onChange={(e) => setHasExpiration(e.target.checked)} />}
              label="Este documento tiene fecha de vencimiento"
            />
            {hasExpiration && (
              <FormControlLabel
                control={<Switch checked={isRenewable} onChange={(e) => setIsRenewable(e.target.checked)} />}
                label="Este documento se renueva (ej: licencia, seguro)"
                sx={{ ml: 2, mt: -1 }}
              />
            )}

            {hasExpiration && (
              <Box display="flex" gap={2}>
                <DateField 
                  label="Fecha de Vencimiento *" 
                  fullWidth 
                  value={form.expiration_date} 
                  onChange={(val) => setForm({ ...form, expiration_date: val })}
                  InputLabelProps={{ shrink: true }} 
                />
                <TextField 
                  label="Avisar días antes" 
                  type="number" 
                  fullWidth 
                  value={form.notify_days_before} 
                  onChange={(e) => setForm({ ...form, notify_days_before: Number(e.target.value) })}
                />
              </Box>
            )}

            <TextField label="Notas adicionales" fullWidth multiline rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />

            <Box>
              <Typography variant="subtitle2" gutterBottom>Archivo adjunto (Opcional)</Typography>
              <Button variant="outlined" component="label" fullWidth>
                {file ? file.name : "Seleccionar Archivo"}
                <input type="file" hidden accept="image/*,.pdf" onChange={(e) => setFile(e.target.files?.[0] || null)} />
              </Button>
            </Box>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setUploadDialog(false)}>Cancelar</Button>
          <Button onClick={handleUploadSubmit} variant="contained" disabled={!form.title || (hasExpiration && !form.expiration_date)}>Guardar</Button>
        </DialogActions>
      </AppDialog>

      {/* Renew Dialog */}
      <AppDialog open={renewDialog} onClose={() => setRenewDialog(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Renovar Documento</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <Typography variant="body2" color="text.secondary">Estás renovando: <strong>{editingDoc?.title}</strong></Typography>
            <Box display="flex" gap={2}>
              <DateField 
                label="Nueva Fecha de Vencimiento *" 
                fullWidth 
                value={form.expiration_date} 
                onChange={(val) => setForm({ ...form, expiration_date: val })}
                InputLabelProps={{ shrink: true }} 
              />
              <TextField 
                label="Avisar días antes" 
                type="number" 
                fullWidth 
                value={form.notify_days_before} 
                onChange={(e) => setForm({ ...form, notify_days_before: Number(e.target.value) })}
              />
            </Box>
            <Box>
              <Typography variant="subtitle2" gutterBottom>Nuevo archivo adjunto *</Typography>
              <Button variant="outlined" component="label" fullWidth color={file ? 'success' : 'primary'}>
                {file ? file.name : "Seleccionar Archivo (Requerido)"}
                <input type="file" hidden accept="image/*,.pdf" onChange={(e) => setFile(e.target.files?.[0] || null)} />
              </Button>
            </Box>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setRenewDialog(false)}>Cancelar</Button>
          <Button onClick={handleRenewSubmit} variant="contained" disabled={!form.expiration_date || !file}>Renovar</Button>
        </DialogActions>
      </AppDialog>

      {/* Resolve Dialog */}
      <AppDialog open={resolveDialog} onClose={() => setResolveDialog(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Pagar / Resolver Documento</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <Typography variant="body2" color="text.secondary">Estás marcando como resuelto: <strong>{editingDoc?.title}</strong></Typography>
            <Box>
              <Typography variant="subtitle2" gutterBottom>Comprobante de Pago *</Typography>
              <Button variant="outlined" component="label" fullWidth color={file ? 'success' : 'primary'}>
                {file ? file.name : "Seleccionar Archivo (Requerido)"}
                <input type="file" hidden accept="image/*,.pdf" onChange={(e) => setFile(e.target.files?.[0] || null)} />
              </Button>
            </Box>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setResolveDialog(false)}>Cancelar</Button>
          <Button onClick={handleResolveSubmit} variant="contained" color="success" disabled={!file}>Marcar Resuelto</Button>
        </DialogActions>
      </AppDialog>

      {/* History Dialog */}
      <AppDialog open={historyDialog} onClose={() => setHistoryDialog(false)} maxWidth="md" fullWidth>
        <DialogTitle>Historial de Renovaciones</DialogTitle>
        <DialogContent>
          {loadingHistory ? (
             <Box display="flex" justifyContent="center" py={4}><GearSpinner /></Box>
          ) : (
            <TableContainer>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Versión</TableCell>
                    <TableCell>Vencimiento</TableCell>
                    <TableCell>Estado</TableCell>
                    <TableCell>Resuelto El</TableCell>
                    <TableCell>Archivo</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {historyDocs.map((doc, index) => {
                    const statusCfg = STATUS_CONFIG[doc.computed_status] || STATUS_CONFIG.permanent;
                    return (
                      <TableRow key={doc.id}>
                        <TableCell>{index === 0 ? 'Actual' : `Anterior ${index}`}</TableCell>
                        <TableCell>{doc.expiration_date ? new Date(doc.expiration_date + 'T00:00:00').toLocaleDateString('es-AR') : '—'}</TableCell>
                        <TableCell>
                           <Chip 
                              icon={statusCfg.icon} 
                              label={statusCfg.label} 
                              color={statusCfg.color as "default" | "primary" | "secondary" | "error" | "info" | "success" | "warning"} 
                              size="small" 
                            />
                        </TableCell>
                        <TableCell>
                          {doc.alert_status === 'resolved' && doc.resolved_at 
                            ? new Date(doc.resolved_at).toLocaleDateString('es-AR') 
                            : '—'}
                        </TableCell>
                        <TableCell>
                          {doc.file_url && (
                             <Tooltip title="Ver">
                               <IconButton size="small" color="info" onClick={() => openFile(doc.file_url, doc.file_name || doc.title)}>
                                 <VisibilityIcon fontSize="small" />
                               </IconButton>
                             </Tooltip>
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setHistoryDialog(false)}>Cerrar</Button>
        </DialogActions>
      </AppDialog>

      <InviteEmployeeDialog
        employee={employee}
        open={inviteDialogOpen}
        onClose={() => setInviteDialogOpen(false)}
        onSent={handleInviteSent}
        onError={(message) => setError(message)}
      />
    </Box>
  );
}
