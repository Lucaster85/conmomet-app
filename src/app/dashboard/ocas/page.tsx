'use client';
import React, { useState, useEffect, useCallback, useRef } from 'react';
import NextLink from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  Box,
  Typography,
  Button,
  Paper,
  Tabs,
  Tab,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  Tooltip,
  Link as MuiLink,
  TextField,
  Stack,
  Grid,
  Divider,
  Chip,
  Checkbox,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  IconButton,
  DialogTitle,
  DialogContent,
  DialogActions,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Card,
  CardContent,
  Alert,
  useTheme,
  useMediaQuery,
  FormControlLabel,
  Autocomplete,
  ToggleButton,
  ToggleButtonGroup,
} from '@mui/material';
import { useFileViewer } from '@/components/common/FileViewer';
import AppDialog from '@/components/common/AppDialog';
import { FilterSelect, FilterSwitch } from '@/components/common/ListFilters';
import {
  ExpandMoreOutlined as ExpandMoreIcon,
  AddOutlined as AddIcon,
  RefreshOutlined as RefreshIcon,
  PrintOutlined as PrintIcon,
  CheckCircleOutlined as ApproveIcon,
  CancelOutlined as RejectIcon,
  SendOutlined as PresentIcon,
  AutorenewOutlined as CorrectIcon,
  DeleteOutlined as RemoveIcon,
  CloudUploadOutlined as UploadIcon,
  HelpOutlineOutlined as HelpIcon,
  ChevronRightOutlined as ChevronRightIcon,
  CloseOutlined as CloseIcon,
  VisibilityOutlined as VisibilityIcon,
  BlockOutlined as AnnulIcon,
  EditOutlined as EditIcon,
  FileDownloadOutlined as FileDownloadIcon,
  ReceiptLongOutlined as TitleIcon,
} from '@mui/icons-material';
import {
  Oca,
  OcaService,
  TimeEntry,
  Client,
  ClientService,
  Employee,
  EmployeeService,
  Vehicle,
  VehicleService,
  OcaLine,
  Project,
  ProjectService,
  ClientSupervisor,
  ClientSupervisorService,
  OcaClientRateService,
  OcaClientRateHistoryEntry,
  Material,
  MaterialService,
  MaterialUnit,
  MaterialUnitService,
} from '../../../utils/api';
import { formatProjectOptionLabel } from '../../../utils/projectCode';
import FeedbackModal from '../../../components/FeedbackModal';
import GearSpinner from '../../../components/GearSpinner';
import CurrencyInput from '../../../components/CurrencyInput';
import { useAuth, userHasPermission } from '../../../utils/auth';
import ClientContactSelect from '../../../components/clients/ClientContactSelect';
import { EnvironmentPrintNotice } from '../../../components/layout/EnvironmentBadge';
import { useAppEnvironment } from '../../../components/EnvironmentProvider';

const STATUS_COLORS: Record<Oca['status'], 'warning' | 'info' | 'success' | 'error' | 'default'> = {
  pendiente: 'warning',
  presentado: 'info',
  aprobado: 'success',
  rechazado: 'error',
  anulado: 'default',
};

const STATUS_LABELS: Record<Oca['status'], string> = {
  pendiente: 'Pendiente',
  presentado: 'Presentado',
  aprobado: 'Aprobado',
  rechazado: 'Rechazado',
  anulado: 'Anulado',
};

export default function OcasPage() {
  const { appName, legalName } = useAppEnvironment();
  const { openFile } = useFileViewer();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const { user } = useAuth();
  const searchParams = useSearchParams();
  type BudgetFilter = 'all' | 'pendiente' | 'presentado' | 'aprobado';
  const [budgetFilter, setBudgetFilter] = useState<BudgetFilter>(
    (searchParams.get('budget_filter') as BudgetFilter) || 'all'
  );
  const permissions: string[] = Array.isArray((user as unknown as Record<string, unknown>)?.permissions)
    ? ((user as unknown as Record<string, unknown>).permissions as string[])
    : [];
  const canSetOcaPrice = permissions.includes('admin_granted') || permissions.includes('budget_prices_read');
  // El nombre del proyecto en el resumen de las OCAs de grúa es un link al detalle del proyecto,
  // solo si el rol puede verlo — si no, queda como texto (evita mandarlo a una pantalla sin permiso).
  const canSeeProjects = userHasPermission(user, 'projects_read');

  // Tab State: 0 = Horas Hombre (man_hours), 1 = Horas Grúa (crane_hours)
  const [tabValue, setTabValue] = useState(searchParams.get('type') === 'crane_hours' ? 1 : 0);
  const typeKey: Oca['type'] = tabValue === 0 ? 'man_hours' : 'crane_hours';

  const [ocas, setOcas] = useState<Oca[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [confirmModal, setConfirmModal] = useState<{ message: string; action: () => void } | null>(null);

  // Filters State
  const [filterClient, setFilterClient] = useState<number | ''>('');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [showAnuladas, setShowAnuladas] = useState(false);
  // Supervisor del listado: depende del cliente elegido (sin cliente queda deshabilitado). Distinto
  // de filterSupervisorId, que es el filtro de horas pendientes del diálogo "Generar Remito / OCA".
  const [filterListSupervisorId, setFilterListSupervisorId] = useState<number | ''>('');
  const [listSupervisors, setListSupervisors] = useState<ClientSupervisor[]>([]);

  // Creation State
  const [openCreateDialog, setOpenCreateDialog] = useState(false);
  const [createClientId, setCreateClientId] = useState<number | ''>('');
  const [filterSupervisorId, setFilterSupervisorId] = useState<number | ''>('');
  const [filterProjectId, setFilterProjectId] = useState<number | ''>('');
  const [filterDateFrom, setFilterDateFrom] = useState('');
  const [filterDateTo, setFilterDateTo] = useState('');
  const [pendingEntries, setPendingEntries] = useState<TimeEntry[]>([]);
  const [clientProjects, setClientProjects] = useState<Project[]>([]);
  const [clientSupervisors, setClientSupervisors] = useState<ClientSupervisor[]>([]);
  const [loadingPending, setLoadingPending] = useState(false);
  const [selectedEntryIds, setSelectedEntryIds] = useState<number[]>([]);
  const [notes, setNotes] = useState('');

  // Dialog Action States
  const [rejectDialog, setRejectDialog] = useState<{ open: boolean; ocaId: number | null; kind: 'remito' | 'presupuesto' }>({ open: false, ocaId: null, kind: 'remito' });
  const [rejectionReason, setRejectionReason] = useState('');
  const [approveDialog, setApproveDialog] = useState<{ open: boolean; ocaId: number | null; ocaType: Oca['type'] | null }>({ open: false, ocaId: null, ocaType: null });
  const [signedFile, setSignedFile] = useState<File | null>(null);
  const [approveRequiresBudget, setApproveRequiresBudget] = useState(false);
  const [annulDialog, setAnnulDialog] = useState<{ open: boolean; ocaId: number | null }>({ open: false, ocaId: null });
  const [annulReason, setAnnulReason] = useState('');

  // Expanded Accordion state
  const [expandedOcaId, setExpandedOcaId] = useState<number | null>(null);

  // Line modification state
  const [modifiedLines, setModifiedLines] = useState<Record<number, string>>({}); // lineId -> task description
  const [savingLines, setSavingLines] = useState(false);

  // Add more entries to existing pending OCA dialog state
  const [openAddEntriesDialog, setOpenAddEntriesDialog] = useState(false);
  const [addEntriesOca, setAddEntriesOca] = useState<Oca | null>(null);

  // Print State
  const [printOca, setPrintOca] = useState<Oca | null>(null);
  const [printBudgetOca, setPrintBudgetOca] = useState<Oca | null>(null);

  // Valor de referencia de la hora (presupuesto de horas hombre) — dialog state
  type VehicleRateRow = { vehicle_id: number; label: string; hourly_rate: string };
  const [rateDialog, setRateDialog] = useState<{ open: boolean; oca: Oca | null; hourly_rate: string; vehicleRates: VehicleRateRow[] }>({ open: false, oca: null, hourly_rate: '', vehicleRates: [] });
  // Precio general de los materiales de la OCA, con margen en % o en monto (FLOWS.md §99) — dialog state
  type MaterialsPriceDialog = { open: boolean; oca: Oca | null; cost: string; marginType: 'percent' | 'amount'; marginValue: string };
  const closedMaterialsDialog: MaterialsPriceDialog = { open: false, oca: null, cost: '', marginType: 'percent', marginValue: '0' };
  const [materialsDialog, setMaterialsDialog] = useState<MaterialsPriceDialog>(closedMaterialsDialog);
  const [rateHistoryDialog, setRateHistoryDialog] = useState<{ open: boolean; entries: OcaClientRateHistoryEntry[] }>({ open: false, entries: [] });

  // Aprobación del presupuesto por administración del cliente
  const [approveBudgetDialog, setApproveBudgetDialog] = useState<{ open: boolean; oca: Oca | null; supervisors: ClientSupervisor[]; approvedBySupervisorId: number | '' }>(
    { open: false, oca: null, supervisors: [], approvedBySupervisorId: '' }
  );
  // Alta rápida de contacto de administración (ClientSupervisor type='administracion') al
  // aprobar el presupuesto: ClientContactSelect abre este mini-diálogo, que pide nombre y apellido.
  const [adminContactQuickAdd, setAdminContactQuickAdd] = useState<{ open: boolean; name: string; lastname: string; email: string; phone: string }>(
    { open: false, name: '', lastname: '', email: '', phone: '' }
  );

  const [employees, setEmployees] = useState<Employee[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);

  // Manual Line Dialog State (also reused for editing existing lines, see editingLineId)
  const [openManualLineDialog, setOpenManualLineDialog] = useState(false);
  const [manualLineOca, setManualLineOca] = useState<Oca | null>(null);
  const [editingLineId, setEditingLineId] = useState<number | null>(null);
  const [manualEmployeeId, setManualEmployeeId] = useState<number | ''>('');
  const [manualVehicleId, setManualVehicleId] = useState<number | ''>('');
  const [manualDate, setManualDate] = useState(new Date().toISOString().split('T')[0]);
  const [manualCheckIn, setManualCheckIn] = useState('08:00');
  const [manualCheckOut, setManualCheckOut] = useState('17:00');
  const [manualRegularHours, setManualRegularHours] = useState<number>(9);
  const [manualOvertime50, setManualOvertime50] = useState<number>(0);
  const [manualOvertime100, setManualOvertime100] = useState<number>(0);
  const [manualTask, setManualTask] = useState('');
  const [manualNotes, setManualNotes] = useState('');
  const [manualProjectId, setManualProjectId] = useState<number | ''>('');
  const [supervisorProjects, setSupervisorProjects] = useState<Project[]>([]);

  // Materiales cargados a una OCA de horas hombre — sin precio, se imprimen como sección
  // aparte al final de "Imprimir Remito" (ver print). Catálogo compartido con Presupuestos,
  // pero acá la línea es solo material + cantidad, nunca se vincula a costo/margen.
  const [materials, setMaterials] = useState<Material[]>([]);
  const [materialUnits, setMaterialUnits] = useState<MaterialUnit[]>([]);
  const [materialDialog, setMaterialDialog] = useState<{
    open: boolean;
    oca: Oca | null;
    material: Material | null;
    description: string;
    quantity: number | '';
    materialUnitId: number | '';
    notes: string;
  }>({ open: false, oca: null, material: null, description: '', quantity: '', materialUnitId: '', notes: '' });

  useEffect(() => {
    if (manualCheckIn && manualCheckOut) {
      const [inH, inM] = manualCheckIn.split(':').map(Number);
      const [outH, outM] = manualCheckOut.split(':').map(Number);
      const diff = (outH * 60 + outM) - (inH * 60 + inM);
      if (diff > 0) {
        setManualRegularHours(Math.round((diff / 60) * 100) / 100);
      } else {
        setManualRegularHours(0);
      }
    }
  }, [manualCheckIn, manualCheckOut]);

  // Catálogos de la página (clientes, empleados, vehículos, materiales): no dependen de los
  // filtros del listado, así que no se vuelven a pedir cada vez que cambia un filtro.
  const loadCatalogs = useCallback(async () => {
    try {
      const [clis, emps, vehs, mats, matUnits] = await Promise.all([
        ClientService.getAll({ is_active: true }),
        EmployeeService.getAll('active'),
        VehicleService.getAll({ is_active: true }),
        // Los materiales solo aplican a OCAs de horas hombre — no hace falta pedirlos en la
        // pestaña de grúa.
        typeKey === 'man_hours' ? MaterialService.getAll({ is_active: true }) : Promise.resolve([]),
        typeKey === 'man_hours' ? MaterialUnitService.getAll(true) : Promise.resolve([]),
      ]);
      setClients(clis);
      setEmployees(emps);
      setVehicles(vehs);
      setMaterials(mats);
      setMaterialUnits(matUnits);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al cargar los datos de la página');
    }
  }, [typeKey]);

  useEffect(() => {
    loadCatalogs();
  }, [loadCatalogs]);

  // Listado de OCAs: cliente y supervisor van como filtros server-side (GET /ocas ya los
  // soporta). El contador descarta respuestas viejas si el usuario cambia filtros rápido.
  const ocasRequestRef = useRef(0);
  const loadData = useCallback(async () => {
    const requestId = ++ocasRequestRef.current;
    try {
      setLoading(true);
      setError('');
      const list = await OcaService.getAll({
        type: typeKey,
        include_anuladas: showAnuladas,
        client_id: filterClient || undefined,
        supervisor_id: filterListSupervisorId || undefined,
      });
      if (requestId !== ocasRequestRef.current) return;
      setOcas(list);
    } catch (err) {
      if (requestId !== ocasRequestRef.current) return;
      setError(err instanceof Error ? err.message : 'Error al cargar los remitos / OCAs');
    } finally {
      if (requestId === ocasRequestRef.current) setLoading(false);
    }
  }, [typeKey, showAnuladas, filterClient, filterListSupervisorId]);

  // Supervisores (de obra) del cliente elegido en el filtro del listado. Trae también los
  // inactivos: una OCA vieja puede tener un supervisor que ya no está activo.
  useEffect(() => {
    if (!filterClient) {
      setListSupervisors([]);
      return;
    }
    let cancelled = false;
    ClientSupervisorService.getAll(filterClient, 'obra')
      .then((list) => { if (!cancelled) setListSupervisors(Array.isArray(list) ? list : []); })
      .catch((err) => {
        console.error('Error fetching supervisors for filter:', err);
        if (!cancelled) setListSupervisors([]);
      });
    return () => { cancelled = true; };
  }, [filterClient]);

  useEffect(() => {
    loadData();
    setExpandedOcaId(null);
    setModifiedLines({});
  }, [loadData]);

  // Load pending time entries for OCA generation
  const handleClientChangeForCreate = async (clientId: number | '') => {
    setCreateClientId(clientId);
    setSelectedEntryIds([]);
    setFilterSupervisorId('');
    setFilterProjectId('');
    setFilterDateFrom('');
    setFilterDateTo('');
    setClientProjects([]);
    setClientSupervisors([]);
    if (!clientId) {
      setPendingEntries([]);
      return;
    }

    try {
      setLoadingPending(true);
      setError('');
      if (typeKey === 'crane_hours') {
        const [entries, projectsList, supervisorsList] = await Promise.all([
          OcaService.getPendingEntries(clientId, typeKey).catch((err) => {
            console.error('Error fetching pending entries:', err);
            return [];
          }),
          ProjectService.getAll({ client_id: clientId }).catch((err) => {
            console.error('Error fetching projects:', err);
            return [];
          }),
          ClientSupervisorService.getAll(clientId, 'obra').catch((err) => {
            console.error('Error fetching supervisors:', err);
            return [];
          })
        ]);
        setPendingEntries(entries);
        setClientProjects(projectsList);
        setClientSupervisors(supervisorsList);
      } else {
        const entries = await OcaService.getPendingEntries(clientId, typeKey);
        setPendingEntries(entries);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al cargar datos del cliente');
      setPendingEntries([]);
      setClientProjects([]);
      setClientSupervisors([]);
    } finally {
      setLoadingPending(false);
    }
  };

  const handleSelectEntry = (id: number) => {
    setSelectedEntryIds(prev =>
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    );
  };

  const visibleEntries = pendingEntries.filter(entry => {
    const matchesDate = (filterDateFrom === '' || entry.date >= filterDateFrom) && (filterDateTo === '' || entry.date <= filterDateTo);
    if (!matchesDate) return false;
    if (typeKey === 'man_hours') {
      if (filterSupervisorId !== '') {
        return entry.supervisor_id === filterSupervisorId;
      }
    } else if (typeKey === 'crane_hours') {
      const matchesSupervisor = filterSupervisorId === '' || entry.supervisor_id === filterSupervisorId;
      const matchesProject = filterProjectId === '' || entry.project_id === filterProjectId;
      return matchesSupervisor && matchesProject;
    }
    return true;
  });

  const allVisibleSelected = visibleEntries.length > 0 && visibleEntries.every(e => selectedEntryIds.includes(e.id));

  const handleSelectAllEntries = () => {
    if (allVisibleSelected) {
      const visibleIds = visibleEntries.map(e => e.id);
      setSelectedEntryIds(prev => prev.filter(id => !visibleIds.includes(id)));
    } else {
      const visibleIds = visibleEntries.map(e => e.id);
      setSelectedEntryIds(prev => Array.from(new Set([...prev, ...visibleIds])));
    }
  };

  const handleCreateOca = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!createClientId) {
      setError('Debe seleccionar un cliente');
      return;
    }

    const hasEntries = selectedEntryIds.length > 0;
    if (!hasEntries) {
      if (typeKey === 'man_hours') {
        setError('Debe seleccionar al menos un registro de horas');
        return;
      }
    }

    // Dynamic Grouping Constraints check
    if (hasEntries) {
      const selectedEntries = pendingEntries.filter(e => selectedEntryIds.includes(e.id));
      if (typeKey === 'man_hours') {
        // Group by supervisor constraint (no mixed supervisors)
        const supervisorIds = selectedEntries.map(e => e.supervisor_id);
        const uniqueSupervisors = Array.from(new Set(supervisorIds));
        if (uniqueSupervisors.length > 1) {
          setError('Las OCAs de Horas Hombre deben agruparse por un único Supervisor. Hay varios seleccionados.');
          return;
        }
        if (uniqueSupervisors[0] === undefined || uniqueSupervisors[0] === null) {
          setError('Los registros seleccionados deben tener un supervisor asignado.');
          return;
        }
      } else {
        // Group by project constraint (no mixed projects)
        const projectIds = selectedEntries.map(e => e.project_id);
        const uniqueProjects = Array.from(new Set(projectIds));
        if (uniqueProjects.length > 1) {
          setError('Las OCAs de Grúas deben agruparse por un único Proyecto. Hay varios seleccionados.');
          return;
        }
      }
    }

    try {
      setError('');
      setSuccess('');
      const newOca = await OcaService.create({
        type: typeKey,
        client_id: Number(createClientId),
        time_entry_ids: selectedEntryIds,
        notes: notes.trim() || undefined,
        project_id: filterProjectId ? Number(filterProjectId) : undefined,
        supervisor_id: filterSupervisorId ? Number(filterSupervisorId) : undefined,
      });
      setSuccess(`Remito / OCA ${newOca.number} generado correctamente`);
      setOpenCreateDialog(false);
      setCreateClientId('');
      setSelectedEntryIds([]);
      setFilterSupervisorId('');
      setFilterProjectId('');
      setClientProjects([]);
      setClientSupervisors([]);
      setNotes('');
      loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al generar la OCA');
    }
  };

  // Billing states flows
  const handlePresent = (id: number) => {
    setConfirmModal({
      message: '¿Confirmar que presentará este remito al supervisor/cliente?',
      action: async () => {
        try {
          setError('');
          setSuccess('');
          await OcaService.present(id);
          setSuccess('Remito marcado como Presentado');
          loadData();
        } catch (err) {
          setError(err instanceof Error ? err.message : 'Error al presentar el remito');
        }
      }
    });
  };

  const handleOpenReject = (id: number, kind: 'remito' | 'presupuesto' = 'remito') => {
    setRejectionReason('');
    setRejectDialog({ open: true, ocaId: id, kind });
  };

  const handleReject = async () => {
    if (!rejectDialog.ocaId || !rejectionReason.trim()) {
      setError('Debe ingresar un motivo de rechazo');
      return;
    }
    try {
      setError('');
      setSuccess('');
      await OcaService.reject(rejectDialog.ocaId, rejectionReason.trim());
      setSuccess(rejectDialog.kind === 'presupuesto' ? 'Presupuesto rechazado — OCA reabierta para corrección' : 'Remito rechazado correctamente');
      setRejectDialog({ open: false, ocaId: null, kind: 'remito' });
      loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al rechazar');
    }
  };

  const handleOpenApprove = (oca: Oca) => {
    setSignedFile(null);
    setApproveRequiresBudget(false);
    setApproveDialog({ open: true, ocaId: oca.id, ocaType: oca.type });
  };

  const handleApprove = async () => {
    if (!approveDialog.ocaId) return;
    try {
      setError('');
      setSuccess('');
      const requiresBudget = approveRequiresBudget;
      await OcaService.approve(approveDialog.ocaId, signedFile || undefined, requiresBudget);
      setSuccess('Remito aprobado y cerrado correctamente');
      setApproveDialog({ open: false, ocaId: null, ocaType: null });
      loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al aprobar el remito');
    }
  };

  const handleToggleRequiresBudget = async (oca: Oca) => {
    try {
      await OcaService.setRequiresBudget(oca.id, !oca.requires_budget);
      loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al actualizar si requiere presupuesto');
    }
  };

  const handleOpenAnnul = (id: number) => {
    setAnnulReason('');
    setAnnulDialog({ open: true, ocaId: id });
  };

  const handleAnnul = async () => {
    if (!annulDialog.ocaId) return;
    try {
      setError('');
      setSuccess('');
      await OcaService.annul(annulDialog.ocaId, annulReason.trim() || undefined);
      setSuccess('Remito anulado correctamente');
      setAnnulDialog({ open: false, ocaId: null });
      loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al anular el remito');
    }
  };

  const handleCorrect = (id: number) => {
    setConfirmModal({
      message: '¿Generar un duplicado editable corregido para este remito rechazado?\nSe liberarán las horas del original y el nuevo quedará en estado Pendiente.',
      action: async () => {
        try {
          setError('');
          setSuccess('');
          const corrected = await OcaService.correct(id);
          setSuccess(`Nuevo remito duplicado editable generado: ${corrected.number}`);
          loadData();
        } catch (err) {
          setError(err instanceof Error ? err.message : 'Error al corregir el remito');
        }
      }
    });
  };

  // Line editing
  const handleLineTaskChange = (lineId: number, value: string) => {
    setModifiedLines(prev => ({ ...prev, [lineId]: value }));
  };

  const handleSaveLines = async (ocaId: number) => {
    const oca = ocas.find(o => o.id === ocaId);
    if (!oca || !oca.lines) return;

    // Filter lines that have actual changes
    const linesToUpdate = oca.lines
      .filter(l => modifiedLines[l.id] !== undefined && modifiedLines[l.id] !== l.task)
      .map(l => ({ id: l.id, task: modifiedLines[l.id] }));

    if (linesToUpdate.length === 0) {
      setModifiedLines({});
      return;
    }

    try {
      setSavingLines(true);
      setError('');
      setSuccess('');
      await OcaService.updateLines(ocaId, linesToUpdate);
      setSuccess('Líneas actualizadas correctamente');
      setModifiedLines({});
      loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al actualizar líneas');
    } finally {
      setSavingLines(false);
    }
  };

  // Remove line from pending OCA (handles both manual and real entries)
  const handleRemoveLine = (ocaId: number, lineId: number) => {
    setConfirmModal({
      message: '¿Seguro que desea remover este registro de horas del remito?',
      action: async () => {
        try {
          setError('');
          setSuccess('');
          await OcaService.removeLine(ocaId, lineId);
          setSuccess('Registro de horas removido del remito');
          loadData();
        } catch (err) {
          setError(err instanceof Error ? err.message : 'Error al remover registro');
        }
      }
    });
  };

  // Materiales cargados a la OCA (solo horas hombre, sin precio) — ver OcaMaterialItem.
  const handleOpenAddMaterial = (oca: Oca) => {
    setMaterialDialog({ open: true, oca, material: null, description: '', quantity: '', materialUnitId: '', notes: '' });
  };

  const handleCloseMaterialDialog = () => {
    setMaterialDialog({ open: false, oca: null, material: null, description: '', quantity: '', materialUnitId: '', notes: '' });
  };

  const handleMaterialCatalogSelect = (material: Material | null) => {
    setMaterialDialog(prev => ({
      ...prev,
      material,
      description: material ? material.description : prev.description,
      materialUnitId: material ? material.material_unit_id : prev.materialUnitId,
    }));
  };

  const handleSubmitMaterial = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!materialDialog.oca) return;
    if (!materialDialog.description.trim() || !materialDialog.quantity || !materialDialog.materialUnitId) {
      setError('Descripción, cantidad y unidad son obligatorios');
      return;
    }

    try {
      setError('');
      setSuccess('');
      await OcaService.addMaterialItem(materialDialog.oca.id, {
        material_id: materialDialog.material?.id ?? null,
        description: materialDialog.description.trim(),
        quantity: Number(materialDialog.quantity),
        material_unit_id: Number(materialDialog.materialUnitId),
        notes: materialDialog.notes.trim() || undefined,
      });
      setSuccess('Material agregado al remito');
      handleCloseMaterialDialog();
      loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al agregar el material');
    }
  };

  const handleRemoveMaterialItem = (ocaId: number, itemId: number) => {
    setConfirmModal({
      message: '¿Seguro que desea quitar este material del remito?',
      action: async () => {
        try {
          setError('');
          setSuccess('');
          await OcaService.removeMaterialItem(ocaId, itemId);
          setSuccess('Material quitado del remito');
          loadData();
        } catch (err) {
          setError(err instanceof Error ? err.message : 'Error al quitar el material');
        }
      }
    });
  };

  const handleOpenAddManualLine = async (oca: Oca) => {
    setManualLineOca(oca);
    setEditingLineId(null);
    setManualEmployeeId('');
    setManualVehicleId('');
    setManualDate(new Date().toISOString().split('T')[0]);
    setManualCheckIn('08:00');
    setManualCheckOut('17:00');
    setManualRegularHours(9);
    setManualOvertime50(0);
    setManualOvertime100(0);
    setManualTask('');
    setManualNotes('');
    setManualProjectId('');
    setSupervisorProjects([]);

    try {
      const allProjects = await ProjectService.getAll({ client_id: oca.client_id });
      if (oca.type === 'man_hours') {
        const filteredProjects = allProjects.filter(p =>
          p.supervisors?.some(s => s.id === oca.supervisor_id)
        );
        setSupervisorProjects(filteredProjects);
      } else {
        setSupervisorProjects(allProjects);
      }
    } catch (err) {
      console.error('Error al cargar proyectos:', err);
      setError('Error al cargar proyectos');
    }

    setOpenManualLineDialog(true);
  };

  // Edita una línea existente (con o sin TimeEntry real detrás): reutiliza el mismo
  // formulario de carga manual, precargado, y al guardar reemplaza la línea (ver replaceLine).
  const handleOpenEditLine = async (oca: Oca, line: OcaLine) => {
    setManualLineOca(oca);
    setEditingLineId(line.id);
    setManualEmployeeId(line.employee_id ?? '');
    setManualVehicleId(line.vehicle_id ?? '');
    setManualDate(line.date);
    setManualCheckIn(line.check_in ? line.check_in.substring(0, 5) : '08:00');
    setManualCheckOut(line.check_out ? line.check_out.substring(0, 5) : '17:00');
    setManualRegularHours(Number(line.regular_hours || 0));
    setManualOvertime50(Number(line.overtime_50_hours || 0));
    setManualOvertime100(Number(line.overtime_100_hours || 0));
    setManualTask(line.task || '');
    setManualNotes(line.notes || '');
    setManualProjectId(line.project_id ?? '');
    setSupervisorProjects([]);

    try {
      const allProjects = await ProjectService.getAll({ client_id: oca.client_id });
      if (oca.type === 'man_hours') {
        const filteredProjects = allProjects.filter(p =>
          p.supervisors?.some(s => s.id === oca.supervisor_id)
        );
        setSupervisorProjects(filteredProjects);
      } else {
        setSupervisorProjects(allProjects);
      }
    } catch (err) {
      console.error('Error al cargar proyectos:', err);
      setError('Error al cargar proyectos');
    }

    setOpenManualLineDialog(true);
  };

  const handleManualLineSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualLineOca) return;

    try {
      setError('');
      setSuccess('');

      const payload: Partial<OcaLine> = {
        employee_id: manualEmployeeId ? Number(manualEmployeeId) : undefined,
        project_id: manualProjectId ? Number(manualProjectId) : undefined,
        vehicle_id: manualVehicleId ? Number(manualVehicleId) : undefined,
        date: manualDate,
        check_in: manualLineOca.type === 'man_hours' ? manualCheckIn : undefined,
        check_out: manualLineOca.type === 'man_hours' ? manualCheckOut : undefined,
        regular_hours: manualRegularHours,
        overtime_50_hours: manualOvertime50,
        overtime_100_hours: manualOvertime100,
        task: manualTask,
        notes: manualNotes,
      };

      if (editingLineId) {
        await OcaService.replaceLine(manualLineOca.id, editingLineId, payload);
        setSuccess('Línea editada correctamente');
      } else {
        await OcaService.addLine(manualLineOca.id, payload);
        setSuccess('Línea manual agregada correctamente al remito');
      }
      setOpenManualLineDialog(false);
      setEditingLineId(null);
      loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : editingLineId ? 'Error al editar línea' : 'Error al agregar línea');
    }
  };

  // Add more time entries to pending OCA dialog
  const handleOpenAddEntries = async (oca: Oca) => {
    setAddEntriesOca(oca);
    setSelectedEntryIds([]);
    setFilterSupervisorId('');
    setFilterProjectId('');
    setFilterDateFrom('');
    setFilterDateTo('');
    try {
      setLoadingPending(true);
      setError('');
      const data = await OcaService.getPendingEntries(oca.client_id, typeKey);
      
      // Filter out only entries that match supervisor (for man_hours) or project (for crane_hours)
      const filtered = data.filter(e => {
        if (typeKey === 'man_hours') {
          return e.supervisor_id === oca.supervisor_id;
        } else {
          return e.project_id === oca.project_id;
        }
      });
      
      setPendingEntries(filtered);
      setOpenAddEntriesDialog(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al cargar horas pendientes');
    } finally {
      setLoadingPending(false);
    }
  };

  const handleAddEntriesSubmit = async () => {
    if (!addEntriesOca || selectedEntryIds.length === 0) return;
    try {
      setError('');
      setSuccess('');
      await OcaService.addEntries(addEntriesOca.id, selectedEntryIds);
      setSuccess('Registros de horas agregados al remito');
      setOpenAddEntriesDialog(false);
      setAddEntriesOca(null);
      setSelectedEntryIds([]);
      loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al agregar registros');
    }
  };

  const triggerPrint = (oca: Oca) => {
    setPrintOca(oca);
  };

  const handlePrintOca = () => {
    if (!printOca) return;
    const originalTitle = document.title;
    document.title = printOca.number;
    const restoreTitle = () => {
      document.title = originalTitle;
      window.removeEventListener('afterprint', restoreTitle);
    };
    window.addEventListener('afterprint', restoreTitle);
    window.print();
  };

  // OCAs de hs hombre venían ordenadas por inserción (agrupadas por proyecto); se ordenan solo por fecha.
  const sortManHourLines = (lines?: OcaLine[]): OcaLine[] => {
    if (!lines) return [];
    return [...lines].sort((a, b) => {
      if (a.date !== b.date) return a.date.localeCompare(b.date);
      return (a.check_in || '').localeCompare(b.check_in || '');
    });
  };

  const handleDownloadExcel = async (oca: Oca) => {
    const XLSX = await import('xlsx');
    const isManHours = oca.type === 'man_hours';
    const title = isManHours ? 'PARTE DIARIO DE PERSONAL' : 'REMITO DE SERVICIO DE GRÚA';
    const lines = isManHours ? sortManHourLines(oca.lines) : (oca.lines || []);

    const regularSum = lines.reduce((acc, l) => acc + Number(l.regular_hours || 0), 0);
    const overtime50Sum = lines.reduce((acc, l) => acc + Number(l.overtime_50_hours || 0), 0);
    const overtime100Sum = lines.reduce((acc, l) => acc + Number(l.overtime_100_hours || 0), 0);
    const simplesSum = regularSum - overtime50Sum - overtime100Sum;

    const rows: (string | number)[][] = [
      [legalName.toUpperCase()],
      ['Servicios Metalúrgicos e Industriales'],
      [title],
      [`OCA Nº: ${oca.number}`],
      [''],
    ];

    if (isManHours) {
      rows.push(
        ['Cliente:', oca.client?.razonSocial || ''],
        ['Sector / Planta:', oca.project?.plant?.name || ''],
        ['Solicitante (Supervisor):', `${oca.supervisor?.lastname || ''}, ${oca.supervisor?.name || ''}`],
        ['Fecha de Presentación:', new Date(oca.date).toLocaleDateString('es-AR')],
        [''],
        ['Empleado', 'Fecha', 'Entrada', 'Salida', 'Hs Simples', 'Extra 50%', 'Extra 100%', 'Tarea Realizada']
      );
      lines.forEach((line) => {
        const simples = Number(line.regular_hours || 0) - Number(line.overtime_50_hours || 0) - Number(line.overtime_100_hours || 0);
        rows.push([
          `${line.employee?.lastname || ''}, ${line.employee?.name || ''}`,
          new Date(line.date + 'T12:00:00').toLocaleDateString('es-AR'),
          line.check_in?.substring(0, 5) || '',
          line.check_out?.substring(0, 5) || '',
          Number(simples.toFixed(1)),
          Number(Number(line.overtime_50_hours || 0).toFixed(1)),
          Number(Number(line.overtime_100_hours || 0).toFixed(1)),
          line.task || '',
        ]);
      });
      rows.push([''], ['TOTALES', '', '', '', Number(simplesSum.toFixed(1)), Number(overtime50Sum.toFixed(1)), Number(overtime100Sum.toFixed(1)), '']);
    } else {
      rows.push(
        ['Cliente:', oca.client?.razonSocial || ''],
        ['Dirección Planta / Obra:', oca.project?.plant?.address || ''],
        ['Detalle Servicio (Proyecto):', oca.project?.name || ''],
        ['Fecha Emisión:', new Date(oca.date).toLocaleDateString('es-AR')],
        [''],
        ['Fecha', 'Vehículo / Grúa', 'Patente', 'Hs Simples', 'Extra 50%', 'Extra 100%', 'Detalle de Tarea']
      );
      lines.forEach((line) => {
        const simples = Number(line.regular_hours || 0) - Number(line.overtime_50_hours || 0) - Number(line.overtime_100_hours || 0);
        rows.push([
          new Date(line.date + 'T12:00:00').toLocaleDateString('es-AR'),
          `${line.vehicle?.brand || ''} ${line.vehicle?.model || ''}`.trim(),
          line.vehicle?.plate || '',
          Number(simples.toFixed(1)),
          Number(Number(line.overtime_50_hours || 0).toFixed(1)),
          Number(Number(line.overtime_100_hours || 0).toFixed(1)),
          line.task || '',
        ]);
      });
      rows.push([''], ['TOTALES', '', '', Number(simplesSum.toFixed(1)), Number(overtime50Sum.toFixed(1)), Number(overtime100Sum.toFixed(1)), '']);
    }

    const ws = XLSX.utils.aoa_to_sheet(rows);
    ws['!cols'] = isManHours
      ? [{ wch: 28 }, { wch: 12 }, { wch: 10 }, { wch: 10 }, { wch: 12 }, { wch: 12 }, { wch: 12 }, { wch: 35 }]
      : [{ wch: 12 }, { wch: 22 }, { wch: 14 }, { wch: 12 }, { wch: 12 }, { wch: 12 }, { wch: 35 }];

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Remito');
    XLSX.writeFile(wb, `${oca.number}.xlsx`);
  };

  // Agrupa las líneas de una OCA de horas hombre por día Y por horario — a diferencia del remito
  // (una fila por OcaLine, es decir por empleado+día), el "presupuesto" que arma el cliente junta
  // en una sola fila a los empleados que trabajaron el mismo día con la MISMA entrada y salida.
  // Si en un mismo día hay horarios distintos (ej: 3 de 7:30 a 17:00 y 1 de 9:30 a 17:00) salen
  // filas separadas, cada una con su entrada y salida exactas.
  type BudgetDayRow = {
    key: string;
    date: string;
    checkIn: string;
    checkOut: string;
    task: string;
    simples: number;
    ot50: number;
    ot100: number;
    people: number;
  };

  const buildBudgetDayRows = (oca: Oca): { rows: BudgetDayRow[]; simplesTotal: number; ot50Total: number; ot100Total: number } => {
    const lines = sortManHourLines(oca.lines);
    const hhmm = (time?: string | null) => (time ? time.substring(0, 5) : '');
    const byShift = new Map<string, OcaLine[]>();
    lines.forEach((line) => {
      const key = `${line.date}|${hhmm(line.check_in)}|${hhmm(line.check_out)}`;
      const existing = byShift.get(key) || [];
      existing.push(line);
      byShift.set(key, existing);
    });

    const rows: BudgetDayRow[] = Array.from(byShift.entries())
      .map(([key, shiftLines]) => {
        const first = shiftLines[0];
        const tasks = Array.from(new Set(
          shiftLines
            .map(l => (modifiedLines[l.id] !== undefined ? modifiedLines[l.id] : l.task) || '')
            .filter(t => t.trim() !== '')
        ));
        const simples = shiftLines.reduce((acc, l) => acc + (Number(l.regular_hours || 0) - Number(l.overtime_50_hours || 0) - Number(l.overtime_100_hours || 0)), 0);
        const ot50 = shiftLines.reduce((acc, l) => acc + Number(l.overtime_50_hours || 0), 0);
        const ot100 = shiftLines.reduce((acc, l) => acc + Number(l.overtime_100_hours || 0), 0);
        return {
          key,
          date: first.date,
          checkIn: hhmm(first.check_in),
          checkOut: hhmm(first.check_out),
          task: tasks.join('; '),
          simples,
          ot50,
          ot100,
          people: new Set(shiftLines.map(l => l.employee_id)).size,
        };
      })
      .sort((a, b) => a.date.localeCompare(b.date) || a.checkIn.localeCompare(b.checkIn) || a.checkOut.localeCompare(b.checkOut));

    return {
      rows,
      simplesTotal: rows.reduce((acc, r) => acc + r.simples, 0),
      ot50Total: rows.reduce((acc, r) => acc + r.ot50, 0),
      ot100Total: rows.reduce((acc, r) => acc + r.ot100, 0),
    };
  };

  // Materiales de la OCA (solo horas hombre): el presupuesto los lista y suma su total con el
  // margen ya aplicado (calculado por el servidor, FLOWS.md §99). No se muestran costo ni margen.
  const hasMaterials = (oca: Oca) => oca.type === 'man_hours' && (oca.materialItems?.length ?? 0) > 0;
  const isMaterialsPriced = (oca: Oca) => Number(oca.materials_cost || 0) > 0;
  const materialsTotal = (oca: Oca) => (hasMaterials(oca) && isMaterialsPriced(oca) ? Number(oca.materials_total || 0) : 0);

  const laborCost = (oca: Oca) => {
    const rate = Number(oca.hourly_rate || 0);
    const { simplesTotal, ot50Total, ot100Total } = buildBudgetDayRows(oca);
    return simplesTotal * rate + ot50Total * rate * 1.5 + ot100Total * rate * 2;
  };

  const budgetCost = (oca: Oca) => laborCost(oca) + materialsTotal(oca);

  // Presupuesto de OCA de grúa: más simple que el de horas hombre — no hay recargos por hora
  // extra, es horas trabajadas de grúa (sin distinguir simples/50%/100%) por valor hora. A
  // diferencia de horas hombre, cada vehículo puede tener un precio distinto (ver
  // OcaLine.hourly_rate), así que se agrupa por día Y vehículo, no solo por día.
  type CraneBudgetDayRow = {
    date: string;
    vehicleId: number;
    vehicleLabel: string;
    plate: string;
    checkIn: string;
    checkOut: string;
    task: string;
    hours: number;
    rate: number;
    subtotal: number;
  };

  const buildCraneBudgetDayRows = (oca: Oca): { rows: CraneBudgetDayRow[]; total: number } => {
    const lines = [...(oca.lines || [])].filter(l => l.vehicle_id).sort((a, b) => a.date.localeCompare(b.date));
    const byDayVehicle = new Map<string, OcaLine[]>();
    lines.forEach((line) => {
      const key = `${line.date}|${line.vehicle_id}`;
      const existing = byDayVehicle.get(key) || [];
      existing.push(line);
      byDayVehicle.set(key, existing);
    });

    const rows: CraneBudgetDayRow[] = Array.from(byDayVehicle.values())
      .map((groupLines) => {
        const first = groupLines[0];
        const checkIns = groupLines.map(l => l.check_in).filter(Boolean) as string[];
        const checkOuts = groupLines.map(l => l.check_out).filter(Boolean) as string[];
        const tasks = Array.from(new Set(
          groupLines
            .map(l => (modifiedLines[l.id] !== undefined ? modifiedLines[l.id] : l.task) || '')
            .filter(t => t.trim() !== '')
        ));
        // regular_hours ya es el total trabajado (los recargos están adentro, FLOWS.md §100): no se suman otra vez.
        const hours = groupLines.reduce((acc, l) => acc + Number(l.regular_hours || 0), 0);
        const rate = Number(groupLines.find(l => l.hourly_rate)?.hourly_rate || 0);
        return {
          date: first.date,
          vehicleId: first.vehicle_id as number,
          vehicleLabel: `${first.vehicle?.brand || ''} ${first.vehicle?.model || ''}`.trim(),
          plate: first.vehicle?.plate || '',
          checkIn: checkIns.length ? checkIns.sort()[0].substring(0, 5) : '',
          checkOut: checkOuts.length ? checkOuts.sort()[checkOuts.length - 1].substring(0, 5) : '',
          task: tasks.join('; '),
          hours,
          rate,
          subtotal: hours * rate,
        };
      })
      .sort((a, b) => a.date.localeCompare(b.date) || a.vehicleLabel.localeCompare(b.vehicleLabel));

    return {
      rows,
      total: rows.reduce((acc, r) => acc + r.subtotal, 0),
    };
  };

  const craneBudgetCost = (oca: Oca) => buildCraneBudgetDayRows(oca).total;

  // man_hours: un único Oca.hourly_rate (y, si la OCA tiene materiales, también su precio general).
  // crane_hours: precio por vehículo (OcaLine.hourly_rate) — "cargado" significa que todos los
  // vehículos de la OCA ya tienen su valor.
  const isPriceLoaded = (oca: Oca) => {
    if (oca.type === 'man_hours') return !!oca.hourly_rate && (!hasMaterials(oca) || isMaterialsPriced(oca));
    const lines = (oca.lines || []).filter(l => l.vehicle_id);
    return lines.length > 0 && lines.every(l => !!l.hourly_rate);
  };

  const handleDownloadBudgetExcel = async (oca: Oca) => {
    const XLSX = await import('xlsx');
    const rate = Number(oca.hourly_rate || 0);
    const isManHours = oca.type === 'man_hours';

    const excelRows: (string | number)[][] = [
      [legalName.toUpperCase()],
      ['Servicios Metalúrgicos e Industriales'],
      [isManHours ? 'PRESUPUESTO DE MANO DE OBRA' : 'PRESUPUESTO DE SERVICIO DE GRÚA'],
      [`OCA Nº: ${oca.number}`],
      [''],
      ['Cliente:', oca.client?.razonSocial || ''],
      ['Sector / Planta:', oca.project?.plant?.name || ''],
      ['Solicitante (Supervisor):', `${oca.supervisor?.lastname || ''}, ${oca.supervisor?.name || ''}`],
      ['Fecha de Presentación:', new Date(oca.date).toLocaleDateString('es-AR')],
      [''],
    ];

    if (isManHours) {
      const { rows, simplesTotal, ot50Total, ot100Total } = buildBudgetDayRows(oca);
      const totalCost = budgetCost(oca);
      const withMaterials = hasMaterials(oca);
      excelRows.push(
        ['Valor hora de referencia:', Number(rate.toFixed(2)), 'Valor hora 50%:', Number((rate * 1.5).toFixed(2)), 'Valor hora 100%:', Number((rate * 2).toFixed(2))],
        [''],
        ['Fecha', 'Entrada', 'Salida', 'Detalle de Tarea', 'Hs Simples', 'Hs 50%', 'Hs 100%', 'Cant. Personas']
      );
      rows.forEach((row) => {
        excelRows.push([
          new Date(row.date + 'T12:00:00').toLocaleDateString('es-AR'),
          row.checkIn,
          row.checkOut,
          row.task,
          Number(row.simples.toFixed(1)),
          Number(row.ot50.toFixed(1)),
          Number(row.ot100.toFixed(1)),
          row.people,
        ]);
      });
      excelRows.push(
        [''],
        ['TOTALES', '', '', '', Number(simplesTotal.toFixed(1)), Number(ot50Total.toFixed(1)), Number(ot100Total.toFixed(1)), ''],
      );
      if (withMaterials) {
        excelRows.push([''], ['MATERIALES'], ['Material', 'Cantidad', 'Unidad']);
        (oca.materialItems || []).forEach((item) => {
          excelRows.push([item.description, Number(item.quantity), item.materialUnit?.label || '']);
        });
        excelRows.push(
          [''],
          ['SUBTOTAL MANO DE OBRA', Number(laborCost(oca).toFixed(2))],
          ['TOTAL MATERIALES', Number(materialsTotal(oca).toFixed(2))],
        );
      }
      excelRows.push([''], ['COSTO TOTAL', Number(totalCost.toFixed(2))]);
    } else {
      const { rows, total } = buildCraneBudgetDayRows(oca);
      excelRows.push(
        ['Fecha', 'Vehículo', 'Patente', 'Entrada', 'Salida', 'Detalle de Tarea', 'Hs', 'Valor Hora', 'Subtotal']
      );
      rows.forEach((row) => {
        excelRows.push([
          new Date(row.date + 'T12:00:00').toLocaleDateString('es-AR'),
          row.vehicleLabel,
          row.plate,
          row.checkIn,
          row.checkOut,
          row.task,
          Number(row.hours.toFixed(1)),
          Number(row.rate.toFixed(2)),
          Number(row.subtotal.toFixed(2)),
        ]);
      });
      excelRows.push(
        [''],
        ['COSTO TOTAL', Number(total.toFixed(2))],
      );
    }

    const ws = XLSX.utils.aoa_to_sheet(excelRows);
    ws['!cols'] = isManHours
      ? [{ wch: 12 }, { wch: 10 }, { wch: 10 }, { wch: 35 }, { wch: 12 }, { wch: 12 }, { wch: 12 }, { wch: 14 }]
      : [{ wch: 12 }, { wch: 22 }, { wch: 14 }, { wch: 10 }, { wch: 10 }, { wch: 35 }, { wch: 10 }, { wch: 12 }, { wch: 14 }];

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Presupuesto');
    XLSX.writeFile(wb, `${oca.number}-presupuesto.xlsx`);
  };

  const handlePrintBudgetOca = () => {
    if (!printBudgetOca) return;
    const originalTitle = document.title;
    document.title = `${printBudgetOca.number}-presupuesto`;
    const restoreTitle = () => {
      document.title = originalTitle;
      window.removeEventListener('afterprint', restoreTitle);
    };
    window.addEventListener('afterprint', restoreTitle);
    window.print();
  };

  const vehicleRateLabel = (vehicle?: OcaLine['vehicle']) =>
    vehicle ? `${vehicle.brand || ''} ${vehicle.model || ''}`.trim() + (vehicle.plate ? ` - ${vehicle.plate}` : '') : 'Vehículo';

  const handleOpenRateDialog = async (oca: Oca) => {
    if (oca.type === 'man_hours') {
      let suggested = oca.hourly_rate ? String(oca.hourly_rate) : '';
      if (!suggested) {
        try {
          const current = await OcaClientRateService.getByClient(oca.client_id, oca.type);
          if (current) suggested = String(current.hourly_rate);
        } catch {
          // sin sugerencia si falla — no bloquea la carga manual
        }
      }
      setRateDialog({ open: true, oca, hourly_rate: suggested, vehicleRates: [] });
      return;
    }

    // crane_hours: un valor por cada vehículo distinto que aparezca en la OCA.
    const vehiclesById = new Map<number, OcaLine['vehicle']>();
    (oca.lines || []).forEach((line) => {
      if (line.vehicle_id && !vehiclesById.has(line.vehicle_id)) vehiclesById.set(line.vehicle_id, line.vehicle);
    });
    const linesByVehicle = (vehicleId: number) => (oca.lines || []).filter((l) => l.vehicle_id === vehicleId);

    const vehicleRates: VehicleRateRow[] = await Promise.all(
      Array.from(vehiclesById.entries()).map(async ([vehicleId, vehicle]) => {
        const existingRate = linesByVehicle(vehicleId).find((l) => l.hourly_rate)?.hourly_rate;
        let suggested = existingRate ? String(existingRate) : '';
        if (!suggested) {
          try {
            const current = await OcaClientRateService.getByClient(oca.client_id, oca.type, vehicleId);
            if (current) suggested = String(current.hourly_rate);
          } catch {
            // sin sugerencia si falla — no bloquea la carga manual
          }
        }
        return { vehicle_id: vehicleId, label: vehicleRateLabel(vehicle), hourly_rate: suggested };
      })
    );

    setRateDialog({ open: true, oca, hourly_rate: '', vehicleRates });
  };

  const handleSubmitRate = async () => {
    if (!rateDialog.oca) return;

    if (rateDialog.oca.type === 'man_hours') {
      const rate = Number(rateDialog.hourly_rate);
      if (!rate || rate <= 0) {
        setError('El valor de la hora debe ser mayor a cero.');
        return;
      }
      try {
        await OcaService.setHourlyRate(rateDialog.oca.id, rate);
        setSuccess('Valor de referencia guardado');
        setRateDialog({ open: false, oca: null, hourly_rate: '', vehicleRates: [] });
        loadData();
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Error al guardar el valor de referencia');
      }
      return;
    }

    if (rateDialog.vehicleRates.some((v) => !Number(v.hourly_rate) || Number(v.hourly_rate) <= 0)) {
      setError('El valor de la hora de cada vehículo debe ser mayor a cero.');
      return;
    }
    try {
      await OcaService.setVehicleRates(
        rateDialog.oca.id,
        rateDialog.vehicleRates.map((v) => ({ vehicle_id: v.vehicle_id, hourly_rate: Number(v.hourly_rate) }))
      );
      setSuccess('Valores de referencia guardados');
      setRateDialog({ open: false, oca: null, hourly_rate: '', vehicleRates: [] });
      loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al guardar los valores de referencia');
    }
  };

  const handleOpenMaterialsDialog = (oca: Oca) => {
    setMaterialsDialog({
      open: true,
      oca,
      cost: oca.materials_cost ? String(oca.materials_cost) : '',
      marginType: oca.materials_margin_type || 'percent',
      marginValue: oca.materials_margin_value != null ? String(oca.materials_margin_value) : '0',
    });
  };

  // Vista previa del dialog: lo mismo que calcula el servidor (precio + margen, a 2 decimales).
  const materialsPreview = () => {
    const cost = Number(materialsDialog.cost) || 0;
    const value = Number(materialsDialog.marginValue) || 0;
    const margin = materialsDialog.marginType === 'percent' ? (cost * value) / 100 : value;
    const roundedMargin = Math.round(margin * 100) / 100;
    return {
      margin: roundedMargin,
      equivalentPercent: cost > 0 ? (roundedMargin / cost) * 100 : 0,
      total: Math.round((cost + roundedMargin) * 100) / 100,
    };
  };

  const handleSubmitMaterials = async () => {
    if (!materialsDialog.oca) return;
    const cost = Number(materialsDialog.cost);
    if (!cost || cost <= 0) {
      setError('El precio de los materiales debe ser mayor a cero.');
      return;
    }
    const value = materialsDialog.marginValue === '' ? 0 : Number(materialsDialog.marginValue);
    if (!Number.isFinite(value) || value < 0) {
      setError('El margen no puede ser negativo.');
      return;
    }
    try {
      await OcaService.setMaterialsPrice(materialsDialog.oca.id, { materials_cost: cost, margin_type: materialsDialog.marginType, margin_value: value });
      setSuccess('Precio de materiales guardado');
      setMaterialsDialog(closedMaterialsDialog);
      loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al guardar el precio de los materiales');
    }
  };

  const handleOpenRateHistory = async (vehicleId?: number) => {
    if (!rateDialog.oca) return;
    try {
      const entries = await OcaClientRateService.getHistory(rateDialog.oca.client_id, rateDialog.oca.type, vehicleId);
      setRateHistoryDialog({ open: true, entries });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al obtener el historial');
    }
  };

  const handlePresentBudget = async (oca: Oca) => {
    try {
      await OcaService.presentBudget(oca.id);
      setSuccess('Presupuesto presentado a administración del cliente');
      loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al presentar el presupuesto');
    }
  };

  const handleOpenApproveBudget = async (oca: Oca) => {
    setApproveBudgetDialog({ open: true, oca, supervisors: [], approvedBySupervisorId: '' });
    try {
      const supervisors = await ClientSupervisorService.getAll(oca.client_id, 'administracion');
      setApproveBudgetDialog(prev => ({ ...prev, supervisors: Array.isArray(supervisors) ? supervisors : [] }));
    } catch {
      // sin lista de supervisores no bloquea la aprobación — el campo es opcional
    }
  };

  const handleConfirmAdminContactQuickAdd = async () => {
    if (!approveBudgetDialog.oca || !adminContactQuickAdd.name.trim() || !adminContactQuickAdd.lastname.trim()) {
      setError('Nombre y apellido son obligatorios');
      return;
    }
    try {
      const created = await ClientSupervisorService.create({
        client_id: approveBudgetDialog.oca.client_id,
        name: adminContactQuickAdd.name,
        lastname: adminContactQuickAdd.lastname,
        email: adminContactQuickAdd.email || undefined,
        phone: adminContactQuickAdd.phone || undefined,
        type: 'administracion',
      });
      setApproveBudgetDialog(prev => ({ ...prev, supervisors: [...prev.supervisors, created], approvedBySupervisorId: created.id }));
      setAdminContactQuickAdd({ open: false, name: '', lastname: '', email: '', phone: '' });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al crear el contacto');
    }
  };

  const handleApproveBudget = async () => {
    if (!approveBudgetDialog.oca) return;
    try {
      await OcaService.approveBudget(approveBudgetDialog.oca.id, approveBudgetDialog.approvedBySupervisorId || undefined);
      setSuccess('Presupuesto aprobado por administración del cliente');
      setApproveBudgetDialog({ open: false, oca: null, supervisors: [], approvedBySupervisorId: '' });
      loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al aprobar el presupuesto');
    }
  };

  // Filter OCAs
  // Cliente y supervisor ya vienen filtrados del backend (ver loadData).
  const filteredOcas = ocas.filter(oca => {
    const matchesStatus = filterStatus === 'all' || oca.status === filterStatus;
    const matchesBudget = budgetFilter === 'all'
      || (budgetFilter === 'pendiente' && oca.requires_budget && oca.status === 'aprobado' && (!oca.budget_status || oca.budget_status === 'pendiente'))
      || (budgetFilter === 'presentado' && oca.budget_status === 'presentado')
      || (budgetFilter === 'aprobado' && oca.budget_status === 'aprobado');
    return matchesStatus && matchesBudget;
  });

  return (
    <Box sx={{ p: { xs: 2, md: 4 } }}>
      {/* Printable Area overlay */}
      {/* Dialog de Vista Previa e Impresión de Remito */}
      <AppDialog open={!!printOca} onClose={() => setPrintOca(null)} maxWidth="md" fullWidth>
        {printOca && (
          <>
            <DialogTitle className="no-print" sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <Typography variant="h6" fontWeight="bold">Vista Previa de Impresión</Typography>
              <IconButton onClick={() => setPrintOca(null)} size="small">
                <CloseIcon />
              </IconButton>
            </DialogTitle>
            <DialogContent dividers>
              <Box
                className="print-area"
                sx={{
                  bgcolor: 'white',
                  color: 'black',
                  p: { xs: 1, sm: 1.5 },
                  fontFamily: 'sans-serif',
                }}
              >
                {printOca.type === 'man_hours' ? (
                  /* Parte Diario (Horas Hombre) Printable Template */
                  <Box>
                    {/* Header */}
                    <EnvironmentPrintNotice />
                    <Box display="flex" justifyContent="space-between" alignItems="flex-start" borderBottom="2px solid black" pb={2} mb={2}>
                      <Box>
                        {/* eslint-disable-next-line @next/next/no-img-element -- documento imprimible, mismo criterio que el resto del print-area (evitar quirks de next/image al imprimir) */}
                        <img src="/brand/logo.png" alt={appName} style={{ height: 50, objectFit: 'contain' }} />
                        <Typography variant="caption" sx={{ color: 'black', display: 'block', mt: 0.5 }}>Servicios Metalúrgicos e Industriales</Typography>
                      </Box>
                      <Box textAlign="right">
                        <Typography variant="h6" fontWeight="bold" sx={{ color: 'black' }}>PARTE DIARIO DE PERSONAL</Typography>
                        <Typography variant="subtitle1" fontWeight="bold" sx={{ fontFamily: 'monospace', color: 'black' }}>OCA Nº: {printOca.number}</Typography>
                      </Box>
                    </Box>

                    {/* Metadata */}
                    <Grid container spacing={2} sx={{ mb: 3 }}>
                      <Grid size={{ xs: 6 }}>
                        <Typography variant="body2" sx={{ color: 'black' }}><strong>Cliente:</strong> {printOca.client?.razonSocial}</Typography>
                        <Typography variant="body2" sx={{ color: 'black' }}><strong>Sector / Planta:</strong> {printOca.project?.plant?.name || '—'}</Typography>
                      </Grid>
                      <Grid size={{ xs: 6 }} sx={{ textAlign: 'right' }}>
                        <Typography variant="body2" sx={{ color: 'black' }}><strong>Solicitante (Supervisor):</strong> {printOca.supervisor?.lastname}, {printOca.supervisor?.name}</Typography>
                        <Typography variant="body2" sx={{ color: 'black' }}><strong>Fecha de Presentación:</strong> {new Date(printOca.date).toLocaleDateString('es-AR')}</Typography>
                      </Grid>
                    </Grid>

                    {/* Lines Table */}
                    <TableContainer component={Paper} variant="outlined" sx={{ mb: 1.5, borderRadius: 0 }}>
                      <Table
                        size="small"
                        sx={{
                          '& .MuiTableCell-root': {
                            padding: '2px 6px',
                            fontSize: '0.72rem',
                            lineHeight: 1.25,
                          },
                        }}
                      >
                        <TableHead>
                          {/* Repite automáticamente en cada hoja impresa (thead se re-renderiza en cada page break) */}
                          <TableRow>
                            <TableCell
                              colSpan={9}
                              sx={{
                                color: 'black',
                                fontWeight: 'bold',
                                fontSize: '0.62rem',
                                padding: '8px 6px 3px',
                                borderBottom: '1px solid black',
                                bgcolor: '#f0f0f0',
                                whiteSpace: 'nowrap',
                              }}
                            >
                              {legalName.toUpperCase()} &nbsp;·&nbsp; OCA Nº: {printOca.number} &nbsp;·&nbsp; Cliente: {printOca.client?.razonSocial} &nbsp;·&nbsp; Planta: {printOca.project?.plant?.name || '—'} &nbsp;·&nbsp; Supervisor: {printOca.supervisor?.lastname}, {printOca.supervisor?.name} &nbsp;·&nbsp; Fecha: {new Date(printOca.date).toLocaleDateString('es-AR')}
                            </TableCell>
                          </TableRow>
                          <TableRow sx={{ borderBottom: '2px solid black' }}>
                            <TableCell sx={{ fontWeight: 'bold', color: 'black' }}>Empleado</TableCell>
                            <TableCell sx={{ fontWeight: 'bold', color: 'black' }}>Fecha</TableCell>
                            <TableCell sx={{ fontWeight: 'bold', color: 'black' }}>Entrada</TableCell>
                            <TableCell sx={{ fontWeight: 'bold', color: 'black' }}>Salida</TableCell>
                            <TableCell align="center" sx={{ fontWeight: 'bold', color: 'black' }}>Hs Simples</TableCell>
                            <TableCell align="center" sx={{ fontWeight: 'bold', color: 'black' }}>50%</TableCell>
                            <TableCell align="center" sx={{ fontWeight: 'bold', color: 'black' }}>100%</TableCell>
                            <TableCell sx={{ fontWeight: 'bold', color: 'black' }}>Tarea Realizada</TableCell>
                            <TableCell sx={{ fontWeight: 'bold', color: 'black', width: '70px' }}>Firma Sup.</TableCell>
                          </TableRow>
                        </TableHead>
                        <TableBody>
                          {sortManHourLines(printOca.lines).map((line) => (
                            <TableRow key={line.id} sx={{ borderBottom: '1px solid grey' }}>
                              <TableCell sx={{ color: 'black', whiteSpace: 'nowrap' }}>{line.employee?.lastname}, {line.employee?.name}</TableCell>
                              <TableCell sx={{ color: 'black', whiteSpace: 'nowrap' }}>{new Date(line.date + 'T12:00:00').toLocaleDateString('es-AR')}</TableCell>
                              <TableCell sx={{ color: 'black' }}>{line.check_in?.substring(0, 5) || '—'}</TableCell>
                              <TableCell sx={{ color: 'black' }}>{line.check_out?.substring(0, 5) || '—'}</TableCell>
                              <TableCell align="center" sx={{ color: 'black' }}>{(Number(line.regular_hours) - Number(line.overtime_50_hours || 0) - Number(line.overtime_100_hours || 0)).toFixed(1)}</TableCell>
                              <TableCell align="center" sx={{ color: 'black' }}>{Number(line.overtime_50_hours).toFixed(1)}</TableCell>
                              <TableCell align="center" sx={{ color: 'black' }}>{Number(line.overtime_100_hours).toFixed(1)}</TableCell>
                              <TableCell sx={{ color: 'black' }}>{modifiedLines[line.id] !== undefined ? modifiedLines[line.id] : (line.task || '—')}</TableCell>
                              <TableCell sx={{ borderLeft: '1px solid grey', height: '24px' }}></TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </TableContainer>

                    {/* Materiales — sección aparte al final del remito, sin precio */}
                    {printOca.materialItems && printOca.materialItems.length > 0 && (
                      <TableContainer component={Paper} variant="outlined" sx={{ mt: 1.5, borderRadius: 0 }}>
                        <Table
                          size="small"
                          sx={{
                            '& .MuiTableCell-root': {
                              padding: '2px 6px',
                              fontSize: '0.72rem',
                              lineHeight: 1.25,
                            },
                          }}
                        >
                          <TableHead>
                            <TableRow>
                              <TableCell
                                colSpan={3}
                                sx={{
                                  color: 'black',
                                  fontWeight: 'bold',
                                  fontSize: '0.72rem',
                                  padding: '8px 6px 3px',
                                  borderBottom: '2px solid black',
                                  bgcolor: '#f0f0f0',
                                }}
                              >
                                MATERIALES
                              </TableCell>
                            </TableRow>
                            <TableRow sx={{ borderBottom: '2px solid black' }}>
                              <TableCell sx={{ fontWeight: 'bold', color: 'black' }}>Material</TableCell>
                              <TableCell align="center" sx={{ fontWeight: 'bold', color: 'black' }}>Cantidad</TableCell>
                              <TableCell sx={{ fontWeight: 'bold', color: 'black' }}>Unidad</TableCell>
                            </TableRow>
                          </TableHead>
                          <TableBody>
                            {printOca.materialItems.map((item) => (
                              <TableRow key={item.id} sx={{ borderBottom: '1px solid grey' }}>
                                <TableCell sx={{ color: 'black' }}>{item.description}</TableCell>
                                <TableCell align="center" sx={{ color: 'black' }}>{Number(item.quantity).toLocaleString('es-AR')}</TableCell>
                                <TableCell sx={{ color: 'black' }}>{item.materialUnit?.label || '—'}</TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </TableContainer>
                    )}
                  </Box>
                                ) : (
                  /* Remito de Horas Grúa Printable Template */
                  (() => {
                    const regularSum = printOca.lines?.reduce((acc, l) => acc + Number(l.regular_hours || 0), 0) || 0;
                    const overtime50Sum = printOca.lines?.reduce((acc, l) => acc + Number(l.overtime_50_hours || 0), 0) || 0;
                    const overtime100Sum = printOca.lines?.reduce((acc, l) => acc + Number(l.overtime_100_hours || 0), 0) || 0;
                    const simplesSum = regularSum - overtime50Sum - overtime100Sum;

                    return (
                      <Box>
                        {/* Header */}
                        <EnvironmentPrintNotice />
                        <Box display="flex" justifyContent="space-between" alignItems="flex-start" borderBottom="2px solid black" pb={0.5} mb={1}>
                          <Box>
                            {/* eslint-disable-next-line @next/next/no-img-element -- documento imprimible, mismo criterio que el resto del print-area (evitar quirks de next/image al imprimir) */}
                            <img src="/brand/logo.png" alt={appName} style={{ height: 38, objectFit: 'contain' }} />
                            <Typography variant="caption" sx={{ color: 'black', fontSize: '0.65rem', display: 'block', mt: 0.25 }}>Servicios Metalúrgicos e Industriales</Typography>
                          </Box>
                          <Box textAlign="right">
                            <Typography variant="subtitle1" fontWeight="bold" sx={{ color: 'black' }}>REMITO DE SERVICIO DE GRÚA</Typography>
                            <Typography variant="body2" fontWeight="bold" sx={{ fontFamily: 'monospace', color: 'black' }}>OCA Nº: {printOca.number}</Typography>
                          </Box>
                        </Box>

                        {/* Data Summary Grid */}
                        <Card variant="outlined" sx={{ borderRadius: 0, p: 1, mb: 1, bgcolor: '#fafafa', border: '1px solid black' }}>
                          <Grid container spacing={1}>
                            <Grid size={{ xs: 12, md: 7 }}>
                              <Stack spacing={0.4}>
                                <Typography variant="body2" sx={{ color: 'black' }}><strong>Cliente:</strong> {printOca.client?.razonSocial}</Typography>
                                <Typography variant="body2" sx={{ color: 'black' }}><strong>Dirección Planta / Obra:</strong> {printOca.project?.plant?.address || '—'}</Typography>
                                <Typography variant="body2" sx={{ color: 'black' }}><strong>Detalle Servicio (Proyecto):</strong> {printOca.project?.name || '—'}</Typography>
                                <Typography variant="body2" sx={{ color: 'black' }}><strong>Fecha Emisión:</strong> {new Date(printOca.date).toLocaleDateString('es-AR')}</Typography>
                              </Stack>
                            </Grid>
                            <Grid size={{ xs: 12, md: 5 }}>
                              <Box sx={{ border: '1px solid black', p: 0.75, bgcolor: 'white' }}>
                                <Typography variant="caption" fontWeight="bold" sx={{ color: 'black', mb: 0.25, display: 'block', textTransform: 'uppercase' }}>Resumen de Horas:</Typography>
                                <Stack spacing={0.15}>
                                  <Typography variant="caption" sx={{ color: 'black' }}><strong>Hs Simples:</strong> {simplesSum.toFixed(1)} hs</Typography>
                                  <Typography variant="caption" sx={{ color: 'black' }}><strong>Extras 50%:</strong> {overtime50Sum.toFixed(1)} hs</Typography>
                                  <Typography variant="caption" sx={{ color: 'black' }}><strong>Extras 100%:</strong> {overtime100Sum.toFixed(1)} hs</Typography>
                                  <Divider sx={{ my: 0.25, borderColor: 'black' }} />
                                  <Typography variant="body2" fontWeight="bold" sx={{ color: 'black' }}><strong>Horas Totales:</strong> {regularSum.toFixed(1)} hs</Typography>
                                </Stack>
                              </Box>
                            </Grid>
                          </Grid>
                        </Card>

                        {/* Detailed lines */}
                        <Typography variant="body2" fontWeight="bold" sx={{ mb: 0.5, color: 'black' }}>Detalle de Servicios Diarios:</Typography>
                        <TableContainer component={Paper} variant="outlined" sx={{ mb: 2, borderRadius: 0 }}>
                          <Table
                            size="small"
                            sx={{
                              '& .MuiTableCell-root': {
                                padding: '3px 8px',
                                fontSize: '0.75rem',
                                lineHeight: 1.3,
                              },
                            }}
                          >
                            <TableHead>
                              <TableRow sx={{ borderBottom: '2px solid black' }}>
                                <TableCell sx={{ fontWeight: 'bold', color: 'black' }}>Fecha</TableCell>
                                <TableCell sx={{ fontWeight: 'bold', color: 'black' }}>Vehículo / Grúa</TableCell>
                                <TableCell sx={{ fontWeight: 'bold', color: 'black' }}>Patente</TableCell>
                                <TableCell align="center" sx={{ fontWeight: 'bold', color: 'black' }}>Hs Simples</TableCell>
                                <TableCell align="center" sx={{ fontWeight: 'bold', color: 'black' }}>50%</TableCell>
                                <TableCell align="center" sx={{ fontWeight: 'bold', color: 'black' }}>100%</TableCell>
                                <TableCell sx={{ fontWeight: 'bold', color: 'black' }}>Detalle de Tarea</TableCell>
                              </TableRow>
                            </TableHead>
                            <TableBody>
                              {printOca.lines?.map((line) => {
                                const totalLineHours = Number(line.regular_hours || 0);
                                const lineOvertime50 = Number(line.overtime_50_hours || 0);
                                const lineOvertime100 = Number(line.overtime_100_hours || 0);
                                const lineSimples = totalLineHours - lineOvertime50 - lineOvertime100;
                                return (
                                  <TableRow key={line.id} sx={{ borderBottom: '1px solid grey' }}>
                                    <TableCell sx={{ color: 'black' }}>{new Date(line.date + 'T12:00:00').toLocaleDateString('es-AR')}</TableCell>
                                    <TableCell sx={{ color: 'black' }}>{line.vehicle?.brand} {line.vehicle?.model}</TableCell>
                                    <TableCell sx={{ color: 'black', fontFamily: 'monospace' }}>{line.vehicle?.plate}</TableCell>
                                    <TableCell align="center" sx={{ color: 'black' }}>{lineSimples.toFixed(1)} hs</TableCell>
                                    <TableCell align="center" sx={{ color: 'black' }}>{lineOvertime50.toFixed(1)} hs</TableCell>
                                    <TableCell align="center" sx={{ color: 'black' }}>{lineOvertime100.toFixed(1)} hs</TableCell>
                                    <TableCell sx={{ color: 'black' }}>{modifiedLines[line.id] !== undefined ? modifiedLines[line.id] : (line.task || '—')}</TableCell>
                                  </TableRow>
                                );
                              })}
                            </TableBody>
                          </Table>
                        </TableContainer>

                        {/* Footer / Signatures */}
                        <Box mt={3} display="flex" justifyContent="center">
                          <Box width="220px" borderTop="1px solid black" textAlign="center" pt={0.5}>
                            <Typography variant="caption" display="block" sx={{ color: 'black' }}>Firma Conformidad Supervisor</Typography>
                          </Box>
                        </Box>
                      </Box>
                    );
                  })()
                )}
              </Box>
            </DialogContent>
            <DialogActions className="no-print">
              <Button onClick={() => setPrintOca(null)}>Cerrar</Button>
              <Button variant="outlined" startIcon={<FileDownloadIcon />} onClick={() => handleDownloadExcel(printOca)}>
                Descargar Excel
              </Button>
              <Button variant="contained" startIcon={<PrintIcon />} onClick={handlePrintOca}>
                Imprimir
              </Button>
            </DialogActions>
          </>
        )}
      </AppDialog>

      {/* Dialog de Vista Previa e Impresión de Presupuesto (agrupado por día) */}
      <AppDialog open={!!printBudgetOca} onClose={() => setPrintBudgetOca(null)} maxWidth="md" fullWidth>
        {printBudgetOca && (() => {
          const rate = Number(printBudgetOca.hourly_rate || 0);
          const isManHours = printBudgetOca.type === 'man_hours';
          const manHoursData = isManHours ? buildBudgetDayRows(printBudgetOca) : null;
          const craneData = !isManHours ? buildCraneBudgetDayRows(printBudgetOca) : null;
          const totalCost = isManHours ? budgetCost(printBudgetOca) : craneBudgetCost(printBudgetOca);
          const showMaterials = isManHours && hasMaterials(printBudgetOca);
          const money = (n: number) => `$${n.toLocaleString('es-AR', { minimumFractionDigits: 2 })}`;
          return (
            <>
              <DialogTitle className="no-print" sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Typography variant="h6" fontWeight="bold">Vista Previa de Presupuesto</Typography>
                <IconButton onClick={() => setPrintBudgetOca(null)} size="small">
                  <CloseIcon />
                </IconButton>
              </DialogTitle>
              <DialogContent dividers>
                <Box className="print-area" sx={{ bgcolor: 'white', color: 'black', p: { xs: 1, sm: 1.5 }, fontFamily: 'sans-serif' }}>
                  <EnvironmentPrintNotice />
                  <Box display="flex" justifyContent="space-between" alignItems="flex-start" borderBottom="2px solid black" pb={2} mb={2}>
                    <Box>
                      {/* eslint-disable-next-line @next/next/no-img-element -- documento imprimible, mismo criterio que el resto del print-area (evitar quirks de next/image al imprimir) */}
                      <img src="/brand/logo.png" alt={appName} style={{ height: 50, objectFit: 'contain' }} />
                      <Typography variant="caption" sx={{ color: 'black', display: 'block', mt: 0.5 }}>Servicios Metalúrgicos e Industriales</Typography>
                    </Box>
                    <Box textAlign="right">
                      <Typography variant="h6" fontWeight="bold" sx={{ color: 'black' }}>{isManHours ? 'PRESUPUESTO DE MANO DE OBRA' : 'PRESUPUESTO DE SERVICIO DE GRÚA'}</Typography>
                      <Typography variant="subtitle1" fontWeight="bold" sx={{ fontFamily: 'monospace', color: 'black' }}>OCA Nº: {printBudgetOca.number}</Typography>
                    </Box>
                  </Box>

                  <Grid container spacing={2} sx={{ mb: 2 }}>
                    <Grid size={{ xs: 6 }}>
                      <Typography variant="body2" sx={{ color: 'black' }}><strong>Cliente:</strong> {printBudgetOca.client?.razonSocial}</Typography>
                      <Typography variant="body2" sx={{ color: 'black' }}><strong>Sector / Planta:</strong> {printBudgetOca.project?.plant?.name || '—'}</Typography>
                    </Grid>
                    <Grid size={{ xs: 6 }} sx={{ textAlign: 'right' }}>
                      <Typography variant="body2" sx={{ color: 'black' }}><strong>Solicitante (Supervisor):</strong> {printBudgetOca.supervisor?.lastname}, {printBudgetOca.supervisor?.name}</Typography>
                      <Typography variant="body2" sx={{ color: 'black' }}><strong>Fecha de Presentación:</strong> {new Date(printBudgetOca.date).toLocaleDateString('es-AR')}</Typography>
                    </Grid>
                  </Grid>

                  {isManHours && (
                    <Card variant="outlined" sx={{ borderRadius: 0, p: 1, mb: 2, bgcolor: '#fafafa', border: '1px solid black' }}>
                      <Typography variant="body2" sx={{ color: 'black' }}>
                        <strong>Valor hora de referencia:</strong> ${rate.toLocaleString('es-AR', { minimumFractionDigits: 2 })}
                        &nbsp;·&nbsp; <strong>Valor hora 50%:</strong> ${(rate * 1.5).toLocaleString('es-AR', { minimumFractionDigits: 2 })}
                        &nbsp;·&nbsp; <strong>Valor hora 100%:</strong> ${(rate * 2).toLocaleString('es-AR', { minimumFractionDigits: 2 })}
                      </Typography>
                    </Card>
                  )}

                  <TableContainer component={Paper} variant="outlined" sx={{ mb: 1.5, borderRadius: 0 }}>
                    <Table size="small" sx={{ '& .MuiTableCell-root': { padding: '2px 6px', fontSize: '0.72rem', lineHeight: 1.25 } }}>
                      {isManHours && manHoursData ? (
                        <>
                          <TableHead>
                            <TableRow sx={{ borderBottom: '2px solid black' }}>
                              <TableCell sx={{ fontWeight: 'bold', color: 'black' }}>Fecha</TableCell>
                              <TableCell sx={{ fontWeight: 'bold', color: 'black' }}>Entrada</TableCell>
                              <TableCell sx={{ fontWeight: 'bold', color: 'black' }}>Salida</TableCell>
                              <TableCell sx={{ fontWeight: 'bold', color: 'black' }}>Detalle de Tarea</TableCell>
                              <TableCell align="center" sx={{ fontWeight: 'bold', color: 'black' }}>Hs Simples</TableCell>
                              <TableCell align="center" sx={{ fontWeight: 'bold', color: 'black' }}>50%</TableCell>
                              <TableCell align="center" sx={{ fontWeight: 'bold', color: 'black' }}>100%</TableCell>
                              <TableCell align="center" sx={{ fontWeight: 'bold', color: 'black' }}>Cant. Personas</TableCell>
                            </TableRow>
                          </TableHead>
                          <TableBody>
                            {manHoursData.rows.map((row) => (
                              <TableRow key={row.key} sx={{ borderBottom: '1px solid grey' }}>
                                <TableCell sx={{ color: 'black', whiteSpace: 'nowrap' }}>{new Date(row.date + 'T12:00:00').toLocaleDateString('es-AR')}</TableCell>
                                <TableCell sx={{ color: 'black' }}>{row.checkIn || '—'}</TableCell>
                                <TableCell sx={{ color: 'black' }}>{row.checkOut || '—'}</TableCell>
                                <TableCell sx={{ color: 'black' }}>{row.task || '—'}</TableCell>
                                <TableCell align="center" sx={{ color: 'black' }}>{row.simples.toFixed(1)}</TableCell>
                                <TableCell align="center" sx={{ color: 'black' }}>{row.ot50.toFixed(1)}</TableCell>
                                <TableCell align="center" sx={{ color: 'black' }}>{row.ot100.toFixed(1)}</TableCell>
                                <TableCell align="center" sx={{ color: 'black' }}>{row.people}</TableCell>
                              </TableRow>
                            ))}
                            <TableRow sx={{ borderTop: '2px solid black' }}>
                              <TableCell colSpan={4} sx={{ fontWeight: 'bold', color: 'black' }}>TOTALES</TableCell>
                              <TableCell align="center" sx={{ fontWeight: 'bold', color: 'black' }}>{manHoursData.simplesTotal.toFixed(1)}</TableCell>
                              <TableCell align="center" sx={{ fontWeight: 'bold', color: 'black' }}>{manHoursData.ot50Total.toFixed(1)}</TableCell>
                              <TableCell align="center" sx={{ fontWeight: 'bold', color: 'black' }}>{manHoursData.ot100Total.toFixed(1)}</TableCell>
                              <TableCell />
                            </TableRow>
                          </TableBody>
                        </>
                      ) : craneData ? (
                        <>
                          <TableHead>
                            <TableRow sx={{ borderBottom: '2px solid black' }}>
                              <TableCell sx={{ fontWeight: 'bold', color: 'black' }}>Fecha</TableCell>
                              <TableCell sx={{ fontWeight: 'bold', color: 'black' }}>Vehículo</TableCell>
                              <TableCell sx={{ fontWeight: 'bold', color: 'black' }}>Patente</TableCell>
                              <TableCell sx={{ fontWeight: 'bold', color: 'black' }}>Entrada</TableCell>
                              <TableCell sx={{ fontWeight: 'bold', color: 'black' }}>Salida</TableCell>
                              <TableCell sx={{ fontWeight: 'bold', color: 'black' }}>Detalle de Tarea</TableCell>
                              <TableCell align="center" sx={{ fontWeight: 'bold', color: 'black' }}>Hs</TableCell>
                              <TableCell align="center" sx={{ fontWeight: 'bold', color: 'black' }}>Valor Hora</TableCell>
                              <TableCell align="center" sx={{ fontWeight: 'bold', color: 'black' }}>Subtotal</TableCell>
                            </TableRow>
                          </TableHead>
                          <TableBody>
                            {craneData.rows.map((row) => (
                              <TableRow key={`${row.date}-${row.vehicleId}`} sx={{ borderBottom: '1px solid grey' }}>
                                <TableCell sx={{ color: 'black', whiteSpace: 'nowrap' }}>{new Date(row.date + 'T12:00:00').toLocaleDateString('es-AR')}</TableCell>
                                <TableCell sx={{ color: 'black' }}>{row.vehicleLabel || '—'}</TableCell>
                                <TableCell sx={{ color: 'black' }}>{row.plate || '—'}</TableCell>
                                <TableCell sx={{ color: 'black' }}>{row.checkIn || '—'}</TableCell>
                                <TableCell sx={{ color: 'black' }}>{row.checkOut || '—'}</TableCell>
                                <TableCell sx={{ color: 'black' }}>{row.task || '—'}</TableCell>
                                <TableCell align="center" sx={{ color: 'black' }}>{row.hours.toFixed(1)}</TableCell>
                                <TableCell align="center" sx={{ color: 'black' }}>${row.rate.toLocaleString('es-AR', { minimumFractionDigits: 2 })}</TableCell>
                                <TableCell align="center" sx={{ color: 'black' }}>${row.subtotal.toLocaleString('es-AR', { minimumFractionDigits: 2 })}</TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </>
                      ) : null}
                    </Table>
                  </TableContainer>

                  {showMaterials && (
                    <TableContainer component={Paper} variant="outlined" sx={{ mb: 1.5, borderRadius: 0 }}>
                      <Table size="small" sx={{ '& .MuiTableCell-root': { padding: '2px 6px', fontSize: '0.72rem', lineHeight: 1.25 } }}>
                        <TableHead>
                          <TableRow>
                            <TableCell colSpan={3} sx={{ color: 'black', fontWeight: 'bold', padding: '8px 6px 3px', borderBottom: '2px solid black', bgcolor: '#f0f0f0' }}>
                              MATERIALES
                            </TableCell>
                          </TableRow>
                          <TableRow sx={{ borderBottom: '2px solid black' }}>
                            <TableCell sx={{ fontWeight: 'bold', color: 'black' }}>Material</TableCell>
                            <TableCell align="center" sx={{ fontWeight: 'bold', color: 'black' }}>Cantidad</TableCell>
                            <TableCell sx={{ fontWeight: 'bold', color: 'black' }}>Unidad</TableCell>
                          </TableRow>
                        </TableHead>
                        <TableBody>
                          {(printBudgetOca.materialItems || []).map((item) => (
                            <TableRow key={item.id} sx={{ borderBottom: '1px solid grey' }}>
                              <TableCell sx={{ color: 'black' }}>{item.description}</TableCell>
                              <TableCell align="center" sx={{ color: 'black' }}>{Number(item.quantity).toLocaleString('es-AR')}</TableCell>
                              <TableCell sx={{ color: 'black' }}>{item.materialUnit?.label || '—'}</TableCell>
                            </TableRow>
                          ))}
                          <TableRow sx={{ borderTop: '2px solid black' }}>
                            <TableCell colSpan={2} sx={{ fontWeight: 'bold', color: 'black' }}>TOTAL MATERIALES</TableCell>
                            <TableCell align="right" sx={{ fontWeight: 'bold', color: 'black' }}>{money(materialsTotal(printBudgetOca))}</TableCell>
                          </TableRow>
                        </TableBody>
                      </Table>
                    </TableContainer>
                  )}

                  <Box display="flex" flexDirection="column" alignItems="flex-end">
                    {showMaterials && (
                      <>
                        <Typography variant="body2" sx={{ color: 'black' }}>Subtotal mano de obra: {money(laborCost(printBudgetOca))}</Typography>
                        <Typography variant="body2" sx={{ color: 'black' }}>Total materiales: {money(materialsTotal(printBudgetOca))}</Typography>
                      </>
                    )}
                    <Typography variant="h6" fontWeight="bold" sx={{ color: 'black' }}>
                      COSTO TOTAL: {money(totalCost)}
                    </Typography>
                  </Box>
                </Box>
              </DialogContent>
              <DialogActions className="no-print">
                <Button onClick={() => setPrintBudgetOca(null)}>Cerrar</Button>
                <Button variant="outlined" startIcon={<FileDownloadIcon />} onClick={() => handleDownloadBudgetExcel(printBudgetOca)}>
                  Descargar Excel
                </Button>
                <Button variant="contained" startIcon={<PrintIcon />} onClick={handlePrintBudgetOca}>
                  Imprimir
                </Button>
              </DialogActions>
            </>
          );
        })()}
      </AppDialog>

      {/* Main Screen Layout (hides when printing) */}
      <Box sx={{ '@media print': { display: 'none' } }}>
        {/* Header */}
        <Box display="flex" justifyContent="space-between" alignItems="center" mb={3} flexWrap="wrap" gap={2}>
          <Box>
            <Box display="flex" alignItems="center" gap={1}>
              <TitleIcon color="primary" sx={{ fontSize: 32 }} />
              <Typography variant="h4" fontWeight={700} letterSpacing="-0.02em" color="#1E293B">
                Gestión de Remitos y OCAs
              </Typography>
            </Box>
            <Typography variant="body2" color="text.secondary">
              Agrupe y presente las horas registradas en plantas para la facturación ante los supervisores de clientes.
            </Typography>
          </Box>
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => {
              setCreateClientId('');
              setPendingEntries([]);
              setSelectedEntryIds([]);
              setFilterSupervisorId('');
              setFilterProjectId('');
              setOpenCreateDialog(true);
            }}
            sx={{ borderRadius: 2, px: 3 }}
          >
            Generar Remito / OCA
          </Button>
        </Box>

        {/* Tabs navigation */}
        <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 3 }}>
          <Tabs value={tabValue} onChange={(_, val) => setTabValue(val)}>
            <Tab label="Horas Hombre" />
            <Tab label="Horas Grúa / Equipos" />
          </Tabs>
        </Box>

        {/* Filters Card */}
        <Card sx={{ mb: 4, borderRadius: 2, boxShadow: '0 4px 12px rgba(0,0,0,0.05)' }}>
          <CardContent sx={{ p: 2, '&:last-child': { pb: 2 } }}>
            <Grid container spacing={2} alignItems="center">
              <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                <FormControl fullWidth size="small">
                  <InputLabel>Filtrar Cliente</InputLabel>
                  <Select
                    value={filterClient}
                    label="Filtrar Cliente"
                    onChange={(e) => {
                      // El supervisor depende del cliente: se resetea en el mismo render para no
                      // disparar una consulta con un supervisor de otro cliente.
                      setFilterClient(e.target.value ? Number(e.target.value) : '');
                      setFilterListSupervisorId('');
                    }}
                  >
                    <MenuItem value="">Todos los clientes</MenuItem>
                    {clients.map(c => (
                      <MenuItem key={c.id} value={c.id}>{c.razonSocial}</MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>
              <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                <FilterSelect
                  label="Supervisor"
                  value={filterListSupervisorId === '' ? '' : String(filterListSupervisorId)}
                  onChange={(v) => setFilterListSupervisorId(v ? Number(v) : '')}
                  disabled={!filterClient}
                  emptyLabel={filterClient ? 'Todos los supervisores' : 'Seleccioná un cliente primero'}
                  options={listSupervisors.map((s) => ({
                    value: String(s.id),
                    label: `${s.lastname}, ${s.name}${s.is_active === false ? ' (inactivo)' : ''}`,
                  }))}
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                <FormControl fullWidth size="small">
                  <InputLabel>Filtrar Estado</InputLabel>
                  <Select
                    value={filterStatus}
                    label="Filtrar Estado"
                    onChange={(e) => setFilterStatus(e.target.value)}
                  >
                    <MenuItem value="all">Todos los estados</MenuItem>
                    {Object.entries(STATUS_LABELS).map(([k, v]) => (
                      <MenuItem key={k} value={k}>{v}</MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>
              {tabValue === 0 && (
                <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                  <FormControl fullWidth size="small">
                    <InputLabel>Filtrar Presupuesto</InputLabel>
                    <Select
                      value={budgetFilter}
                      label="Filtrar Presupuesto"
                      onChange={(e) => setBudgetFilter(e.target.value as BudgetFilter)}
                    >
                      <MenuItem value="all">Todos</MenuItem>
                      <MenuItem value="pendiente">Pendiente de generar/presentar</MenuItem>
                      <MenuItem value="presentado">Presentado — pendiente de revisión</MenuItem>
                      <MenuItem value="aprobado">Aprobado</MenuItem>
                    </Select>
                  </FormControl>
                </Grid>
              )}
              <Grid size={{ xs: 12, sm: tabValue === 0 ? 12 : 6, md: tabValue === 0 ? 12 : 3 }} display="flex" alignItems="center" gap={2} justifyContent="flex-end">
                <FilterSwitch label="Ver anuladas" checked={showAnuladas} onChange={setShowAnuladas} />
                <Button
                  variant="outlined"
                  onClick={loadData}
                  startIcon={<RefreshIcon />}
                  sx={{ borderRadius: 2 }}
                >
                  Actualizar
                </Button>
              </Grid>
            </Grid>
          </CardContent>
        </Card>

        {/* OCA List */}
        {loading ? (
          <Box display="flex" justifyContent="center" py={8}>
            <GearSpinner />
          </Box>
        ) : filteredOcas.length === 0 ? (
          <Paper sx={{ p: 5, textAlign: 'center', borderRadius: 2 }} elevation={1}>
            <Typography variant="body1" color="text.secondary">
              No hay remitos ni OCAs registradas para los filtros aplicados.
            </Typography>
          </Paper>
        ) : (
          <Stack spacing={2}>
            {filteredOcas.map((oca) => {
              const isExpanded = expandedOcaId === oca.id;
              const hasModifications = oca.lines?.some(l => modifiedLines[l.id] !== undefined && modifiedLines[l.id] !== l.task);
              const sortedLines = oca.type === 'man_hours' ? sortManHourLines(oca.lines) : (oca.lines || []);

              return (
                <Accordion
                  key={oca.id}
                  expanded={isExpanded}
                  onChange={() => setExpandedOcaId(isExpanded ? null : oca.id)}
                  sx={{
                    borderRadius: 2,
                    overflow: 'hidden',
                    border: '1px solid',
                    borderColor: 'divider',
                    boxShadow: 'none',
                    '&::before': { display: 'none' },
                    '&.Mui-expanded': { m: 0, boxShadow: '0 4px 12px rgba(0,0,0,0.05)' },
                  }}
                >
                  <AccordionSummary expandIcon={<ExpandMoreIcon />} sx={{ '& .MuiAccordionSummary-content': { minWidth: 0 } }}>
                    <Box display="flex" flexDirection={{ xs: 'column', md: 'row' }} justifyContent="space-between" width="100%" alignItems={{ xs: 'flex-start', md: 'center' }} gap={1.5} pr={2} sx={{ minWidth: 0 }}>
                      <Box display="flex" flexDirection={{ xs: 'column', md: 'row' }} gap={{ xs: 1, md: 2 }} alignItems={{ xs: 'flex-start', md: 'center' }} width="100%" sx={{ minWidth: 0 }}>
                        <Box display="flex" gap={1.5} alignItems="center" width={{ xs: '100%', md: 'auto' }}>
                          <Typography variant="subtitle1" fontWeight="bold" sx={{ fontFamily: 'monospace', letterSpacing: '0.05em' }}>
                            {oca.number}
                          </Typography>
                          <Chip
                            label={STATUS_LABELS[oca.status]}
                            color={STATUS_COLORS[oca.status]}
                            size="small"
                          />
                          {oca.billed_invoice && (
                            <Tooltip title="Esta OCA ya está facturada: no se modifica. Para tocarla, hay que anular esa factura en Facturación.">
                              <Chip
                                label={oca.billed_invoice.number ? `Facturada ${String(oca.billed_invoice.pos_number || 0).padStart(4, '0')}-${String(oca.billed_invoice.number).padStart(8, '0')}` : 'Facturada (borrador)'}
                                color="info" variant="outlined" size="small"
                              />
                            </Tooltip>
                          )}
                          {oca.sourceOca && (
                            <Chip
                              label={`Corrige a ${oca.sourceOca.number}`}
                              color="warning"
                              variant="outlined"
                              size="small"
                              sx={{ borderStyle: 'dashed', fontWeight: 'bold' }}
                            />
                          )}
                          {oca.status === 'aprobado' && oca.approved_img_url && (
                            <Tooltip title="Ver Comprobante Firmado">
                              <Box
                                component="span"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  openFile(oca.approved_img_url);
                                }}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter' || e.key === ' ') {
                                    e.stopPropagation();
                                    e.preventDefault();
                                    openFile(oca.approved_img_url);
                                  }
                                }}
                                role="button"
                                tabIndex={0}
                                sx={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  cursor: 'pointer',
                                  color: 'success.main',
                                  borderRadius: '50%',
                                  p: 0.5,
                                  '&:hover': {
                                    backgroundColor: 'success.light',
                                    opacity: 0.8,
                                  },
                                  outline: 'none',
                                }}
                              >
                                <VisibilityIcon fontSize="small" />
                              </Box>
                            </Tooltip>
                          )}
                          <Typography variant="caption" fontWeight="bold" color="text.secondary" sx={{ display: { xs: 'block', md: 'none' }, ml: 'auto' }}>
                            {oca.lines?.length || 0} líns.
                          </Typography>
                        </Box>
                        <Box display="flex" flexDirection={{ xs: 'column', md: 'row' }} gap={{ xs: 0.5, md: 2 }} alignItems={{ xs: 'flex-start', md: 'center' }} sx={{ minWidth: 0, maxWidth: '100%' }}>
                          <Typography variant="body2" color="text.secondary" noWrap sx={{ flexShrink: 0 }}>
                            📅 {new Date(oca.date).toLocaleDateString('es-AR')}
                          </Typography>
                          <Divider orientation="vertical" flexItem sx={{ display: { xs: 'none', md: 'block' } }} />
                          <Typography variant="body2" fontWeight="medium">
                            🏢 {oca.client?.razonSocial}
                          </Typography>
                          <Divider orientation="vertical" flexItem sx={{ display: { xs: 'none', md: 'block' } }} />
                          <Typography variant="body2" color="primary.main" noWrap sx={{ flexShrink: 0 }}>
                            👤 Sup: {oca.supervisor ? `${oca.supervisor.lastname}, ${oca.supervisor.name}` : '—'}
                          </Typography>
                          {oca.type === 'crane_hours' && (() => {
                            // El nombre del proyecto puede ser largo: se corta con "…" para que la
                            // fila no quede más ancha que la pantalla, y el tooltip lo muestra entero.
                            const projectLabel = oca.project ? `${oca.project.code || '—'} - ${oca.project.name || ''}` : '—';
                            return (
                              <>
                                <Divider orientation="vertical" flexItem sx={{ display: { xs: 'none', md: 'block' } }} />
                                <Tooltip title={oca.project ? projectLabel : ''}>
                                  <Typography variant="body2" noWrap sx={{ minWidth: 0, maxWidth: { xs: '100%', md: 320 } }}>
                                    📁 Proy:{' '}
                                    {oca.project && canSeeProjects ? (
                                      <MuiLink
                                        component={NextLink}
                                        href={`/dashboard/projects/${oca.project.id}`}
                                        underline="hover"
                                        onClick={(e: React.MouseEvent) => e.stopPropagation()}
                                        onFocus={(e: React.FocusEvent) => e.stopPropagation()}
                                      >
                                        {projectLabel}
                                      </MuiLink>
                                    ) : projectLabel}
                                  </Typography>
                                </Tooltip>
                              </>
                            );
                          })()}
                        </Box>
                      </Box>
                      <Typography variant="body2" fontWeight="bold" color="text.secondary" sx={{ display: { xs: 'none', md: 'block' } }}>
                        {oca.lines?.length || 0} línea(s)
                      </Typography>
                    </Box>
                  </AccordionSummary>

                  <AccordionDetails sx={{ borderTop: '1px solid', borderColor: 'divider', bgcolor: 'grey.50', p: 3 }}>
                    {/* Action Flow Panel */}
                    <Box display="flex" flexWrap="wrap" rowGap={1} columnGap={1} mb={3} alignItems="center">
                        {oca.status === 'pendiente' && (
                          <Button
                            variant="contained"
                            color="info"
                            startIcon={<PresentIcon />}
                            onClick={() => handlePresent(oca.id)}
                            size="small"
                          >
                            Presentar a Cliente
                          </Button>
                        )}
                        {oca.status === 'presentado' && (
                          <>
                            <Button
                              variant="contained"
                              color="success"
                              startIcon={<ApproveIcon />}
                              onClick={() => handleOpenApprove(oca)}
                              size="small"
                            >
                              Aprobar / Cargar Remito
                            </Button>
                            <Button
                              variant="contained"
                              color="error"
                              startIcon={<RejectIcon />}
                              onClick={() => handleOpenReject(oca.id)}
                              size="small"
                            >
                              Rechazar Remito
                            </Button>
                          </>
                        )}
                        {(oca.status === 'pendiente' || oca.status === 'presentado') && (
                          <Button
                            variant="outlined"
                            color="error"
                            startIcon={<AnnulIcon />}
                            onClick={() => handleOpenAnnul(oca.id)}
                            size="small"
                          >
                            Anular OCA
                          </Button>
                        )}
                        {oca.status === 'rechazado' && (
                          <Button
                            variant="contained"
                            color="warning"
                            startIcon={<CorrectIcon />}
                            onClick={() => handleCorrect(oca.id)}
                            size="small"
                          >
                            Corregir y Duplicar
                          </Button>
                        )}
                        {oca.status === 'aprobado' && oca.approved_img_url && (
                          <Button
                            variant="contained"
                            color="success"
                            startIcon={<VisibilityIcon />}
                            onClick={() => openFile(oca.approved_img_url)}
                            size="small"
                          >
                            Ver Comprobante
                          </Button>
                        )}
                        {oca.status === 'aprobado' && (
                          <Button
                            variant="text"
                            size="small"
                            onClick={() => handleToggleRequiresBudget(oca)}
                          >
                            {oca.requires_budget ? 'Requiere Presupuesto: Sí' : 'Requiere Presupuesto: No'}
                          </Button>
                        )}
                        <Button
                          variant="outlined"
                          startIcon={<PrintIcon />}
                          onClick={() => triggerPrint(oca)}
                          size="small"
                        >
                          Imprimir Remito
                        </Button>
                        {canSetOcaPrice && (
                          <>
                            <Button
                              variant="outlined"
                              startIcon={<EditIcon />}
                              onClick={() => handleOpenRateDialog(oca)}
                              size="small"
                            >
                              Cargar Precio
                            </Button>
                            {hasMaterials(oca) && (
                              <Button
                                variant="outlined"
                                startIcon={<EditIcon />}
                                onClick={() => handleOpenMaterialsDialog(oca)}
                                size="small"
                              >
                                {isMaterialsPriced(oca) ? 'Precio de Materiales' : 'Cargar Precio de Materiales'}
                              </Button>
                            )}
                            <Tooltip title={!isPriceLoaded(oca) ? (oca.type === 'man_hours' && oca.hourly_rate && hasMaterials(oca) ? 'Cargá el precio de los materiales primero' : 'Cargá el valor de la hora primero') : ''}>
                              <span>
                                <Button
                                  variant="outlined"
                                  startIcon={<PrintIcon />}
                                  onClick={() => setPrintBudgetOca(oca)}
                                  disabled={!isPriceLoaded(oca)}
                                  size="small"
                                >
                                  Imprimir Presupuesto
                                </Button>
                              </span>
                            </Tooltip>
                            {oca.status === 'aprobado' && oca.requires_budget && isPriceLoaded(oca) && (!oca.budget_status || oca.budget_status === 'pendiente') && (
                              <Button
                                variant="contained"
                                color="info"
                                startIcon={<PresentIcon />}
                                onClick={() => handlePresentBudget(oca)}
                                size="small"
                              >
                                Presentar Presupuesto
                              </Button>
                            )}
                            {oca.status === 'aprobado' && oca.requires_budget && oca.budget_status === 'presentado' && (
                              <>
                                <Button
                                  variant="contained"
                                  color="success"
                                  startIcon={<ApproveIcon />}
                                  onClick={() => handleOpenApproveBudget(oca)}
                                  size="small"
                                >
                                  Aprobar Presupuesto
                                </Button>
                                <Button
                                  variant="contained"
                                  color="error"
                                  startIcon={<RejectIcon />}
                                  onClick={() => handleOpenReject(oca.id, 'presupuesto')}
                                  size="small"
                                >
                                  Rechazar Presupuesto
                                </Button>
                              </>
                            )}
                            {oca.status === 'aprobado' && oca.requires_budget && oca.budget_status === 'aprobado' && (
                              <Chip label="Presupuesto aprobado" color="success" size="small" />
                            )}
                          </>
                        )}
                      {oca.status === 'pendiente' && (
                        <>
                          <Button
                            variant="outlined"
                            color="primary"
                            startIcon={<AddIcon />}
                            onClick={() => handleOpenAddEntries(oca)}
                            size="small"
                          >
                            Horas Pendientes
                          </Button>
                          <Button
                            variant="outlined"
                            color="secondary"
                            startIcon={<AddIcon />}
                            onClick={() => handleOpenAddManualLine(oca)}
                            size="small"
                          >
                            Línea Manual
                          </Button>
                          {oca.type === 'man_hours' && (
                            <Button
                              variant="outlined"
                              color="secondary"
                              startIcon={<AddIcon />}
                              onClick={() => handleOpenAddMaterial(oca)}
                              size="small"
                            >
                              Material
                            </Button>
                          )}
                        </>
                      )}
                    </Box>

                    {/* Alerts/Status information */}
                    {oca.status === 'rechazado' && oca.rejection_reason && (
                      <Alert severity="error" sx={{ mb: 3 }}>
                        <strong>Rechazado por el cliente/supervisor:</strong> {oca.rejection_reason}
                      </Alert>
                    )}

                    {oca.status === 'aprobado' && (
                      <Alert severity="success" sx={{ mb: 3 }}>
                        <strong>Aprobado y Firmado</strong>
                        {oca.approved_img_url ? (
                          <Box mt={1}>
                            <Button
                              variant="outlined"
                              size="small"
                              color="success"
                              onClick={() => openFile(oca.approved_img_url)}
                            >
                              Ver Comprobante Digital
                            </Button>
                          </Box>
                        ) : (
                          <Box mt={1.5} display="flex" alignItems="center" gap={1.5}>
                            <Typography variant="body2" color="text.secondary">
                              No se registró copia del remito firmado.
                            </Typography>
                            <Button
                              variant="outlined"
                              component="label"
                              color="primary"
                              size="small"
                              startIcon={<UploadIcon />}
                            >
                              Cargar Remito Firmado
                              <input
                                type="file"
                                hidden
                                onChange={async (e) => {
                                  const file = e.target.files?.[0];
                                  if (file) {
                                    try {
                                      setError('');
                                      setSuccess('');
                                      await OcaService.approve(oca.id, file);
                                      setSuccess('Remito firmado cargado correctamente');
                                      loadData();
                                    } catch (err) {
                                      setError(err instanceof Error ? err.message : 'Error al cargar el remito');
                                    }
                                  }
                                }}
                              />
                            </Button>
                          </Box>
                        )}
                      </Alert>
                    )}

                    {(oca.sourceOca || oca.source_oca_id) && (
                      <Alert severity="info" icon={<ChevronRightIcon />} sx={{ mb: 3 }}>
                        Este remito es una corrección del remito rechazado original {oca.sourceOca ? <strong>{oca.sourceOca.number}</strong> : ''}.
                      </Alert>
                    )}

                    {/* Lines list */}
                    <Box display="flex" justifyContent="space-between" alignItems="center" mb={1} flexWrap="wrap" gap={1}>
                      <Typography variant="subtitle2" fontWeight="bold">
                        Registros de Horas del Remito
                      </Typography>
                      {(() => {
                        const regularSum = oca.lines?.reduce((acc, l) => acc + Number(l.regular_hours || 0), 0) || 0;
                        const overtime50Sum = oca.lines?.reduce((acc, l) => acc + Number(l.overtime_50_hours || 0), 0) || 0;
                        const overtime100Sum = oca.lines?.reduce((acc, l) => acc + Number(l.overtime_100_hours || 0), 0) || 0;
                        const simplesSum = regularSum - overtime50Sum - overtime100Sum;
                        return (
                          <Typography variant="body2" color="text.secondary" fontWeight="medium">
                            Total: <strong>{regularSum.toFixed(1)}h</strong> (Simples: {simplesSum.toFixed(1)}h | 50%: {overtime50Sum.toFixed(1)}h | 100%: {overtime100Sum.toFixed(1)}h)
                          </Typography>
                        );
                      })()}
                    </Box>

                    {!isMobile ? (
                      <TableContainer component={Paper} elevation={0} sx={{ border: '1px solid', borderColor: 'divider', mb: 2 }}>
                        <Table size="small">
                          <TableHead sx={{ bgcolor: 'grey.100' }}>
                            <TableRow>
                              {oca.type === 'man_hours' ? (
                                <>
                                  <TableCell><strong>Empleado</strong></TableCell>
                                  <TableCell><strong>Fecha</strong></TableCell>
                                  <TableCell align="center"><strong>Horas Simples</strong></TableCell>
                                  <TableCell align="center"><strong>Extra 50%</strong></TableCell>
                                  <TableCell align="center"><strong>Extra 100%</strong></TableCell>
                                </>
                              ) : (
                                <>
                                  <TableCell><strong>Equipo / Vehículo</strong></TableCell>
                                  <TableCell><strong>Fecha</strong></TableCell>
                                  <TableCell align="center"><strong>Horas Simples</strong></TableCell>
                                  <TableCell align="center"><strong>Extra 50%</strong></TableCell>
                                  <TableCell align="center"><strong>Extra 100%</strong></TableCell>
                                </>
                              )}
                              <TableCell><strong>Tarea / Descripción</strong></TableCell>
                              {oca.status === 'pendiente' && <TableCell align="center"><strong>Acciones</strong></TableCell>}
                            </TableRow>
                          </TableHead>
                          <TableBody>
                            {sortedLines.map((line) => {
                              const totalLineHours = Number(line.regular_hours || 0);
                              const lineOvertime50 = Number(line.overtime_50_hours || 0);
                              const lineOvertime100 = Number(line.overtime_100_hours || 0);
                              const lineSimples = totalLineHours - lineOvertime50 - lineOvertime100;
                              return (
                                <TableRow key={line.id} hover>
                                  {oca.type === 'man_hours' ? (
                                    <>
                                      <TableCell>{line.employee?.lastname}, {line.employee?.name}</TableCell>
                                      <TableCell>{new Date(line.date + 'T12:00:00').toLocaleDateString('es-AR')}</TableCell>
                                      <TableCell align="center">{(Number(line.regular_hours) - Number(line.overtime_50_hours || 0) - Number(line.overtime_100_hours || 0)).toFixed(1)} h</TableCell>
                                      <TableCell align="center">{Number(line.overtime_50_hours).toFixed(1)} h</TableCell>
                                      <TableCell align="center">{Number(line.overtime_100_hours).toFixed(1)} h</TableCell>
                                    </>
                                  ) : (
                                    <>
                                      <TableCell>
                                        <Typography variant="body2" fontWeight="medium">
                                          {line.vehicle?.brand} {line.vehicle?.model}
                                        </Typography>
                                        <Typography variant="caption" sx={{ fontFamily: 'monospace' }} color="text.secondary">
                                          Patente: {line.vehicle?.plate}
                                        </Typography>
                                      </TableCell>
                                      <TableCell>{new Date(line.date + 'T12:00:00').toLocaleDateString('es-AR')}</TableCell>
                                      <TableCell align="center">{lineSimples.toFixed(1)} h</TableCell>
                                      <TableCell align="center">{lineOvertime50.toFixed(1)} h</TableCell>
                                      <TableCell align="center">{lineOvertime100.toFixed(1)} h</TableCell>
                                    </>
                                  )}
                                  <TableCell sx={{ minWidth: 250 }}>
                                    {oca.status === 'pendiente' || oca.status === 'rechazado' ? (
                                      <TextField
                                        fullWidth
                                        size="small"
                                        placeholder="Detallar tarea realizada..."
                                        value={modifiedLines[line.id] !== undefined ? modifiedLines[line.id] : (line.task || '')}
                                        onChange={(e) => handleLineTaskChange(line.id, e.target.value)}
                                      />
                                    ) : (
                                      line.task || '—'
                                    )}
                                  </TableCell>
                                  {oca.status === 'pendiente' && (
                                    <TableCell align="center">
                                      <Tooltip title="Editar Línea">
                                        <IconButton
                                          color="primary"
                                          size="small"
                                          onClick={() => handleOpenEditLine(oca, line)}
                                        >
                                          <EditIcon fontSize="small" />
                                        </IconButton>
                                      </Tooltip>
                                      <Tooltip title="Remover del Remito">
                                        <IconButton
                                          color="error"
                                          size="small"
                                          onClick={() => handleRemoveLine(oca.id, line.id)}
                                        >
                                          <RemoveIcon fontSize="small" />
                                        </IconButton>
                                      </Tooltip>
                                    </TableCell>
                                  )}
                                </TableRow>
                              );
                            })}
                          </TableBody>
                        </Table>
                      </TableContainer>
                    ) : (
                      <Box display="flex" flexDirection="column" gap={1.5} sx={{ mb: 2 }}>
                        {sortedLines.map((line) => {
                          return (
                            <Card key={line.id} variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
                              <Box display="flex" justifyContent="space-between" alignItems="flex-start" mb={1}>
                                <Box>
                                  {oca.type === 'man_hours' ? (
                                    <>
                                      <Typography variant="body2" fontWeight="bold">
                                        {line.employee?.lastname}, {line.employee?.name}
                                      </Typography>
                                      <Typography variant="caption" color="text.secondary">
                                        📅 {new Date(line.date + 'T12:00:00').toLocaleDateString('es-AR')}
                                      </Typography>
                                    </>
                                  ) : (
                                    <>
                                      <Typography variant="body2" fontWeight="bold">
                                        {line.vehicle?.brand} {line.vehicle?.model}
                                      </Typography>
                                      <Typography variant="caption" sx={{ fontFamily: 'monospace', display: 'block' }} color="text.secondary">
                                        Patente: {line.vehicle?.plate}
                                      </Typography>
                                      <Typography variant="caption" color="text.secondary" sx={{ mt: 0.5 }}>
                                        📅 {new Date(line.date + 'T12:00:00').toLocaleDateString('es-AR')}
                                      </Typography>
</>
                                  )}
                                </Box>
                                {oca.status === 'pendiente' && (
                                  <Box display="flex" gap={0.5}>
                                    <IconButton
                                      color="primary"
                                      size="small"
                                      onClick={() => handleOpenEditLine(oca, line)}
                                      sx={{ p: 0.5 }}
                                    >
                                      <EditIcon fontSize="small" />
                                    </IconButton>
                                    <IconButton
                                      color="error"
                                      size="small"
                                      onClick={() => handleRemoveLine(oca.id, line.id)}
                                      sx={{ p: 0.5 }}
                                    >
                                      <RemoveIcon fontSize="small" />
                                    </IconButton>
                                  </Box>
                                )}
                              </Box>
                              
                              <Divider sx={{ my: 1 }} />
                              
                              {oca.type === 'man_hours' ? (
                                <Grid container spacing={1} sx={{ mb: 1.5 }}>
                                  <Grid size={{ xs: 4 }}>
                                    <Typography variant="caption" color="text.secondary" display="block">Simples</Typography>
                                    <Typography variant="body2" fontWeight="medium">{(Number(line.regular_hours) - Number(line.overtime_50_hours || 0) - Number(line.overtime_100_hours || 0)).toFixed(1)}h</Typography>
                                  </Grid>
                                  <Grid size={{ xs: 4 }}>
                                    <Typography variant="caption" color="text.secondary" display="block">Extra 50%</Typography>
                                    <Typography variant="body2" fontWeight="medium">{Number(line.overtime_50_hours).toFixed(1)}h</Typography>
                                  </Grid>
                                  <Grid size={{ xs: 4 }}>
                                    <Typography variant="caption" color="text.secondary" display="block">Extra 100%</Typography>
                                    <Typography variant="body2" fontWeight="medium">{Number(line.overtime_100_hours).toFixed(1)}h</Typography>
                                  </Grid>
                                </Grid>
                              ) : (
                                <Grid container spacing={1} sx={{ mb: 1.5 }}>
                                  <Grid size={{ xs: 4 }}>
                                    <Typography variant="caption" color="text.secondary" display="block">Simples</Typography>
                                    <Typography variant="body2" fontWeight="bold" color="primary.main">
                                      {(Number(line.regular_hours || 0) - Number(line.overtime_50_hours || 0) - Number(line.overtime_100_hours || 0)).toFixed(1)}h
                                    </Typography>
                                  </Grid>
                                  <Grid size={{ xs: 4 }}>
                                    <Typography variant="caption" color="text.secondary" display="block">Extra 50%</Typography>
                                    <Typography variant="body2" fontWeight="medium">
                                      {Number(line.overtime_50_hours || 0).toFixed(1)}h
                                    </Typography>
                                  </Grid>
                                  <Grid size={{ xs: 4 }}>
                                    <Typography variant="caption" color="text.secondary" display="block">Extra 100%</Typography>
                                    <Typography variant="body2" fontWeight="medium">
                                      {Number(line.overtime_100_hours || 0).toFixed(1)}h
                                    </Typography>
                                  </Grid>
                                </Grid>
                              )}

                              <Box>
                                <Typography variant="caption" color="text.secondary" display="block">Tarea / Descripción</Typography>
                                {oca.status === 'pendiente' || oca.status === 'rechazado' ? (
                                  <TextField
                                    fullWidth
                                    size="small"
                                    placeholder="Detallar tarea realizada..."
                                    value={modifiedLines[line.id] !== undefined ? modifiedLines[line.id] : (line.task || '')}
                                    onChange={(e) => handleLineTaskChange(line.id, e.target.value)}
                                    sx={{ mt: 0.5 }}
                                  />
                                ) : (
                                  <Typography variant="body2" sx={{ mt: 0.5 }}>{line.task || '—'}</Typography>
                                )}
                              </Box>
                            </Card>
                          );
                        })}
                      </Box>
                    )}

                    {/* Saving lines actions */}
                    {hasModifications && (
                      <Box display="flex" justifyContent="flex-end" mt={1}>
                        <Button
                          variant="contained"
                          color="primary"
                          onClick={() => handleSaveLines(oca.id)}
                          disabled={savingLines}
                          size="small"
                        >
                          {savingLines ? 'Guardando...' : 'Guardar Cambios de Tareas'}
                        </Button>
                      </Box>
                    )}

                    {/* Materials list (man_hours only) */}
                    {oca.type === 'man_hours' && ((oca.materialItems && oca.materialItems.length > 0) || oca.status === 'pendiente') && (
                      <Box mt={2}>
                        <Typography variant="subtitle2" fontWeight="bold" mb={1}>
                          Materiales del Remito
                        </Typography>
                        {(!oca.materialItems || oca.materialItems.length === 0) ? (
                          <Typography variant="body2" color="text.secondary">
                            Sin materiales cargados todavía.
                          </Typography>
                        ) : !isMobile ? (
                          <TableContainer component={Paper} elevation={0} sx={{ border: '1px solid', borderColor: 'divider', mb: 1 }}>
                            <Table size="small">
                              <TableHead sx={{ bgcolor: 'grey.100' }}>
                                <TableRow>
                                  <TableCell><strong>Material</strong></TableCell>
                                  <TableCell align="center"><strong>Cantidad</strong></TableCell>
                                  <TableCell><strong>Unidad</strong></TableCell>
                                  <TableCell><strong>Notas</strong></TableCell>
                                  {oca.status === 'pendiente' && <TableCell align="center"><strong>Acciones</strong></TableCell>}
                                </TableRow>
                              </TableHead>
                              <TableBody>
                                {oca.materialItems.map((item) => (
                                  <TableRow key={item.id} hover>
                                    <TableCell>{item.description}</TableCell>
                                    <TableCell align="center">{Number(item.quantity).toLocaleString('es-AR')}</TableCell>
                                    <TableCell>{item.materialUnit?.label || '—'}</TableCell>
                                    <TableCell>{item.notes || '—'}</TableCell>
                                    {oca.status === 'pendiente' && (
                                      <TableCell align="center">
                                        <Tooltip title="Quitar Material">
                                          <IconButton
                                            color="error"
                                            size="small"
                                            onClick={() => handleRemoveMaterialItem(oca.id, item.id)}
                                          >
                                            <RemoveIcon fontSize="small" />
                                          </IconButton>
                                        </Tooltip>
                                      </TableCell>
                                    )}
                                  </TableRow>
                                ))}
                              </TableBody>
                            </Table>
                          </TableContainer>
                        ) : (
                          <Box display="flex" flexDirection="column" gap={1} sx={{ mb: 1 }}>
                            {oca.materialItems.map((item) => (
                              <Card key={item.id} variant="outlined" sx={{ p: 1.5, borderRadius: 2 }}>
                                <Box display="flex" justifyContent="space-between" alignItems="flex-start">
                                  <Box>
                                    <Typography variant="body2" fontWeight="bold">{item.description}</Typography>
                                    <Typography variant="caption" color="text.secondary">
                                      {Number(item.quantity).toLocaleString('es-AR')} {item.materialUnit?.label || ''}
                                    </Typography>
                                    {item.notes && (
                                      <Typography variant="caption" color="text.secondary" display="block">{item.notes}</Typography>
                                    )}
                                  </Box>
                                  {oca.status === 'pendiente' && (
                                    <IconButton
                                      color="error"
                                      size="small"
                                      onClick={() => handleRemoveMaterialItem(oca.id, item.id)}
                                      sx={{ p: 0.5 }}
                                    >
                                      <RemoveIcon fontSize="small" />
                                    </IconButton>
                                  )}
                                </Box>
                              </Card>
                            ))}
                          </Box>
                        )}
                      </Box>
                    )}

                    {/* Brief notes if any */}
                    {oca.notes && (
                      <Box mt={2}>
                        <Typography variant="caption" color="text.secondary">
                          <strong>Observaciones internas:</strong> {oca.notes}
                        </Typography>
                      </Box>
                    )}
                  </AccordionDetails>
                </Accordion>
              );
            })}
          </Stack>
        )}

        {/* Generate OCA Dialog */}
        <AppDialog open={openCreateDialog} onClose={() => setOpenCreateDialog(false)} maxWidth="md" fullWidth>
          <form onSubmit={handleCreateOca}>
            <DialogTitle>Generar Nuevo Remito / OCA</DialogTitle>
            <DialogContent dividers>
              <Stack spacing={3}>
                <Typography variant="body2" color="text.secondary">
                  Seleccione el cliente para listar las horas en planta aprobadas y pendientes de facturación de esta quincena.
                </Typography>
                
                <FormControl fullWidth size="small">
                  <InputLabel>Cliente *</InputLabel>
                  <Select
                    value={createClientId}
                    label="Cliente *"
                    required
                    onChange={(e) => handleClientChangeForCreate(e.target.value as number | '')}
                  >
                    <MenuItem value="">— Seleccionar Cliente —</MenuItem>
                    {clients.map(c => (
                      <MenuItem key={c.id} value={c.id}>{c.razonSocial}</MenuItem>
                    ))}
                  </Select>
                </FormControl>

                {createClientId && (typeKey === 'crane_hours' || pendingEntries.length > 0) && (
                  <Stack spacing={2}>
                    {/* Supervisor Filter (visible for both man_hours and crane_hours) */}
                    <FormControl fullWidth size="small">
                      <InputLabel>{typeKey === 'crane_hours' ? 'Seleccionar Supervisor' : 'Filtrar por Supervisor'}</InputLabel>
                      <Select
                        value={filterSupervisorId}
                        label={typeKey === 'crane_hours' ? 'Seleccionar Supervisor' : 'Filtrar por Supervisor'}
                        onChange={(e) => {
                          setFilterSupervisorId((e.target.value as unknown) === '' ? '' : Number(e.target.value));
                          setSelectedEntryIds([]);
                        }}
                      >
                        <MenuItem value="">{typeKey === 'crane_hours' ? '— Ninguno —' : '— Todos los Supervisores —'}</MenuItem>
                        {typeKey === 'crane_hours'
                          ? clientSupervisors.map(s => (
                              <MenuItem key={s.id} value={s.id}>{s.lastname}, {s.name}</MenuItem>
                            ))
                          : Array.from(
                              new Map(
                                pendingEntries
                                  .filter(entry => entry.supervisor)
                                  .map(entry => [entry.supervisor!.id, entry.supervisor!])
                              ).values()
                            ).map(s => (
                              <MenuItem key={s.id} value={s.id}>{s.lastname}, {s.name}</MenuItem>
                            ))
                        }
                      </Select>
                    </FormControl>

                    {/* Project Filter (only for crane_hours) */}
                    {typeKey === 'crane_hours' && (
                      <FormControl fullWidth size="small">
                        <InputLabel>Seleccionar Proyecto</InputLabel>
                        <Select
                          value={filterProjectId}
                          label="Seleccionar Proyecto"
                          onChange={(e) => {
                            setFilterProjectId((e.target.value as unknown) === '' ? '' : Number(e.target.value));
                            setSelectedEntryIds([]);
                          }}
                        >
                          <MenuItem value="">— Todos los Proyectos / Ninguno —</MenuItem>
                          {clientProjects.map(p => (
                            <MenuItem key={p.id} value={p.id}>{formatProjectOptionLabel(p, `[${p.code}] ${p.name}`)}</MenuItem>
                          ))}
                        </Select>
                      </FormControl>
                    )}

                    {/* Date Range Filter (both types) */}
                    <Box display="flex" gap={2}>
                      <TextField
                        label="Fecha Desde"
                        type="date"
                        fullWidth
                        size="small"
                        InputLabelProps={{ shrink: true }}
                        value={filterDateFrom}
                        onChange={(e) => {
                          setFilterDateFrom(e.target.value);
                          setSelectedEntryIds([]);
                        }}
                      />
                      <TextField
                        label="Fecha Hasta"
                        type="date"
                        fullWidth
                        size="small"
                        InputLabelProps={{ shrink: true }}
                        value={filterDateTo}
                        onChange={(e) => {
                          setFilterDateTo(e.target.value);
                          setSelectedEntryIds([]);
                        }}
                      />
                    </Box>
                  </Stack>
                )}

                {loadingPending ? (
                  <Box display="flex" justifyContent="center" py={4}>
                    <GearSpinner />
                  </Box>
                ) : createClientId && pendingEntries.length === 0 && typeKey === 'man_hours' ? (
                  <Alert severity="info">
                    No se encontraron horas en planta aprobadas y pendientes de remito para el cliente seleccionado en esta pestaña.
                  </Alert>
                ) : createClientId ? (
                  <Box>
                    {typeKey === 'crane_hours' && pendingEntries.length === 0 && (
                      <Alert severity="info" sx={{ mb: 2 }}>
                        No se encontraron horas de grúa/equipos aprobadas y pendientes de remito para el cliente seleccionado. El remito se generará sin horas asociadas.
                      </Alert>
                    )}

                    {pendingEntries.length > 0 && (
                      <>
                        <Box display="flex" justifyContent="space-between" alignItems="center" mb={1}>
                          <Typography variant="subtitle2" fontWeight="bold">
                            Seleccionar Horas ({selectedEntryIds.length} de {visibleEntries.length} visibles)
                          </Typography>
                          <Button size="small" onClick={handleSelectAllEntries}>
                            {allVisibleSelected ? 'Deseleccionar Todas' : 'Seleccionar Todas'}
                          </Button>
                        </Box>

                        {!isMobile ? (
                          <TableContainer component={Paper} variant="outlined" sx={{ maxHeight: 300, overflow: 'auto' }}>
                            <Table size="small" stickyHeader>
                              <TableHead>
                                <TableRow>
                                  <TableCell padding="checkbox">
                                    <Checkbox
                                      checked={allVisibleSelected}
                                      indeterminate={!allVisibleSelected && visibleEntries.some(e => selectedEntryIds.includes(e.id))}
                                      onChange={handleSelectAllEntries}
                                    />
                                  </TableCell>
                                  <TableCell><strong>Fecha</strong></TableCell>
                                  {typeKey === 'man_hours' ? (
                                    <>
                                      <TableCell><strong>Empleado</strong></TableCell>
                                      <TableCell><strong>Supervisor</strong></TableCell>
                                    </>
                                  ) : (
                                    <>
                                      <TableCell><strong>Proyecto</strong></TableCell>
                                      <TableCell><strong>Grúa / Vehículo</strong></TableCell>
                                    </>
                                  )}
                                  <TableCell align="center"><strong>Horas</strong></TableCell>
                                  <TableCell><strong>Concepto</strong></TableCell>
                                </TableRow>
                              </TableHead>
                              <TableBody>
                                {visibleEntries.map((entry) => {
                                  const isSelected = selectedEntryIds.includes(entry.id);
                                  return (
                                    <TableRow
                                      key={entry.id}
                                      hover
                                      onClick={() => handleSelectEntry(entry.id)}
                                      role="checkbox"
                                      selected={isSelected}
                                      sx={{ cursor: 'pointer' }}
                                    >
                                      <TableCell padding="checkbox">
                                        <Checkbox checked={isSelected} />
                                      </TableCell>
                                      <TableCell>{new Date(entry.date + 'T12:00:00').toLocaleDateString('es-AR')}</TableCell>
                                      {typeKey === 'man_hours' ? (
                                        <>
                                          <TableCell>{entry.employee?.lastname}, {entry.employee?.name}</TableCell>
                                          <TableCell>
                                            {entry.supervisor
                                              ? `${entry.supervisor.lastname}, ${entry.supervisor.name}`
                                              : '—'}
                                          </TableCell>
                                        </>
                                      ) : (
                                        <>
                                          <TableCell>
                                            <Typography variant="body2">{entry.project?.name}</Typography>
                                            <Typography variant="caption" color="text.secondary" display="block">
                                              👤 Sup: {entry.supervisor ? `${entry.supervisor.lastname}, ${entry.supervisor.name}` : '—'}
                                            </Typography>
                                          </TableCell>
                                          <TableCell>
                                            {entry.vehicle
                                              ? `${entry.vehicle.brand} (${entry.vehicle.plate})`
                                              : '—'}
                                          </TableCell>
                                        </>
                                      )}
                                      <TableCell align="center">
                                        {`${Number(entry.regular_hours).toFixed(1)}h`}
                                      </TableCell>
                                      <TableCell>{entry.concept?.name}</TableCell>
                                    </TableRow>
                                  );
                                })}
                              </TableBody>
                            </Table>
                          </TableContainer>
                        ) : (
                          <Box display="flex" flexDirection="column" gap={1.5} sx={{ maxHeight: 300, overflow: 'auto', p: 0.5 }}>
                            {visibleEntries.map((entry) => {
                              const isSelected = selectedEntryIds.includes(entry.id);
                              const displayHours = `${Number(entry.regular_hours).toFixed(1)}h`;
                              
                              return (
                                <Paper
                                  key={entry.id}
                                  variant="outlined"
                                  onClick={() => handleSelectEntry(entry.id)}
                                  sx={{
                                    p: 1.5,
                                    borderRadius: 2,
                                    cursor: 'pointer',
                                    borderColor: isSelected ? 'primary.main' : 'divider',
                                    bgcolor: isSelected ? 'action.selected' : 'background.paper',
                                    display: 'flex',
                                    alignItems: 'flex-start',
                                    gap: 1
                                  }}
                                >
                                  <Checkbox checked={isSelected} sx={{ p: 0, mt: 0.5 }} />
                                  <Box flex={1}>
                                    <Box display="flex" justifyContent="space-between" mb={0.5}>
                                      <Typography variant="caption" color="text.secondary">
                                        📅 {new Date(entry.date + 'T12:00:00').toLocaleDateString('es-AR')}
                                      </Typography>
                                      <Chip label={displayHours} size="small" color="primary" variant="outlined" sx={{ height: 20, fontSize: '0.75rem' }} />
                                    </Box>
                                    
                                    {typeKey === 'man_hours' ? (
                                      <>
                                        <Typography variant="body2" fontWeight="bold">
                                          {entry.employee?.lastname}, {entry.employee?.name}
                                        </Typography>
                                        <Typography variant="caption" color="text.secondary" display="block">
                                          👤 Sup: {entry.supervisor ? `${entry.supervisor.lastname}, ${entry.supervisor.name}` : '—'}
                                        </Typography>
                                      </>
                                    ) : (
                                      <>
                                        <Typography variant="body2" fontWeight="bold">
                                          📁 Proy: {entry.project?.name}
                                        </Typography>
                                        <Typography variant="caption" color="text.secondary" display="block">
                                          🚜 Grúa: {entry.vehicle ? `${entry.vehicle.brand} (${entry.vehicle.plate})` : '—'}
                                        </Typography>
                                        <Typography variant="caption" color="text.secondary" display="block">
                                          👤 Sup: {entry.supervisor ? `${entry.supervisor.lastname}, ${entry.supervisor.name}` : '—'}
                                        </Typography>
                                      </>
                                    )}
                                    <Typography variant="caption" color="text.secondary" display="block" sx={{ fontStyle: 'italic', mt: 0.5 }}>
                                      Concepto: {entry.concept?.name || '—'}
                                    </Typography>
                                  </Box>
                                </Paper>
                              );
                            })}
                          </Box>
                        )}
                      </>
                    )}

                    <Box mt={2}>
                      <TextField
                        label="Observaciones Internas (Opcional)"
                        fullWidth
                        multiline
                        rows={2}
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                      />
                    </Box>

                    {/* Constraint Alert Info */}
                    <Box mt={2}>
                      <Alert severity="info" icon={<HelpIcon />}>
                        {typeKey === 'man_hours' 
                          ? 'Información: Las horas se agruparán en un remito bajo el Supervisor seleccionado. Solo se permite seleccionar horas de un mismo supervisor a la vez.'
                          : 'Información: Las horas de grúa se agruparán bajo el Proyecto seleccionado. Solo se permite seleccionar horas de un mismo proyecto a la vez.'
                        }
                      </Alert>
                    </Box>
                  </Box>
                ) : null}
              </Stack>
            </DialogContent>
            <DialogActions>
              <Button onClick={() => setOpenCreateDialog(false)}>Cancelar</Button>
              <Button
                type="submit"
                variant="contained"
                disabled={
                  typeKey === 'man_hours'
                    ? selectedEntryIds.length === 0
                    : !createClientId
                }
              >
                Generar OCA
              </Button>
            </DialogActions>
          </form>
        </AppDialog>

        {/* Add Entries to existing Dialog */}
        <AppDialog open={openAddEntriesDialog} onClose={() => setOpenAddEntriesDialog(false)} maxWidth="sm" fullWidth>
          <DialogTitle>Agregar Horas al Remito {addEntriesOca?.number}</DialogTitle>
          <DialogContent dividers>
            {loadingPending ? (
              <Box display="flex" justifyContent="center" py={4}><GearSpinner /></Box>
            ) : pendingEntries.length === 0 ? (
              <Alert severity="info">No se encontraron más horas compatibles pendientes de facturación para este cliente/supervisor.</Alert>
            ) : (
              <Stack spacing={2}>
                <Box display="flex" justifyContent="space-between" alignItems="center">
                  <Typography variant="body2" color="text.secondary">
                    Seleccionadas {selectedEntryIds.length} de {visibleEntries.length} visibles
                  </Typography>
                  <Button size="small" onClick={handleSelectAllEntries} sx={{ textTransform: 'none' }}>
                    {allVisibleSelected ? 'Deseleccionar Todas' : 'Seleccionar Todas'}
                  </Button>
                </Box>
                
                {/* Add Entries Dialog Date Range Filter (both types) */}
                {pendingEntries.length > 0 && (
                  <Box display="flex" gap={2}>
                    <TextField
                      label="Fecha Desde"
                      type="date"
                      fullWidth
                      size="small"
                      InputLabelProps={{ shrink: true }}
                      value={filterDateFrom}
                      onChange={(e) => {
                        setFilterDateFrom(e.target.value);
                        setSelectedEntryIds([]);
                      }}
                    />
                    <TextField
                      label="Fecha Hasta"
                      type="date"
                      fullWidth
                      size="small"
                      InputLabelProps={{ shrink: true }}
                      value={filterDateTo}
                      onChange={(e) => {
                        setFilterDateTo(e.target.value);
                        setSelectedEntryIds([]);
                      }}
                    />
                  </Box>
                )}

                {/* Add Entries Dialog Supervisor Filter for crane_hours */}
                {typeKey === 'crane_hours' && pendingEntries.length > 0 && (
                  <FormControl fullWidth size="small">
                    <InputLabel>Filtrar por Supervisor</InputLabel>
                    <Select
                      value={filterSupervisorId}
                      label="Filtrar por Supervisor"
                      onChange={(e) => {
                        setFilterSupervisorId((e.target.value as unknown) === '' ? '' : Number(e.target.value));
                        setSelectedEntryIds([]);
                      }}
                    >
                      <MenuItem value="">— Todos los Supervisores —</MenuItem>
                      {Array.from(
                        new Map(
                          pendingEntries
                            .filter(entry => entry.supervisor)
                            .map(entry => [entry.supervisor!.id, entry.supervisor!])
                        ).values()
                      ).map(s => (
                        <MenuItem key={s.id} value={s.id}>{s.lastname}, {s.name}</MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                )}

                {/* Add Entries Dialog Project Filter for crane_hours */}
                {typeKey === 'crane_hours' && pendingEntries.length > 0 && (
                  <FormControl fullWidth size="small">
                    <InputLabel>Filtrar por Proyecto</InputLabel>
                    <Select
                      value={filterProjectId}
                      label="Filtrar por Proyecto"
                      onChange={(e) => {
                        setFilterProjectId((e.target.value as unknown) === '' ? '' : Number(e.target.value));
                        setSelectedEntryIds([]);
                      }}
                    >
                      <MenuItem value="">— Todos los Proyectos —</MenuItem>
                      {Array.from(
                        new Map(
                          pendingEntries
                            .filter(entry => entry.project)
                            .map(entry => [entry.project!.id, entry.project!])
                        ).values()
                      ).map(p => (
                        <MenuItem key={p.id} value={p.id}>{formatProjectOptionLabel(p, `[${p.code}] ${p.name}`)}</MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                )}


                {!isMobile ? (
                  <TableContainer component={Paper} variant="outlined" sx={{ maxHeight: 250 }}>
                    <Table size="small" stickyHeader>
                      <TableHead>
                        <TableRow>
                          <TableCell padding="checkbox">
                            <Checkbox
                              checked={allVisibleSelected}
                              indeterminate={!allVisibleSelected && visibleEntries.some(e => selectedEntryIds.includes(e.id))}
                              onChange={handleSelectAllEntries}
                            />
                          </TableCell>
                          <TableCell><strong>Fecha</strong></TableCell>
                          {typeKey === 'man_hours' ? (
                            <TableCell><strong>Empleado</strong></TableCell>
                          ) : (
                            <TableCell><strong>Grúa / Vehículo</strong></TableCell>
                          )}
                          <TableCell align="center"><strong>Horas</strong></TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {visibleEntries.map((entry) => {
                          const isSelected = selectedEntryIds.includes(entry.id);
                          return (
                            <TableRow key={entry.id} hover onClick={() => handleSelectEntry(entry.id)} sx={{ cursor: 'pointer' }}>
                              <TableCell padding="checkbox"><Checkbox checked={isSelected} /></TableCell>
                              <TableCell>{new Date(entry.date + 'T12:00:00').toLocaleDateString('es-AR')}</TableCell>
                              {typeKey === 'man_hours' ? (
                                <TableCell>{entry.employee?.lastname}, {entry.employee?.name}</TableCell>
                              ) : (
                                <TableCell>
                                  <Typography variant="body2">{entry.vehicle?.brand} ({entry.vehicle?.plate})</Typography>
                                  <Typography variant="caption" color="text.secondary" display="block">
                                    👤 Sup: {entry.supervisor ? `${entry.supervisor.lastname}, ${entry.supervisor.name}` : '—'}
                                  </Typography>
                                </TableCell>
                              )}
                              <TableCell align="center">
                                {`${Number(entry.regular_hours).toFixed(1)}h`}
                              </TableCell>
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                  </TableContainer>
                ) : (
                  <Box display="flex" flexDirection="column" gap={1.5} sx={{ maxHeight: 250, overflow: 'auto', p: 0.5 }}>
                    {visibleEntries.map((entry) => {
                      const isSelected = selectedEntryIds.includes(entry.id);
                      const displayHours = `${Number(entry.regular_hours).toFixed(1)}h`;
                      
                      return (
                        <Paper
                          key={entry.id}
                          variant="outlined"
                          onClick={() => handleSelectEntry(entry.id)}
                          sx={{
                            p: 1.5,
                            borderRadius: 2,
                            cursor: 'pointer',
                            borderColor: isSelected ? 'primary.main' : 'divider',
                            bgcolor: isSelected ? 'action.selected' : 'background.paper',
                            display: 'flex',
                            alignItems: 'flex-start',
                            gap: 1
                          }}
                        >
                          <Checkbox checked={isSelected} sx={{ p: 0, mt: 0.5 }} />
                          <Box flex={1}>
                            <Box display="flex" justifyContent="space-between" mb={0.5}>
                              <Typography variant="caption" color="text.secondary">
                                📅 {new Date(entry.date + 'T12:00:00').toLocaleDateString('es-AR')}
                              </Typography>
                              <Chip label={displayHours} size="small" color="primary" variant="outlined" sx={{ height: 20, fontSize: '0.75rem' }} />
                            </Box>
                            
                            {typeKey === 'man_hours' ? (
                              <Typography variant="body2" fontWeight="bold">
                                {entry.employee?.lastname}, {entry.employee?.name}
                              </Typography>
                            ) : (
                              <>
                                <Typography variant="body2" fontWeight="bold">
                                  {entry.vehicle?.brand} ({entry.vehicle?.plate})
                                </Typography>
                                <Typography variant="caption" color="text.secondary" display="block">
                                  👤 Sup: {entry.supervisor ? `${entry.supervisor.lastname}, ${entry.supervisor.name}` : '—'}
                                </Typography>
                              </>
                            )}
                          </Box>
                        </Paper>
                      );
                    })}
                  </Box>
                )}
              </Stack>
            )}
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setOpenAddEntriesDialog(false)}>Cancelar</Button>
            <Button onClick={handleAddEntriesSubmit} variant="contained" disabled={selectedEntryIds.length === 0}>
              Agregar Seleccionados
            </Button>
          </DialogActions>
        </AppDialog>

        {/* Reject Dialog */}
        <AppDialog open={rejectDialog.open} onClose={() => setRejectDialog({ open: false, ocaId: null, kind: 'remito' })} maxWidth="xs" fullWidth>
          <DialogTitle>{rejectDialog.kind === 'presupuesto' ? 'Rechazar Presupuesto' : 'Rechazar Remito / OCA'}</DialogTitle>
          <DialogContent dividers>
            <Stack spacing={2}>
              <Typography variant="body2" color="text.secondary">
                {rejectDialog.kind === 'presupuesto'
                  ? 'Administración del cliente objetó la cantidad de horas declaradas. Esto rechaza toda la OCA (aunque ya esté aprobada) y libera los registros de horas para poder corregirlas — vas a tener que volver a presentarla al supervisor y volver a presentar el presupuesto.'
                  : 'Por favor, ingrese el motivo del rechazo del supervisor de cliente. Esto liberará los registros de horas del remito para que puedan ser modificados si fuera necesario.'}
              </Typography>
              <TextField
                label="Motivo del Rechazo *"
                required
                fullWidth
                multiline
                rows={3}
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
              />
            </Stack>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setRejectDialog({ open: false, ocaId: null, kind: 'remito' })}>Cancelar</Button>
            <Button onClick={handleReject} variant="contained" color="error">Rechazar</Button>
          </DialogActions>
        </AppDialog>

        {/* Approve Dialog */}
        <AppDialog open={approveDialog.open} onClose={() => setApproveDialog({ open: false, ocaId: null, ocaType: null })} maxWidth="xs" fullWidth>
          <DialogTitle>Aprobar y Registrar Remito Firmado</DialogTitle>
          <DialogContent dividers>
            <Stack spacing={2}>
              <Typography variant="body2" color="text.secondary">
                Suba una copia digitalizada del remito físico firmado por el supervisor del cliente para dar conformidad final al servicio.
              </Typography>
              <Box sx={{ mt: 1 }}>
                <Button variant="outlined" component="label" startIcon={<UploadIcon />} size="small">
                  {signedFile ? signedFile.name : 'Seleccionar Archivo (Imagen / PDF)'}
                  <input type="file" hidden onChange={(e) => setSignedFile(e.target.files?.[0] || null)} />
                </Button>
              </Box>
              <FormControlLabel
                control={
                  <Checkbox
                    checked={approveRequiresBudget}
                    onChange={(e) => setApproveRequiresBudget(e.target.checked)}
                  />
                }
                label="Requiere presupuesto (se le va a presentar a administración del cliente)"
              />
            </Stack>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setApproveDialog({ open: false, ocaId: null, ocaType: null })}>Cancelar</Button>
            <Button onClick={handleApprove} variant="contained" color="success">Aprobar Remito</Button>
          </DialogActions>
        </AppDialog>

        {/* Annul Dialog */}
        <AppDialog open={annulDialog.open} onClose={() => setAnnulDialog({ open: false, ocaId: null })} maxWidth="xs" fullWidth>
          <DialogTitle>Anular Remito / OCA</DialogTitle>
          <DialogContent dividers>
            <Stack spacing={2}>
              <Typography variant="body2" color="error.main" fontWeight="medium">
                Esta acción es irreversible y liberará todas las horas asociadas a este remito para que puedan asignarse a un nuevo remito.
              </Typography>
              <TextField
                label="Motivo de la Anulación"
                fullWidth
                multiline
                rows={3}
                value={annulReason}
                onChange={(e) => setAnnulReason(e.target.value)}
                placeholder="Opcional..."
              />
            </Stack>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setAnnulDialog({ open: false, ocaId: null })}>Cancelar</Button>
            <Button onClick={handleAnnul} variant="contained" color="error">Anular Remito</Button>
          </DialogActions>
        </AppDialog>

        {/* Cargar Precio (valor de referencia OCA) Dialog */}
        <AppDialog open={rateDialog.open} onClose={() => setRateDialog({ open: false, oca: null, hourly_rate: '', vehicleRates: [] })} maxWidth="xs" fullWidth>
          <DialogTitle>Valor de referencia de la hora</DialogTitle>
          <DialogContent dividers>
            <Stack spacing={2} sx={{ mt: 1 }}>
              <Typography variant="body2" color="text.secondary">
                Se usa para armar el &quot;Presupuesto&quot; de esta OCA — un valor de referencia
                independiente del que se usa en el módulo de Presupuestos de obra.
              </Typography>
              {rateDialog.oca?.type === 'man_hours' ? (
                <>
                  <CurrencyInput
                    label="Valor hora"
                    fullWidth
                    value={rateDialog.hourly_rate === '' ? null : rateDialog.hourly_rate}
                    onChange={(value) => setRateDialog({ ...rateDialog, hourly_rate: value === null ? '' : String(value) })}
                  />
                  {rateDialog.oca && (
                    <Button size="small" onClick={() => handleOpenRateHistory()} sx={{ alignSelf: 'flex-start' }}>
                      Ver historial de este cliente
                    </Button>
                  )}
                </>
              ) : (
                <Stack spacing={2}>
                  {rateDialog.vehicleRates.map((vr, idx) => (
                    <Box key={vr.vehicle_id}>
                      <Typography variant="body2" fontWeight="bold">{vr.label}</Typography>
                      <Stack direction="row" spacing={1} alignItems="center">
                        <CurrencyInput
                          label="Valor hora"
                          fullWidth
                          size="small"
                          value={vr.hourly_rate === '' ? null : vr.hourly_rate}
                          onChange={(value) => {
                            const vehicleRates = [...rateDialog.vehicleRates];
                            vehicleRates[idx] = { ...vehicleRates[idx], hourly_rate: value === null ? '' : String(value) };
                            setRateDialog({ ...rateDialog, vehicleRates });
                          }}
                        />
                        <Button size="small" onClick={() => handleOpenRateHistory(vr.vehicle_id)}>
                          Historial
                        </Button>
                      </Stack>
                    </Box>
                  ))}
                  {rateDialog.vehicleRates.length === 0 && (
                    <Typography color="text.secondary">Esta OCA no tiene vehículos cargados.</Typography>
                  )}
                </Stack>
              )}
            </Stack>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setRateDialog({ open: false, oca: null, hourly_rate: '', vehicleRates: [] })}>Cancelar</Button>
            <Button onClick={handleSubmitRate} variant="contained">Guardar</Button>
          </DialogActions>
        </AppDialog>

        {/* Precio general de los materiales de la OCA (FLOWS.md §99) */}
        <AppDialog open={materialsDialog.open} onClose={() => setMaterialsDialog(closedMaterialsDialog)} maxWidth="xs" fullWidth>
          <DialogTitle>Precio de materiales</DialogTitle>
          <DialogContent dividers>
            <Stack spacing={2} sx={{ mt: 1 }}>
              <Typography variant="body2" color="text.secondary">
                Un solo precio para todos los materiales de la OCA, más un margen. En el presupuesto el cliente
                ve la lista de materiales y el total con el margen ya sumado.
              </Typography>
              <Box>
                <Typography variant="caption" color="text.secondary">Materiales de la OCA</Typography>
                {(materialsDialog.oca?.materialItems || []).map((item) => (
                  <Typography key={item.id} variant="body2">
                    {item.description} — {Number(item.quantity).toLocaleString('es-AR')} {item.materialUnit?.label || ''}
                  </Typography>
                ))}
              </Box>
              <CurrencyInput
                label="Precio de los materiales"
                fullWidth
                value={materialsDialog.cost === '' ? null : materialsDialog.cost}
                onChange={(value) => setMaterialsDialog({ ...materialsDialog, cost: value === null ? '' : String(value) })}
              />
              <ToggleButtonGroup
                exclusive
                size="small"
                fullWidth
                value={materialsDialog.marginType}
                onChange={(_, value) => {
                  if (!value || value === materialsDialog.marginType) return;
                  // Al cambiar de % a $ (o al revés) se pasa a lo equivalente, así no se pierde lo cargado.
                  const preview = materialsPreview();
                  setMaterialsDialog({
                    ...materialsDialog,
                    marginType: value,
                    marginValue: String(value === 'amount' ? preview.margin : Math.round(preview.equivalentPercent * 100) / 100),
                  });
                }}
              >
                <ToggleButton value="percent">Margen en %</ToggleButton>
                <ToggleButton value="amount">Margen en $</ToggleButton>
              </ToggleButtonGroup>
              {materialsDialog.marginType === 'percent' ? (
                <TextField
                  label="Margen %"
                  type="number"
                  fullWidth
                  value={materialsDialog.marginValue}
                  inputProps={{ min: 0, step: 'any' }}
                  onChange={(e) => setMaterialsDialog({ ...materialsDialog, marginValue: e.target.value })}
                />
              ) : (
                <CurrencyInput
                  label="Margen en monto"
                  fullWidth
                  value={materialsDialog.marginValue === '' ? null : materialsDialog.marginValue}
                  onChange={(value) => setMaterialsDialog({ ...materialsDialog, marginValue: value === null ? '' : String(value) })}
                />
              )}
              <Box>
                <Typography variant="body2" color="text.secondary">
                  {materialsDialog.marginType === 'percent'
                    ? `Margen: $${materialsPreview().margin.toLocaleString('es-AR', { minimumFractionDigits: 2 })}`
                    : `Equivale a ${materialsPreview().equivalentPercent.toLocaleString('es-AR', { maximumFractionDigits: 2 })}% sobre el precio`}
                </Typography>
                <Typography variant="subtitle1" fontWeight="bold">
                  Total con margen: ${materialsPreview().total.toLocaleString('es-AR', { minimumFractionDigits: 2 })}
                </Typography>
              </Box>
            </Stack>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setMaterialsDialog(closedMaterialsDialog)}>Cancelar</Button>
            <Button onClick={handleSubmitMaterials} variant="contained">Guardar</Button>
          </DialogActions>
        </AppDialog>

        {/* Historial del valor de referencia por cliente */}
        <AppDialog open={rateHistoryDialog.open} onClose={() => setRateHistoryDialog({ open: false, entries: [] })} maxWidth="xs" fullWidth>
          <DialogTitle>Historial de valor de referencia</DialogTitle>
          <DialogContent dividers>
            {rateHistoryDialog.entries.length === 0 ? (
              <Typography color="text.secondary">Sin cambios registrados todavía.</Typography>
            ) : (
              <Stack spacing={1}>
                {rateHistoryDialog.entries.map((entry) => (
                  <Box key={entry.id} display="flex" justifyContent="space-between">
                    <Typography variant="body2">
                      {new Date(entry.createdAt).toLocaleDateString('es-AR')}
                      {entry.changedBy ? ` — ${entry.changedBy.lastname}, ${entry.changedBy.name}` : ''}
                    </Typography>
                    <Typography variant="body2" fontWeight="bold">${Number(entry.hourly_rate).toLocaleString('es-AR')}</Typography>
                  </Box>
                ))}
              </Stack>
            )}
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setRateHistoryDialog({ open: false, entries: [] })}>Cerrar</Button>
          </DialogActions>
        </AppDialog>

        {/* Aprobar Presupuesto (administración del cliente) Dialog */}
        <AppDialog open={approveBudgetDialog.open} onClose={() => setApproveBudgetDialog({ open: false, oca: null, supervisors: [], approvedBySupervisorId: '' })} maxWidth="xs" fullWidth>
          <DialogTitle>Aprobar Presupuesto</DialogTitle>
          <DialogContent dividers>
            <Stack spacing={2} sx={{ mt: 1 }}>
              <Typography variant="body2" color="text.secondary">
                Confirma que administración del cliente dio conformidad al presupuesto presentado.
              </Typography>
              <ClientContactSelect
                size="medium"
                contacts={approveBudgetDialog.supervisors}
                value={approveBudgetDialog.approvedBySupervisorId === '' ? null : approveBudgetDialog.approvedBySupervisorId}
                onChange={(contact) => setApproveBudgetDialog(prev => ({ ...prev, approvedBySupervisorId: contact ? contact.id : '' }))}
                onCreateRequest={(name) => setAdminContactQuickAdd({ open: true, name, lastname: '', email: '', phone: '' })}
                label="Contacto de administración (opcional)"
                placeholder="Buscar..."
              />
            </Stack>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setApproveBudgetDialog({ open: false, oca: null, supervisors: [], approvedBySupervisorId: '' })}>Cancelar</Button>
            <Button onClick={handleApproveBudget} variant="contained" color="success">Aprobar Presupuesto</Button>
          </DialogActions>
        </AppDialog>

        {/* Alta rápida de contacto de administración — abierta desde el selector de arriba */}
        <AppDialog open={adminContactQuickAdd.open} onClose={() => setAdminContactQuickAdd({ ...adminContactQuickAdd, open: false })} maxWidth="xs" fullWidth>
          <DialogTitle>Nuevo Contacto de Administración</DialogTitle>
          <DialogContent>
            <Stack spacing={2} sx={{ mt: 1 }}>
              <TextField label="Nombre *" fullWidth value={adminContactQuickAdd.name}
                onChange={(e) => setAdminContactQuickAdd({ ...adminContactQuickAdd, name: e.target.value })} />
              <TextField label="Apellido *" fullWidth value={adminContactQuickAdd.lastname}
                onChange={(e) => setAdminContactQuickAdd({ ...adminContactQuickAdd, lastname: e.target.value })} />
              <TextField label="Email" fullWidth value={adminContactQuickAdd.email}
                onChange={(e) => setAdminContactQuickAdd({ ...adminContactQuickAdd, email: e.target.value })} />
              <TextField label="Teléfono" fullWidth value={adminContactQuickAdd.phone}
                onChange={(e) => setAdminContactQuickAdd({ ...adminContactQuickAdd, phone: e.target.value })} />
            </Stack>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setAdminContactQuickAdd({ ...adminContactQuickAdd, open: false })}>Cancelar</Button>
            <Button onClick={handleConfirmAdminContactQuickAdd} variant="contained">Crear y usar</Button>
          </DialogActions>
        </AppDialog>

        {/* Add Manual Line Dialog */}
        <AppDialog open={openManualLineDialog} onClose={() => setOpenManualLineDialog(false)} maxWidth="sm" fullWidth>
          <form onSubmit={handleManualLineSubmit}>
            <DialogTitle>
              {editingLineId ? `Editar Línea del Remito ${manualLineOca?.number}` : `Agregar Línea Manual al Remito ${manualLineOca?.number}`}
            </DialogTitle>
            <DialogContent dividers>
              <Stack spacing={2}>
                {manualLineOca?.type === 'man_hours' ? (
                  <FormControl fullWidth size="small">
                    <InputLabel>Empleado *</InputLabel>
                    <Select
                      value={manualEmployeeId}
                      label="Empleado *"
                      required
                      onChange={(e) => setManualEmployeeId(e.target.value as number | '')}
                    >
                      <MenuItem value="">— Seleccionar Empleado —</MenuItem>
                      {employees.map(e => (
                        <MenuItem key={e.id} value={e.id}>{e.lastname}, {e.name}</MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                ) : (
                  <FormControl fullWidth size="small">
                    <InputLabel>Vehículo / Grúa *</InputLabel>
                    <Select
                      value={manualVehicleId}
                      label="Vehículo / Grúa *"
                      required
                      onChange={(e) => setManualVehicleId(e.target.value as number | '')}
                    >
                      <MenuItem value="">— Seleccionar Vehículo —</MenuItem>
                      {vehicles.map(v => (
                        <MenuItem key={v.id} value={v.id}>{v.brand} {v.model} ({v.plate})</MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                )}

                <FormControl fullWidth size="small">
                  <InputLabel>Proyecto *</InputLabel>
                  <Select
                    value={manualProjectId}
                    label="Proyecto *"
                    required
                    onChange={(e) => setManualProjectId((e.target.value as unknown) === '' ? '' : Number(e.target.value))}
                  >
                    <MenuItem value="">— Seleccionar Proyecto —</MenuItem>
                    {supervisorProjects.map(p => (
                      <MenuItem key={p.id} value={p.id}>{formatProjectOptionLabel(p, `[${p.code}] ${p.name}`)}</MenuItem>
                    ))}
                  </Select>
                </FormControl>

                <TextField
                  label="Fecha *"
                  type="date"
                  fullWidth
                  size="small"
                  required
                  InputLabelProps={{ shrink: true }}
                  value={manualDate}
                  onChange={(e) => setManualDate(e.target.value)}
                />

                {manualLineOca?.type === 'man_hours' && (
                  <Box display="flex" gap={2}>
                    <TextField
                      label="Entrada *"
                      type="time"
                      fullWidth
                      size="small"
                      required
                      InputLabelProps={{ shrink: true }}
                      value={manualCheckIn}
                      onChange={(e) => setManualCheckIn(e.target.value)}
                    />
                    <TextField
                      label="Salida *"
                      type="time"
                      fullWidth
                      size="small"
                      required
                      InputLabelProps={{ shrink: true }}
                      value={manualCheckOut}
                      onChange={(e) => setManualCheckOut(e.target.value)}
                    />
                  </Box>
                )}

                <Box display="flex" gap={2}>
                  <TextField
                    label={manualLineOca?.type === 'man_hours' ? "Hs Regulares (Auto)" : "Horas Trabajadas *"}
                    type="number"
                    fullWidth
                    size="small"
                    required
                    slotProps={{ htmlInput: { step: 0.1 } }}
                    value={manualRegularHours}
                    disabled={manualLineOca?.type === 'man_hours'}
                    onChange={(e) => setManualRegularHours(Number(e.target.value))}
                  />
                  <TextField
                    label="Extras 50%"
                    type="number"
                    fullWidth
                    size="small"
                    slotProps={{ htmlInput: { step: 0.1 } }}
                    value={manualOvertime50}
                    onChange={(e) => setManualOvertime50(Number(e.target.value))}
                  />
                  <TextField
                    label="Extras 100%"
                    type="number"
                    fullWidth
                    size="small"
                    slotProps={{ htmlInput: { step: 0.1 } }}
                    value={manualOvertime100}
                    onChange={(e) => setManualOvertime100(Number(e.target.value))}
                  />
                </Box>

                <TextField
                  label="Tarea Realizada"
                  fullWidth
                  size="small"
                  value={manualTask}
                  onChange={(e) => setManualTask(e.target.value)}
                />

                <TextField
                  label="Notas (Opcional)"
                  fullWidth
                  multiline
                  rows={2}
                  value={manualNotes}
                  onChange={(e) => setManualNotes(e.target.value)}
                />
              </Stack>
            </DialogContent>
            <DialogActions>
              <Button onClick={() => { setOpenManualLineDialog(false); setEditingLineId(null); }}>Cancelar</Button>
              <Button type="submit" variant="contained">{editingLineId ? 'Guardar Cambios' : 'Agregar Línea'}</Button>
            </DialogActions>
          </form>
        </AppDialog>

        {/* Agregar Material al Remito (solo horas hombre, sin precio) */}
        <AppDialog open={materialDialog.open} onClose={handleCloseMaterialDialog} maxWidth="sm" fullWidth>
          <form onSubmit={handleSubmitMaterial}>
            <DialogTitle>Agregar Material al Remito {materialDialog.oca?.number}</DialogTitle>
            <DialogContent dividers>
              <Stack spacing={2}>
                <Autocomplete<Material>
                  size="small"
                  fullWidth
                  options={materials}
                  value={materialDialog.material}
                  onChange={(_, newValue) => handleMaterialCatalogSelect(newValue)}
                  getOptionLabel={(option) => option.description}
                  isOptionEqualToValue={(option, value) => option.id === value.id}
                  renderInput={(params) => <TextField {...params} label="Material del catálogo (opcional)" />}
                />
                <TextField
                  label="Descripción *"
                  size="small"
                  fullWidth
                  required
                  value={materialDialog.description}
                  onChange={(e) => setMaterialDialog(prev => ({ ...prev, description: e.target.value }))}
                />
                <Stack direction="row" spacing={2}>
                  <TextField
                    label="Cantidad *"
                    type="number"
                    size="small"
                    fullWidth
                    required
                    value={materialDialog.quantity}
                    onChange={(e) => setMaterialDialog(prev => ({ ...prev, quantity: e.target.value === '' ? '' : Number(e.target.value) }))}
                  />
                  <FormControl fullWidth size="small" required>
                    <InputLabel>Unidad *</InputLabel>
                    <Select
                      value={materialDialog.materialUnitId}
                      label="Unidad *"
                      required
                      onChange={(e) => setMaterialDialog(prev => ({ ...prev, materialUnitId: e.target.value as number | '' }))}
                    >
                      <MenuItem value="">— Seleccionar Unidad —</MenuItem>
                      {materialUnits.map(u => (
                        <MenuItem key={u.id} value={u.id}>{u.label}</MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                </Stack>
                <TextField
                  label="Notas"
                  size="small"
                  fullWidth
                  multiline
                  minRows={2}
                  value={materialDialog.notes}
                  onChange={(e) => setMaterialDialog(prev => ({ ...prev, notes: e.target.value }))}
                />
              </Stack>
            </DialogContent>
            <DialogActions>
              <Button onClick={handleCloseMaterialDialog}>Cancelar</Button>
              <Button type="submit" variant="contained">Agregar Material</Button>
            </DialogActions>
          </form>
        </AppDialog>

        {/* Feedback Alerts */}
        <FeedbackModal open={!!error} onClose={() => setError('')} message={error} type="error" />
        <FeedbackModal open={!!success} onClose={() => setSuccess('')} message={success} type="success" />
        <FeedbackModal
          open={!!confirmModal}
          onClose={() => setConfirmModal(null)}
          message={confirmModal?.message || ''}
          type="warning"
          title="Confirmar acción"
          onConfirm={confirmModal?.action}
          confirmLabel="Confirmar"
        />
      </Box>
    </Box>
  );
}
