'use client';
import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Box, Typography, Button, Paper, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, IconButton, DialogTitle, DialogContent,
  DialogActions, Stack, Chip, Tooltip, Badge,
  Card, CardContent, Grid, useTheme, useMediaQuery, Alert, LinearProgress,
} from '@mui/material';
import AppDialog from '@/components/common/AppDialog';
import FeedbackModal from '../../../../../components/FeedbackModal';
import GearSpinner from '../../../../../components/GearSpinner';
import { RefreshOutlined as RefreshIcon, EditOutlined as EditIcon, CheckCircleOutlined as ConfirmIcon, CalculateOutlined as CalcIcon, ArrowBackOutlined as BackIcon, PaymentOutlined as PaymentIcon, VisibilityOutlined as ViewIcon, PrintOutlined as PrintIcon, PlaylistAddOutlined as BulkDepositIcon, DrawOutlined as SignatureIcon, DeleteOutlined as DeleteDraftIcon } from '@mui/icons-material';
import Divider from '@mui/material/Divider';
import { TableChartOutlined as ExcelIcon, PriceChangeOutlined as LoanDeductionIcon } from '@mui/icons-material';
import { PayrollEntry, PayrollService, PayPeriod, PayrollLine, PayrollAdjustment, LookupService } from '../../../../../utils/api';
import LoanDeductionDialog from '@/components/loans/LoanDeductionDialog';
import LoanReceiptLines from '@/components/loans/LoanReceiptLines';
import { entryLoanFlag, summarizeEntryLoans } from '@/utils/loanInstallments';
import { buildDisplayLines, isWorkedHolidayLine, type DisplayLine, type PeriodHoliday } from './displayLines';
import SignaturePad from '../../../../../components/SignaturePad';
import { TokenManager, userHasPermission } from '../../../../../utils/auth';
import { isFixedSalaryPayType, payTypeLabel } from '../../../../../utils/payType';
import { useParams, useRouter } from 'next/navigation';
import PayrollAdjustmentsModal from './PayrollAdjustmentsModal';
import RateChangesModal from './RateChangesModal';
import BulkDepositsModal from './BulkDepositsModal';
import ListFilters from '@/components/common/ListFilters';
import { filterByEmployee } from './employeeSearch';
import SacEntries from './SacEntries';
import FinalEntries, { FinalLinesBlock, isFinalEntry } from './FinalEntries';
import StoredImage from '../../../../../components/common/StoredImage';
import { isSacPeriod, sacPeriodLabel, sacSemester, sacDueNotice, sacGenerateFrom, isFinalPeriod, finalPeriodLabel } from '../../../../../utils/payPeriods';

const MONTHS = ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];

const formatPeriodLabel = (p: PayPeriod) => {
  if (isSacPeriod(p)) return sacPeriodLabel(p);
  if (isFinalPeriod(p)) return finalPeriodLabel(p);
  const half = p.type === 'first_half' ? '1ª Quincena' : '2ª Quincena';
  const month = MONTHS[(p.month ?? 1) - 1];
  return `${half} de ${month} ${p.year}`;
};

// Suma los ajustes de un tipo ('bonus' | 'deduction' | 'deposit') — evita repetir filter().reduce().
const sumByType = (adjustments: PayrollAdjustment[] | undefined, type: PayrollAdjustment['type']) =>
  (adjustments || []).filter((a) => a.type === type).reduce((sum, a) => sum + Number(a.amount), 0);

// Fragmento del nombre de archivo / título de impresión: "2Quincena" / "Q2" para las quincenas y
// "SAC1sem" / "SAC1" para el aguinaldo.
const fileTag = (p: PayPeriod, long = false) => {
  if (isSacPeriod(p)) return long ? `SAC${sacSemester(p.month)}sem` : `SAC${sacSemester(p.month)}`;
  if (isFinalPeriod(p)) return long ? 'LiquidacionFinal' : 'Final';
  const n = p.type === 'first_half' ? '1' : '2';
  return long ? `${n}Quincena` : `Q${n}`;
};

const formatAdvanceLabel = (adv: { payment_method?: string; date: string }) => {
  const method = adv.payment_method === 'efectivo' ? 'Efvo' : adv.payment_method === 'transferencia' ? 'Transf' : '';
  const date = new Date(adv.date + 'T12:00:00').toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit' });
  return method ? `${date}, ${method}` : date;
};

export default function PayrollPage() {
  const params = useParams();
  const router = useRouter();
  const payPeriodId = Number(params.id);

  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));

  const [entries, setEntries] = useState<PayrollEntry[]>([]);
  const [search, setSearch] = useState('');
  const [period, setPeriod] = useState<PayPeriod | null>(null);
  // `loading` es solo la primera carga de la quincena (spinner de página completa). Las recargas
  // posteriores (Ajustes, confirmar, pagar, firmar, generar...) usan `refreshing`: la tabla no se
  // desmonta, así el navegador no pierde la posición del scroll (FLOWS.md §89, Etapa 1).
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const loadedPeriodRef = useRef<number | null>(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  
  const [openEdit, setOpenEdit] = useState(false);
  const [editingEntry, setEditingEntry] = useState<PayrollEntry | null>(null);
  

  const [openDetail, setOpenDetail] = useState(false);
  const [openRateChanges, setOpenRateChanges] = useState(false);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [detailEntry, setDetailEntry] = useState<any>(null);
  const [isPrintingAll, setIsPrintingAll] = useState(false);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [signEntry, setSignEntry] = useState<any>(null);
  const [signatureFile, setSignatureFile] = useState<File | null>(null);
  const [savingSignature, setSavingSignature] = useState(false);

  const [deleteEntry, setDeleteEntry] = useState<PayrollEntry | null>(null);
  // Cambio de cuota de préstamo de una liquidación ya confirmada (las en borrador lo hacen en Ajustes).
  const [loanEdit, setLoanEdit] = useState<{ entryId: number; loanId: number } | null>(null);
  const [openBulkDeposits, setOpenBulkDeposits] = useState(false);
  const [deletingDraft, setDeletingDraft] = useState(false);

  // Filtro en memoria a propósito: GET /payroll/:id ya trae la quincena completa (acotada por la
  // cantidad de empleados, no crece con el uso) y no pagina.
  const filteredEntries = useMemo(() => filterByEmployee(entries, search), [entries, search]);

  useEffect(() => {
    const handleAfterPrint = () => {
      setIsPrintingAll(false);
    };
    window.addEventListener('afterprint', handleAfterPrint);
    return () => {
      window.removeEventListener('afterprint', handleAfterPrint);
    };
  }, []);

  const handlePrintAll = () => {
    const originalTitle = document.title;
    if (period) {
      const qNum = fileTag(period, true);
      const monthName = MONTHS[(period.month ?? 1) - 1];
      document.title = `jornales_${qNum}_${monthName}_${period.year}`;
    }
    setIsPrintingAll(true);
    setTimeout(() => {
      window.print();
      document.title = originalTitle;
      setIsPrintingAll(false);
    }, 300);
  };

  const loadData = async () => {
    // Recarga silenciosa si ya se cargó esta misma quincena; si cambió (o falló la primera carga),
    // spinner de página completa.
    const silent = loadedPeriodRef.current === payPeriodId;
    try {
      if (silent) setRefreshing(true); else setLoading(true);
      const apiBase =
        (typeof window !== 'undefined' && (window as { __ENV__?: { API_BASE_URL?: string } }).__ENV__?.API_BASE_URL) ||
        process.env.NEXT_PUBLIC_API_BASE_URL ||
        'http://localhost:4000';
      const res = await TokenManager.authenticatedFetch(`${apiBase}/payroll/${payPeriodId}`);
      if (!res.ok) throw new Error('Error al cargar');
      const json = await res.json();
      const data = json.data || [];
      data.sort((a: { employee?: { lastname: string; name: string } }, b: { employee?: { lastname: string; name: string } }) => {
        const aEmp = a.employee || { lastname: '', name: '' };
        const bEmp = b.employee || { lastname: '', name: '' };
        const lastNameCompare = (aEmp.lastname || '').localeCompare(bEmp.lastname || '', 'es', { sensitivity: 'base' });
        if (lastNameCompare !== 0) return lastNameCompare;
        return (aEmp.name || '').localeCompare(bEmp.name || '', 'es', { sensitivity: 'base' });
      });
      setEntries(data);
      setPeriod(json.period || null);
      loadedPeriodRef.current = payPeriodId;
      return data;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al cargar');
      return [];
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { loadData(); }, [payPeriodId]);

  // Feriados de la quincena, solo para mostrar fecha y nombre debajo de las líneas de feriado del
  // detalle y del recibo (FLOWS.md §53). Es cosmético: si falla, las líneas salen sin fecha.
  const [periodHolidays, setPeriodHolidays] = useState<PeriodHoliday[]>([]);
  useEffect(() => {
    if (!period || isSacPeriod(period) || isFinalPeriod(period)) {
      setPeriodHolidays([]);
      return;
    }
    let cancelled = false;
    LookupService.getHolidays(period.year)
      .then((all) => {
        if (cancelled) return;
        setPeriodHolidays(all.filter((h) => h.date >= period.start_date && h.date <= period.end_date));
      })
      .catch(() => { if (!cancelled) setPeriodHolidays([]); });
    return () => { cancelled = true; };
  }, [period]);

  const isSac = isSacPeriod(period);
  // La liquidación final se genera desde el egreso y se confirma/paga por empleado (PLAN_EGRESOS.md §6.1).
  const isFinal = isFinalPeriod(period);
  // Carga masiva de depósitos (FLOWS.md §89, Etapa 3): solo quincenas comunes y solo borradores,
  // igual que el botón de Ajustes por fila. Sale de `entries` (todos), no del filtrado.
  const draftEntries = useMemo(() => entries.filter((e) => e.status === 'draft'), [entries]);
  const canBulkDeposit = !!period && !isSacPeriod(period) && !isFinal && draftEntries.length > 0;
  // El aguinaldo se puede generar desde el día 16 (inicio de la 2Q de junio/diciembre); el backend
  // lo valida también, acá solo se deshabilita el botón con su explicación.
  const todayIso = new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const sacNotYet = !!period && isSac && todayIso < sacGenerateFrom(period);
  const sacNotYetHint = period ? `Se puede generar desde el ${sacGenerateFrom(period).split('-').reverse().join('/')}, cuando empieza la 2Q.` : '';

  const handleGenerate = async () => {
    try {
      setRefreshing(true);
      const { skipped } = await PayrollService.generate(payPeriodId);
      setSuccess(
        skipped.length > 0
          ? `Liquidación generada/actualizada. No se generó la liquidación de ${skipped.length} empleado(s) con egreso en curso: ${skipped.map((s) => s.employee_name).join(', ')}.`
          : 'Liquidación generada/actualizada'
      );
      loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al generar');
      setRefreshing(false);
    }
  };

  const handleDeleteDraft = async () => {
    if (!deleteEntry) return;
    try {
      setDeletingDraft(true);
      await PayrollService.delete(deleteEntry.id);
      setSuccess('Borrador de liquidación eliminado');
      setDeleteEntry(null);
      loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al eliminar el borrador');
    } finally {
      setDeletingDraft(false);
    }
  };

  const handleConfirm = async (id: number) => {
    try {
      await PayrollService.confirm(id);
      setSuccess('Liquidación confirmada');
      loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al confirmar');
    }
  };

  const handlePayItem = async (id: number) => {
    try {
      await PayrollService.pay(id);
      setSuccess('Liquidación pagada');
      const refreshed = await loadData();
      // Ofrecemos firmar en el momento por si el empleado está presente; es opcional.
      setSignEntry(refreshed.find((e: PayrollEntry) => e.id === id) || null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al pagar');
    }
  };

  const handleAttachSignature = async () => {
    if (!signEntry || !signatureFile) return;
    try {
      setSavingSignature(true);
      await PayrollService.attachSignature(signEntry.id, signatureFile);
      setSuccess('Firma guardada');
      setSignEntry(null);
      setSignatureFile(null);
      loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al guardar la firma');
    } finally {
      setSavingSignature(false);
    }
  };

  const formatCurrency = (v: number) => `$${Number(v).toLocaleString('es-AR', { minimumFractionDigits: 2 })}`;

  // La cuota de un préstamo se puede cambiar mientras la quincena esté abierta y la liquidación sin pagar.
  const canEditLoanOf = (entry: { status?: string }) =>
    userHasPermission(TokenManager.getUser(), 'payroll_adjustments_write')
    && period?.status === 'open' && !isSacPeriod(period) && !isFinalPeriod(period) && entry.status !== 'paid';

  const handlePrint = () => {
    const originalTitle = document.title;
    if (period) {
      const qNum = fileTag(period, true);
      const monthName = MONTHS[(period.month ?? 1) - 1];
      document.title = `listado_jornales_${qNum}_${monthName}_${period.year}`;
    }
    window.print();
    setTimeout(() => {
      document.title = originalTitle;
    }, 300);
  };

  const handleExportHours = async () => {
    if (!period || filteredEntries.length === 0) return;

    try {
      const XLSX = await import('xlsx');
      
      const half = period.type === 'first_half' ? '1ª Quincena' : '2ª Quincena';
      const monthName = MONTHS[(period.month ?? 1) - 1];
      const periodLabel = `${half} de ${monthName} ${period.year}`;

      const formattedStartDate = period.start_date ? period.start_date.split('-').reverse().join('/') : '';
      const formattedEndDate = period.end_date ? period.end_date.split('-').reverse().join('/') : '';

      const rows = [
        [`Reporte de Horas — ${periodLabel}`],
        [`Período: ${formattedStartDate} al ${formattedEndDate}`],
        [''],
        [
          'Empleado',
          'Hs Regulares', 'Hs Extra 50%', 'Hs Extra 100%', 'Hs Especial', 'Hs Feriado', 'Hs Licencia/enfermedad', 'Hs Vacaciones',
          'Hs PEP', 'Hs PEP 50%', 'Hs PEP 100%'
        ],
        ...filteredEntries.map(e => {
          const isFixedSalary = isFixedSalaryPayType(e.employee?.pay_type);
          const rawReg = Number(e.total_regular_hours || 0);
          const ot50 = Number(e.total_overtime_50_hours || 0);
          const ot100 = Number(e.total_overtime_100_hours || 0);

          // Net simple/regular hours
          const baseRegRaw = e.lines ? e.lines.filter((l: PayrollLine) => l.line_type === 'regular' && l.concept_id === null).reduce((sum: number, l: PayrollLine) => sum + Number(l.quantity || 0), 0) : 0;
          const baseOt50 = e.lines ? e.lines.filter((l: PayrollLine) => l.line_type === 'extras_50' && l.concept_id === null).reduce((sum: number, l: PayrollLine) => sum + Number(l.quantity || 0), 0) : 0;
          const baseOt100 = e.lines ? e.lines.filter((l: PayrollLine) => l.line_type === 'extras_100' && l.concept_id === null).reduce((sum: number, l: PayrollLine) => sum + Number(l.quantity || 0), 0) : 0;

          // Las horas de feriado trabajado salen de "Hs Regulares"/"Hs Especial" y van a "Hs Feriado"
          // (el backend las guarda dentro de la línea regular, ver displayLines.ts).
          const workedHolidayHours = (withConcept: boolean) => e.lines
            ? e.lines
                .filter((l: PayrollLine) => isWorkedHolidayLine(l) && (l.concept_id !== null) === withConcept)
                .reduce((sum: number, l: PayrollLine) => sum + Number(l.quantity || 0), 0)
            : 0;

          const rowReg = isFixedSalary ? rawReg : Math.max(0, baseRegRaw - baseOt50 - baseOt100 - workedHolidayHours(false));
          const rowOt50 = ot50;
          const rowOt100 = ot100;

          // Hs Especial: regular hours under a differentiated rate concept (concept_id !== null)
          const diffRegRaw = e.lines ? e.lines.filter((l: PayrollLine) => l.line_type === 'regular' && l.concept_id !== null).reduce((sum: number, l: PayrollLine) => sum + Number(l.quantity || 0), 0) : 0;
          const diffOt50 = e.lines ? e.lines.filter((l: PayrollLine) => l.line_type === 'extras_50' && l.concept_id !== null).reduce((sum: number, l: PayrollLine) => sum + Number(l.quantity || 0), 0) : 0;
          const diffOt100 = e.lines ? e.lines.filter((l: PayrollLine) => l.line_type === 'extras_100' && l.concept_id !== null).reduce((sum: number, l: PayrollLine) => sum + Number(l.quantity || 0), 0) : 0;
          const rowEspecial = isFixedSalary ? 0 : Math.max(0, diffRegRaw - diffOt50 - diffOt100 - workedHolidayHours(true));

          // Hs Feriado: feriados trabajados + no trabajados (8 hs por feriado)
          const rowFeriado = e.lines
            ? e.lines
                .filter((l: PayrollLine) => l.line_type === 'holiday')
                .reduce((sum: number, l: PayrollLine) => sum + Number(l.quantity || 0), 0)
            : 0;

          // Hs Licencia/enfermedad: medical_leave + justified absences (los feriados van en "Hs Feriado")
          const rowLicencia = e.lines
            ? e.lines
                .filter((l: PayrollLine) => l.line_type === 'medical_leave' || l.line_type === 'justified')
                .reduce((sum: number, l: PayrollLine) => sum + Number(l.quantity || 0), 0)
            : 0;

          // Hs Vacaciones: vacation (quantity in days, so we multiply by 8 to get hours)
          const rowVacaciones = e.lines
            ? e.lines
                .filter((l: PayrollLine) => l.line_type === 'vacation')
                .reduce((sum: number, l: PayrollLine) => sum + Number(l.quantity || 0) * 8, 0)
            : 0;

          // PEP OCA net simple/regular hours
          const ocaReg = isFixedSalary
            ? Number(e.pep_summary?.pep_oca?.regular_hours || 0)
            : Number(e.pep_summary?.pep_oca?.regular_hours || 0) - Number(e.pep_summary?.pep_oca?.overtime_50_hours || 0) - Number(e.pep_summary?.pep_oca?.overtime_100_hours || 0);
          const oca50 = Number(e.pep_summary?.pep_oca?.overtime_50_hours || 0);
          const oca100 = Number(e.pep_summary?.pep_oca?.overtime_100_hours || 0);

          // PEP Regular net simple/regular hours
          const rrReg = isFixedSalary
            ? Number(e.pep_summary?.pep_regular?.regular_hours || 0)
            : Number(e.pep_summary?.pep_regular?.regular_hours || 0) - Number(e.pep_summary?.pep_regular?.overtime_50_hours || 0) - Number(e.pep_summary?.pep_regular?.overtime_100_hours || 0);
          const rr50 = Number(e.pep_summary?.pep_regular?.overtime_50_hours || 0);
          const rr100 = Number(e.pep_summary?.pep_regular?.overtime_100_hours || 0);

          // Combined PEP Columns
          const pepReg = ocaReg + rrReg;
          const pep50 = oca50 + rr50;
          const pep100 = oca100 + rr100;

          return [
            `${e.employee?.lastname}, ${e.employee?.name}`,
            rowReg,
            rowOt50,
            rowOt100,
            rowEspecial,
            rowFeriado,
            rowLicencia,
            rowVacaciones,
            pepReg,
            pep50,
            pep100
          ];
        })
      ];

      const ws = XLSX.utils.aoa_to_sheet(rows);
      ws['!cols'] = [
        { wch: 30 }, // Empleado
        { wch: 13 }, // Hs Regulares
        { wch: 13 }, // Hs Extra 50%
        { wch: 13 }, // Hs Extra 100%
        { wch: 13 }, // Hs Especial
        { wch: 13 }, // Hs Feriado
        { wch: 22 }, // Hs Licencia/enfermedad
        { wch: 15 }, // Hs Vacaciones
        { wch: 10 }, // Hs PEP
        { wch: 12 }, // Hs PEP 50%
        { wch: 12 }  // Hs PEP 100%
      ];

      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Horas');
      
      XLSX.writeFile(wb, `Horas_${fileTag(period)}_${monthName}_${period.year}.xlsx`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al exportar a Excel');
    }
  };

  // Planilla de pago de la quincena: una fila por empleado con Quincena (bruto), Descuentos
  // (adelantos + cuotas de préstamo + ajustes "Descuento"), Depósito (ajustes "Recibo/Depósito")
  // y Efectivo (neto a cobrar = Quincena − Descuentos − Depósito). Ver FLOWS.md §42.
  const handleExportPayrollSheet = async () => {
    if (!period || filteredEntries.length === 0) return;

    try {
      const XLSX = await import('xlsx');
      const monthName = MONTHS[(period.month ?? 1) - 1];

      const header = ['EMPLEADO', isSacPeriod(period) ? 'AGUINALDO' : 'QUINCENA', 'DESCUENTOS', 'DEPOSITO', 'EFECTIVO'];
      const rows: (string | number)[][] = [
        header,
        ...filteredEntries.map((e) => [
          `${e.employee?.lastname}, ${e.employee?.name}`,
          Number(e.gross_amount || 0),
          Number(e.advances_deducted || 0) + Number(e.loan_installments_deducted || 0) + sumByType(e.adjustments, 'deduction'),
          sumByType(e.adjustments, 'deposit'),
          Number(e.net_amount || 0),
        ]),
      ];

      const ws = XLSX.utils.aoa_to_sheet(rows);
      const lastDataRow = rows.length; // fila (1-based) del último empleado
      const totalsRow = lastDataRow + 1;
      const moneyFormat = '_-"$"\\ * #,##0.00_-;\\-"$"\\ * #,##0.00_-;_-"$"\\ * "-"??_-;_-@_-';

      // Fila de totales con SUM, igual que la planilla manual.
      ['B', 'C', 'D', 'E'].forEach((col) => {
        ws[`${col}${totalsRow}`] = { t: 'n', f: `SUM(${col}2:${col}${lastDataRow})` };
      });
      for (let r = 2; r <= totalsRow; r++) {
        ['B', 'C', 'D', 'E'].forEach((col) => {
          const cell = ws[`${col}${r}`];
          if (cell) cell.z = moneyFormat;
        });
      }
      ws['!ref'] = `A1:E${totalsRow}`;
      ws['!cols'] = [{ wch: 32 }, { wch: 18 }, { wch: 18 }, { wch: 18 }, { wch: 18 }];

      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Planilla');

      XLSX.writeFile(wb, `Planilla_${fileTag(period)}_${monthName}_${period.year}.xlsx`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al exportar a Excel');
    }
  };

  if (loading) return <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px"><GearSpinner /></Box>;

  return (
    <Box className={!openDetail && !openEdit && !openRateChanges && !openBulkDeposits && !isPrintingAll ? "print-area" : ""}>
      {refreshing && (
        <LinearProgress
          className="no-print"
          sx={{ position: 'fixed', top: 0, left: 0, right: 0, height: 3, zIndex: (t) => t.zIndex.modal + 1 }}
        />
      )}
      <Box className="no-print" display="flex" justifyContent="space-between" alignItems="center" mb={2} flexWrap="wrap" gap={1}>
        <Box display="flex" alignItems="center" gap={1}>
          <IconButton onClick={() => router.push('/dashboard/pay-periods')}><BackIcon /></IconButton>
          <Typography variant="h4" fontWeight="bold">{isSac ? 'Aguinaldo (SAC)' : isFinal ? 'Liquidaciones finales' : 'Liquidación'}</Typography>
        </Box>
        <Box display="flex" gap={1}>
          <Button variant="outlined" startIcon={<RefreshIcon />} onClick={loadData} size="small" disabled={refreshing}>Actualizar</Button>
          {period?.status === 'open' && !isFinal && (
            <>
              {!isSac && <Button variant="outlined" color="primary" onClick={() => setOpenRateChanges(true)} size="small">Gestión de Aumentos</Button>}
              <Tooltip title={sacNotYet ? sacNotYetHint : ''}>
                <span>
                  <Button variant="contained" color="secondary" startIcon={<CalcIcon />} onClick={handleGenerate} size="small" disabled={sacNotYet || refreshing}>
                    {isSac ? 'Generar Aguinaldo' : 'Generar Liquidación'}
                  </Button>
                </span>
              </Tooltip>
            </>
          )}
        </Box>
      </Box>

      <FeedbackModal open={!!error} onClose={() => setError('')} message={error} type="error" />
      <FeedbackModal open={!!success} onClose={() => setSuccess('')} message={success} type="success" />

      {/* Period info banner */}
      {period && (
        <Paper className={isPrintingAll ? "no-print" : ""} sx={{ p: 2, mb: 2, bgcolor: period.status === 'paid' ? '#F0FDF4' : period.status === 'closed' ? '#FFF7ED' : '#F8FAFC', border: '1px solid', borderColor: period.status === 'paid' ? '#BBF7D0' : period.status === 'closed' ? '#FED7AA' : 'divider', borderRadius: 2 }}>
          <Box display="flex" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={1}>
            <Box>
              <Typography variant="h6" fontWeight={600}>{formatPeriodLabel(period)}</Typography>
              <Typography variant="body2" color="text.secondary">
                {period.start_date} — {period.end_date}
              </Typography>
            </Box>
            <Box display="flex" alignItems="center" gap={1}>
              {!isFinal && (
                <Chip
                  label={period.status === 'paid' ? 'Pagada' : period.status === 'closed' ? 'Cerrada' : 'Abierta'}
                  color={period.status === 'paid' ? 'success' : period.status === 'closed' ? 'warning' : 'info'}
                  size="small"
                />
              )}
              <Box className="no-print" display="flex" gap={1}>
                <Button variant="outlined" size="small" startIcon={<PrintIcon />} onClick={handlePrint} sx={{ display: filteredEntries.length > 0 ? 'inline-flex' : 'none' }}>Imprimir</Button>
                <Button variant="outlined" size="small" startIcon={<PrintIcon />} onClick={handlePrintAll} sx={{ display: filteredEntries.length > 0 ? 'inline-flex' : 'none' }}>Imprimir Detalles</Button>
                <Button
                  variant="outlined"
                  size="small"
                  startIcon={<ExcelIcon sx={{ color: '#217346' }} />}
                  onClick={handleExportHours}
                  sx={{ display: filteredEntries.length > 0 && !isSac && !isFinal ? 'inline-flex' : 'none' }}
                >
                  Exportar Horas
                </Button>
                <Button
                  variant="outlined"
                  size="small"
                  startIcon={<ExcelIcon sx={{ color: '#217346' }} />}
                  onClick={handleExportPayrollSheet}
                  sx={{ display: filteredEntries.length > 0 && !isFinal ? 'inline-flex' : 'none' }}
                >
                  Exportar Planilla
                </Button>
              </Box>
            </Box>
          </Box>
        </Paper>
      )}

      {isSac && period && (
        <Alert severity="info" className="no-print" sx={{ mb: 2 }}>
          {sacDueNotice(period.month)} Adelantos y préstamos no se descuentan del aguinaldo.
        </Alert>
      )}

      {isFinal && (
        <Alert severity="info" className="no-print" sx={{ mb: 2 }}>
          Egresos del mes. Cada liquidación final se genera desde la pestaña Egreso del empleado; acá se revisa, se confirma
          (al confirmar se cobran los préstamos) y se paga (al pagar se corta el acceso al portal y se cierra el egreso).
          Los descuentos nunca dejan el neto por debajo de cero: lo que no entra queda como deuda pendiente en el egreso.
        </Alert>
      )}

      {entries.length > 0 && (
        <Box className="no-print">
          <ListFilters
            search={search}
            onSearchChange={setSearch}
            searchPlaceholder="Buscar por nombre o apellido del empleado…"
            onClear={() => setSearch('')}
            hasActiveFilters={search.trim() !== ''}
          />
        </Box>
      )}

      {/* Mientras recarga, las acciones por fila quedan bloqueadas (evita doble click) pero la tabla
          sigue montada para no perder el scroll. */}
      <Box
        className={isPrintingAll ? "no-print" : ""}
        aria-busy={refreshing}
        sx={refreshing ? { pointerEvents: 'none', opacity: 0.7, transition: 'opacity 0.2s' } : { transition: 'opacity 0.2s' }}
      >
        {entries.length === 0 ? (
          <Paper sx={{ p: 4, textAlign: 'center' }}>
          <Typography color="text.secondary" mb={2}>
            {isFinal
              ? 'Todavía no hay liquidaciones finales generadas este mes. Se generan desde el egreso del empleado.'
              : period?.status === 'open'
              ? (isSac ? 'No se ha generado el aguinaldo para este semestre aún.' : 'No se ha generado la liquidación para esta quincena aún.')
              : (isSac ? 'Este aguinaldo no tiene liquidaciones generadas.' : 'Esta quincena no tiene liquidaciones generadas.')}
          </Typography>
          {period?.status === 'open' && !isFinal && (
            <Tooltip title={sacNotYet ? sacNotYetHint : ''}>
              <span>
                <Button variant="contained" color="secondary" startIcon={<CalcIcon />} onClick={handleGenerate} disabled={sacNotYet || refreshing}>Generar Ahora</Button>
              </span>
            </Tooltip>
          )}
        </Paper>
      ) : filteredEntries.length === 0 ? (
        <Paper sx={{ p: 4, textAlign: 'center' }}>
          <Typography color="text.secondary">No hay empleados que coincidan con la búsqueda.</Typography>
        </Paper>
      ) : isFinal ? (
        <FinalEntries
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          entries={filteredEntries as any}
          formatCurrency={formatCurrency}
          isMobile={isMobile}
          onView={(e) => { setDetailEntry(e); setOpenDetail(true); }}
          onEdit={(e) => { setEditingEntry(e as unknown as PayrollEntry); setOpenEdit(true); }}
          onConfirm={handleConfirm}
          onPay={handlePayItem}
          onSign={(e) => setSignEntry(e)}
          onOpenTermination={(employeeId) => router.push(`/dashboard/employees/${employeeId}?tab=termination`)}
        />
      ) : isSac ? (
        <SacEntries
          entries={filteredEntries}
          formatCurrency={formatCurrency}
          isMobile={isMobile}
          onView={(e) => { setDetailEntry(e); setOpenDetail(true); }}
          onEdit={(e) => { setEditingEntry(e as unknown as PayrollEntry); setOpenEdit(true); }}
          onConfirm={handleConfirm}
          onPay={handlePayItem}
          onSign={(e) => setSignEntry(e)}
        />
      ) : isMobile ? (
        /* Mobile View (Cards) */
        <Stack spacing={2} className="no-print">
          {canBulkDeposit && (
            <Button variant="outlined" size="small" startIcon={<BulkDepositIcon />} onClick={() => setOpenBulkDeposits(true)} sx={{ alignSelf: 'flex-start' }}>
              Carga masiva de depósitos
            </Button>
          )}
          {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
          {filteredEntries.map((e: any) => (
            <Card 
              key={e.id} 
              sx={{ 
                borderRadius: 2, 
                position: 'relative', 
                borderLeft: '5px solid', 
                borderLeftColor: e.status === 'paid' ? 'info.main' : e.status === 'confirmed' ? 'success.main' : 'warning.main',
                boxShadow: '0 2px 8px rgba(0,0,0,0.06)'
              }}
            >
              <CardContent sx={{ p: 2, '&:last-child': { pb: 2 } }}>
                <Box display="flex" justifyContent="space-between" alignItems="flex-start" mb={1}>
                  <Box>
                    <Typography variant="body1" fontWeight="bold">{(e.employee as Record<string, string>)?.lastname}, {(e.employee as Record<string, string>)?.name}</Typography>
                    <Box display="flex" alignItems="center" gap={0.5} mt={0.5}>
                      <Typography variant="caption" color="text.secondary">DNI: {(e.employee as Record<string, string>)?.dni}</Typography>
                      <Chip
                        label={payTypeLabel((e.employee as Record<string, string>)?.pay_type)}
                        size="small"
                        variant="outlined"
                        color={isFixedSalaryPayType((e.employee as Record<string, string>)?.pay_type) ? 'primary' : 'default'}
                        sx={{ fontSize: '0.65rem', height: 20 }}
                      />
                    </Box>
                  </Box>
                  <Chip
                    label={e.status === 'draft' ? 'Borrador' : e.status === 'confirmed' ? 'Confirmado' : 'Pagado'}
                    size="small"
                    color={e.status === 'paid' ? 'info' : e.status === 'confirmed' ? 'success' : 'warning'}
                  />
                </Box>

                <Box display="flex" gap={0.5} mb={2} flexWrap="wrap">
                  {e.perfect_attendance ? (
                    <Chip label="✓ Perfecto" size="small" color="success" variant="outlined" sx={{ height: 20, fontSize: '0.65rem' }} />
                  ) : (
                    <>
                      {Number(e.absent_unjustified) > 0 && <Chip label={`${e.absent_unjustified} injust.`} size="small" color="error" sx={{ height: 20, fontSize: '0.65rem' }} />}
                      {Number(e.absent_justified) > 0 && <Chip label={`${e.absent_justified} just.`} size="small" color="warning" sx={{ height: 20, fontSize: '0.65rem' }} />}
                      {Number(e.medical_leave_count) > 0 && <Chip label={`${e.medical_leave_count} lic. méd.`} size="small" color="info" sx={{ height: 20, fontSize: '0.65rem' }} />}
                      {Number(e.vacation_count) > 0 && <Chip label={`${e.vacation_count} vac.`} size="small" sx={{ height: 20, fontSize: '0.65rem' }} />}
                    </>
                  )}
                  {Number(e.late_count) > 0 && (
                    <Chip label={`${e.late_count} tardanzas`} size="small" color="warning" variant="outlined" sx={{ height: 20, fontSize: '0.65rem' }} />
                  )}
                  {(e.rate_fallback_warnings || []).map((w: { concept_id: number; label: string }) => (
                    <Chip key={w.concept_id} className="no-print" label={`Sin tarifa: ${w.label}`} size="small" color="warning" sx={{ height: 20, fontSize: '0.65rem' }} />
                  ))}
                </Box>

                <Divider sx={{ my: 1.5 }} />

                <Grid container spacing={1.5}>
                  <Grid size={{ xs: 6 }}>
                    <Typography variant="caption" color="text.secondary" display="block">Base</Typography>
                    <Typography variant="body2" fontWeight="medium">
                      {isFixedSalaryPayType((e.employee as Record<string, string>)?.pay_type)
                        ? 'Fijo'
                        : `${parseFloat((Number(e.total_regular_hours || 0) - Number(e.total_overtime_50_hours || 0) - Number(e.total_overtime_100_hours || 0)).toFixed(2))}h`}
                    </Typography>
                    <Typography variant="caption" color="text.secondary" display="block">{formatCurrency(e.regular_amount)}</Typography>
                  </Grid>
                  <Grid size={{ xs: 6 }}>
                    <Typography variant="caption" color="text.secondary" display="block">Hs Extras</Typography>
                    <Typography variant="body2" fontWeight="medium">
                      {Number(e.total_overtime_50_hours || 0) + Number(e.total_overtime_100_hours || 0)}h
                    </Typography>
                    <Typography variant="caption" color="text.secondary" display="block">{formatCurrency(Number(e.overtime_50_amount || 0) + Number(e.overtime_100_amount || 0))}</Typography>
                  </Grid>
                  <Grid size={{ xs: 6 }}>
                    <Typography variant="caption" color="text.secondary" display="block">Sueldo Bruto</Typography>
                    <Typography variant="body2" fontWeight="bold">{formatCurrency(e.gross_amount)}</Typography>
                  </Grid>
                  <Grid size={{ xs: 6 }}>
                    <Typography variant="caption" color="text.secondary" display="block">Adelantos</Typography>
                    <Typography variant="body2" color="error.main" fontWeight="medium">-{formatCurrency(e.advances_deducted)}</Typography>
                  </Grid>
                  {(Number(e.loan_installments_deducted) > 0 || entryLoanFlag(e.loanInstallments)) && (
                    <Grid size={{ xs: 6 }}>
                      <Typography variant="caption" color="text.secondary" display="block">Cuota Préstamo</Typography>
                      <Typography variant="body2" color="error.main" fontWeight="medium">-{formatCurrency(e.loan_installments_deducted)}</Typography>
                      {entryLoanFlag(e.loanInstallments) && (
                        <Chip label={entryLoanFlag(e.loanInstallments)} size="small" color="warning" variant="outlined" sx={{ fontSize: '0.65rem', height: 20 }} />
                      )}
                    </Grid>
                  )}
                  <Grid size={{ xs: 6 }}>
                    {(() => {
                      const extraPaymentsFromAdjustments = (e.adjustments || [])
                        .filter((a: PayrollAdjustment) => a.type === 'bonus')
                        .reduce((sum: number, a: PayrollAdjustment) => sum + Number(a.amount), 0);
                      const extraPaymentsFromLines = (e.lines || [])
                        .filter((l: PayrollLine) => !['regular', 'fixed', 'extras_50', 'extras_100'].includes(l.line_type))
                        .reduce((sum: number, l: PayrollLine) => sum + Number(l.subtotal), 0);
                      const extraPayments = extraPaymentsFromAdjustments + extraPaymentsFromLines;
                      const deductions = (e.adjustments || [])
                        .filter((a: PayrollAdjustment) => a.type === 'deduction')
                        .reduce((sum: number, a: PayrollAdjustment) => sum + Number(a.amount), 0);

                      return (
                        <>
                          <Typography variant="caption" color="text.secondary" display="block">Otros / Ret.</Typography>
                          <Typography variant="body2" fontWeight="medium">
                            {extraPayments > 0 && `+${formatCurrency(extraPayments)} `}
                            {deductions > 0 && `-${formatCurrency(deductions)}`}
                            {extraPayments === 0 && deductions === 0 && '—'}
                          </Typography>
                        </>
                      );
                    })()}
                  </Grid>
                  <Grid size={{ xs: 6 }}>
                    <Typography variant="caption" color="text.secondary" display="block">Depósito</Typography>
                    <Typography variant="body2" fontWeight="medium">
                      {sumByType(e.adjustments, 'deposit') > 0 ? `-${formatCurrency(sumByType(e.adjustments, 'deposit'))}` : '—'}
                    </Typography>
                  </Grid>
                  <Grid size={{ xs: 6 }}>
                    <Typography variant="caption" color="text.secondary" display="block">Sueldo Neto</Typography>
                    <Typography variant="body2" fontWeight="bold" color="success.dark">{formatCurrency(e.net_amount)}</Typography>
                  </Grid>
                </Grid>

                <Divider sx={{ my: 1.5 }} />

                <Box display="flex" justifyContent="space-between" alignItems="center">
                  <Box display="flex" alignItems="center" gap={0.5}>
                    {e.has_active_loan && (
                      <Chip label="💰 Préstamo Activo" size="small" color="error" variant="outlined" sx={{ fontSize: '0.65rem', height: 20 }} />
                    )}
                  </Box>
                  <Box display="flex" gap={0.5}>
                    <Tooltip title="Ver detalle">
                      <IconButton size="small" onClick={() => { setDetailEntry(e); setOpenDetail(true); }}>
                        <ViewIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                    {e.status === 'draft' && (
                      <>
                        <Tooltip title="Ajustes">
                          <IconButton 
                            size="small" 
                            color="primary" 
                            onClick={() => {
                              setEditingEntry(e as unknown as PayrollEntry);
                              setOpenEdit(true);
                            }}
                          >
                            <EditIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Confirmar">
                          <IconButton size="small" color="success" onClick={() => handleConfirm(e.id as number)}>
                            <ConfirmIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        {period?.status !== 'paid' && (
                          <Tooltip title="Eliminar borrador">
                            <IconButton size="small" color="error" onClick={() => setDeleteEntry(e as unknown as PayrollEntry)}>
                              <DeleteDraftIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        )}
                      </>
                    )}
                    {e.status === 'confirmed' && !!e.loanInstallments?.length && canEditLoanOf(e) && (
                      <Tooltip title="Cambiar cuota de préstamo">
                        <IconButton size="small" color="primary" onClick={() => setLoanEdit({ entryId: e.id as number, loanId: e.loanInstallments![0].loan_id })}>
                          <LoanDeductionIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    )}
                    {e.status === 'confirmed' && (
                      <Tooltip title="Pagar">
                        <IconButton size="small" color="info" onClick={() => handlePayItem(e.id as number)}>
                          <PaymentIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    )}
                    {e.status === 'paid' && (
                      <Tooltip title={e.signature_url ? 'Volver a firmar recibo' : 'Firmar recibo'}>
                        <IconButton size="small" color={e.signature_url ? 'default' : 'warning'} onClick={() => setSignEntry(e)}>
                          <SignatureIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    )}
                  </Box>
                </Box>
              </CardContent>
            </Card>
          ))}
        </Stack>
      ) : (
        /* Vista Desktop (Tabla) */
        <TableContainer component={Paper}>
          <Table size="small">
            <TableHead>
              <TableRow sx={{ bgcolor: 'grey.50' }}>
                <TableCell><strong>Empleado</strong></TableCell>
                <TableCell align="center" sx={{ maxWidth: '120px' }}><strong>Presentismo</strong></TableCell>
                <TableCell align="right"><strong>Base</strong></TableCell>
                <TableCell align="right"><strong>Hs Extras</strong></TableCell>
                <TableCell align="right"><strong>Sueldo Bruto</strong></TableCell>
                <TableCell align="right"><strong>Adelantos</strong></TableCell>
                <TableCell align="right"><strong>Otros Haberes</strong></TableCell>
                <TableCell align="right"><strong>Retenciones</strong></TableCell>
                <TableCell align="right">
                  <Box display="inline-flex" alignItems="center" gap={0.25}>
                    {canBulkDeposit && (
                      <Tooltip title="Carga masiva de depósitos">
                        <IconButton size="small" className="no-print" onClick={() => setOpenBulkDeposits(true)} aria-label="Carga masiva de depósitos" sx={{ p: 0.25 }}>
                          <BulkDepositIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    )}
                    <strong>Depósito</strong>
                  </Box>
                </TableCell>
                <TableCell align="right"><strong>Sueldo Neto</strong></TableCell>
                <TableCell align="center"><strong>Estado</strong></TableCell>
                <TableCell align="center" className="no-print"><strong>Acciones</strong></TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
              {filteredEntries.map((e: any) => (
                <TableRow key={e.id as number} hover>
                  <TableCell>
                    <Typography variant="body2" fontWeight="bold">{(e.employee as Record<string, string>)?.lastname}, {(e.employee as Record<string, string>)?.name}</Typography>
                    <Box display="flex" alignItems="center" gap={0.5}>
                      <Typography variant="caption" color="text.secondary">DNI: {(e.employee as Record<string, string>)?.dni}</Typography>
                      <Chip
                        label={payTypeLabel((e.employee as Record<string, string>)?.pay_type)}
                        size="small"
                        variant="outlined"
                        color={isFixedSalaryPayType((e.employee as Record<string, string>)?.pay_type) ? 'primary' : 'default'}
                        sx={{ fontSize: '0.65rem', height: 20 }}
                      />
                    </Box>
                  </TableCell>
                  <TableCell align="center" sx={{ maxWidth: '120px' }}>
                    {e.perfect_attendance ? (
                      <Chip label="✓ Perfecto" size="small" color="success" variant="outlined" />
                    ) : (
                      <Box>
                        {Number(e.absent_unjustified) > 0 && (
                          <Tooltip title={`${e.absent_unjustified} falta(s) injustificada(s)`}>
                            <Chip label={`${e.absent_unjustified} injust.`} size="small" color="error" sx={{ mr: 0.5, mb: 0.5 }} />
                          </Tooltip>
                        )}
                        {Number(e.absent_justified) > 0 && (
                          <Tooltip title={`${e.absent_justified} falta(s) justificada(s)`}>
                            <Chip label={`${e.absent_justified} just.`} size="small" color="warning" sx={{ mr: 0.5, mb: 0.5 }} />
                          </Tooltip>
                        )}
                        {Number(e.medical_leave_count) > 0 && (
                          <Tooltip title={`${e.medical_leave_count} día(s) licencia médica`}>
                            <Chip label={`${e.medical_leave_count} lic. méd.`} size="small" color="info" sx={{ mr: 0.5, mb: 0.5 }} />
                          </Tooltip>
                        )}
                        {Number(e.vacation_count) > 0 && (
                          <Tooltip title={`${e.vacation_count} día(s) de vacaciones`}>
                            <Chip label={`${e.vacation_count} vac.`} size="small" sx={{ mr: 0.5, mb: 0.5 }} />
                          </Tooltip>
                        )}
                      </Box>
                    )}
                    {Number(e.late_count) > 0 && (
                      <Typography variant="caption" color="warning.main" display="block">{e.late_count as number} llegada(s) tarde</Typography>
                    )}
                    {(e.rate_fallback_warnings || []).map((w: { concept_id: number; label: string }) => (
                      <Tooltip key={w.concept_id} title={`Sin tarifa configurada para "${w.label}" — se pagó a la tarifa general del empleado.`}>
                        <Chip className="no-print" label={`Sin tarifa: ${w.label}`} size="small" color="warning" sx={{ mr: 0.5, mb: 0.5 }} />
                      </Tooltip>
                    ))}
                  </TableCell>
                  <TableCell align="right">
                    {isFixedSalaryPayType((e.employee as Record<string, string>)?.pay_type) ? (
                      <>
                        <Typography variant="body2">{(e.employee as Record<string, string>)?.pay_type === 'biweekly_fixed' ? 'Sueldo Quincenal' : 'Sueldo Mensual'}</Typography>
                        <Typography variant="caption" color="text.secondary">{formatCurrency(e.regular_amount as number)}</Typography>
                      </>
                    ) : (
                      <>
                        <Typography variant="body2">
                          {parseFloat((Number(e.total_regular_hours || 0) - Number(e.total_overtime_50_hours || 0) - Number(e.total_overtime_100_hours || 0)).toFixed(2))}h
                        </Typography>
                        <Typography variant="caption" color="text.secondary">{formatCurrency(e.regular_amount as number)}</Typography>
                      </>
                    )}
                  </TableCell>
                  <TableCell align="right">
                    <Typography variant="body2">{Number(e.total_overtime_50_hours) + Number(e.total_overtime_100_hours)}h</Typography>
                    <Typography variant="caption" color="text.secondary">{formatCurrency(Number(e.overtime_50_amount) + Number(e.overtime_100_amount))}</Typography>
                  </TableCell>
                  <TableCell align="right" sx={{ bgcolor: 'grey.50' }}><strong>{formatCurrency(e.gross_amount as number)}</strong></TableCell>
                  <TableCell align="right">
                    <Typography variant="body2" color="error">-{formatCurrency(e.advances_deducted as number)}</Typography>
                    {Number(e.loan_installments_deducted) > 0 && (
                      <Typography variant="caption" color="error" display="block">Cuota: -{formatCurrency(e.loan_installments_deducted)}</Typography>
                    )}
                    {entryLoanFlag(e.loanInstallments) && (
                      <Chip label={entryLoanFlag(e.loanInstallments)} size="small" color="warning" variant="outlined" sx={{ fontSize: '0.65rem', height: 20 }} />
                    )}
                  </TableCell>
                  {(() => {
                    const extraPaymentsFromAdjustments = (e.adjustments || [])
                      .filter((a: PayrollAdjustment) => a.type === 'bonus')
                      .reduce((sum: number, a: PayrollAdjustment) => sum + Number(a.amount), 0);
                    const extraPaymentsFromLines = (e.lines || [])
                      .filter((l: PayrollLine) => !['regular', 'fixed', 'extras_50', 'extras_100'].includes(l.line_type))
                      .reduce((sum: number, l: PayrollLine) => sum + Number(l.subtotal), 0);
                    const extraPayments = extraPaymentsFromAdjustments + extraPaymentsFromLines;
                    const deductions = (e.adjustments || [])
                      .filter((a: PayrollAdjustment) => a.type === 'deduction')
                      .reduce((sum: number, a: PayrollAdjustment) => sum + Number(a.amount), 0);
                    
                    return (
                      <>
                        <TableCell align="right">
                          {extraPayments > 0 ? (
                            <Typography variant="body2" color="success.main" fontWeight="medium">
                              +{formatCurrency(extraPayments)}
                            </Typography>
                          ) : '—'}
                        </TableCell>
                        <TableCell align="right">
                          {deductions > 0 ? (
                            <Typography variant="body2" color="error.main" fontWeight="medium">
                              -{formatCurrency(deductions)}
                            </Typography>
                          ) : '—'}
                        </TableCell>
                        <TableCell align="right">
                          {sumByType(e.adjustments, 'deposit') > 0 ? (
                            <Typography variant="body2" color="info.main" fontWeight="medium">
                              -{formatCurrency(sumByType(e.adjustments, 'deposit'))}
                            </Typography>
                          ) : '—'}
                        </TableCell>
                      </>
                    );
                  })()}
                  <TableCell align="right" sx={{ bgcolor: 'success.50' }}>
                    <Typography fontWeight="bold" color="success.dark">{formatCurrency(e.net_amount as number)}</Typography>
                  </TableCell>
                  <TableCell align="center">
                    <Chip
                      label={e.status === 'draft' ? 'Borrador' : e.status === 'confirmed' ? 'Confirmado' : 'Pagado'}
                      size="small"
                      color={e.status === 'paid' ? 'info' : e.status === 'confirmed' ? 'success' : 'warning'}
                    />
                  </TableCell>
                  <TableCell align="center" className="no-print">
                    <Box display="flex" justifyContent="center">
                      <Tooltip title="Ver detalle">
                        <IconButton size="small" onClick={() => { setDetailEntry(e); setOpenDetail(true); }}>
                          <ViewIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                      {e.status === 'draft' && (
                        <>
                          <Tooltip title="Ajustes (Extras/Retenciones)">
                            <IconButton size="small" color="primary" onClick={() => {
                              setEditingEntry(e as unknown as PayrollEntry);
                              setOpenEdit(true);
                            }}>
                              {e.has_active_loan ? (
                                <Badge
                                  variant="dot"
                                  sx={{
                                    '& .MuiBadge-dot': {
                                      bgcolor: '#ef4444',
                                      width: 10,
                                      height: 10,
                                      borderRadius: '50%',
                                      animation: 'pulse-loan 2s ease-in-out infinite',
                                      '@keyframes pulse-loan': {
                                        '0%, 100%': { transform: 'scale(1)', opacity: 1 },
                                        '50%': { transform: 'scale(1.4)', opacity: 0.7 },
                                      },
                                    },
                                  }}
                                >
                                  <EditIcon fontSize="small" />
                                </Badge>
                              ) : (
                                <EditIcon fontSize="small" />
                              )}
                            </IconButton>
                          </Tooltip>
                          {e.has_active_loan && (() => {
                            const parts: string[] = [];
                            if (Number(e.total_remaining_usd) > 0) parts.push(`USD ${Number(e.total_remaining_usd).toLocaleString('es-AR', { minimumFractionDigits: 2 })}`);
                            if (Number(e.total_remaining_ars) > 0) parts.push(`$${Number(e.total_remaining_ars).toLocaleString('es-AR', { minimumFractionDigits: 2 })}`);
                            const saldoText = parts.join(' + ');
                            return (
                            <Tooltip title={`Préstamo activo: ${e.active_loans_count} préstamo(s) — Saldo: ${saldoText}`}>
                              <Typography
                                variant="caption"
                                sx={{
                                  color: '#ef4444',
                                  fontWeight: 700,
                                  fontSize: '0.65rem',
                                  cursor: 'default',
                                  lineHeight: 1,
                                  display: 'flex',
                                  alignItems: 'center',
                                }}
                              >
                                💰
                              </Typography>
                            </Tooltip>
                            );
                          })()}
                          <Tooltip title="Confirmar liquidación"><IconButton size="small" color="success" onClick={() => handleConfirm(e.id as number)}><ConfirmIcon fontSize="small" /></IconButton></Tooltip>
                          {period?.status !== 'paid' && (
                            <Tooltip title="Eliminar borrador"><IconButton size="small" color="error" onClick={() => setDeleteEntry(e as unknown as PayrollEntry)}><DeleteDraftIcon fontSize="small" /></IconButton></Tooltip>
                          )}
                        </>
                      )}
                      {e.status === 'confirmed' && !!e.loanInstallments?.length && canEditLoanOf(e) && (
                        <Tooltip title="Cambiar cuota de préstamo"><IconButton size="small" color="primary" onClick={() => setLoanEdit({ entryId: e.id as number, loanId: e.loanInstallments![0].loan_id })}><LoanDeductionIcon fontSize="small" /></IconButton></Tooltip>
                      )}
                      {e.status === 'confirmed' && (
                        <Tooltip title="Marcar como pagado"><IconButton size="small" color="info" onClick={() => handlePayItem(e.id as number)}><PaymentIcon fontSize="small" /></IconButton></Tooltip>
                      )}
                      {e.status === 'paid' && (
                        <Tooltip title={e.signature_url ? 'Volver a firmar recibo' : 'Firmar recibo'}>
                          <IconButton size="small" color={e.signature_url ? 'default' : 'warning'} onClick={() => setSignEntry(e)}>
                            <SignatureIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      )}
                    </Box>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
        )}
      </Box>

      {/* Detail Dialog */}
      <AppDialog open={openDetail} onClose={() => setOpenDetail(false)} maxWidth="md" fullWidth fullScreen={isMobile}>
        {detailEntry && (
          <>
            <DialogTitle className="no-print" sx={{ pb: 0 }}>
              Detalle de Liquidación
            </DialogTitle>
            <DialogContent>
              <Box className="print-area" sx={{ pt: 1 }}>
                {/* Header */}
                <Box mb={2}>
                  <Typography variant="h6" fontWeight={700} sx={{ letterSpacing: '-0.02em' }}>
                    {detailEntry.employee?.lastname}, {detailEntry.employee?.name}
                  </Typography>
                  <Box display="flex" alignItems="center" gap={1} flexWrap="wrap">
                    <Typography variant="body2" color="text.secondary">DNI: {detailEntry.employee?.dni}</Typography>
                    <Typography variant="body2" color="text.secondary">·</Typography>
                    <Typography variant="body2" color="text.secondary">{detailEntry.employee?.position || 'Sin cargo'}</Typography>
                    <Typography variant="body2" color="text.secondary">·</Typography>
                    <Chip
                      label={payTypeLabel(detailEntry.employee?.pay_type)}
                      size="small" variant="outlined"
                      color={isFixedSalaryPayType(detailEntry.employee?.pay_type) ? 'primary' : 'default'}
                      sx={{ fontSize: '0.7rem', height: 20 }}
                    />
                    <Chip
                      label={detailEntry.status === 'paid' ? 'Pagado' : detailEntry.status === 'confirmed' ? 'Confirmado' : 'Borrador'}
                      size="small"
                      color={detailEntry.status === 'paid' ? 'info' : detailEntry.status === 'confirmed' ? 'success' : 'warning'}
                      sx={{ fontSize: '0.7rem', height: 20 }}
                    />
                  </Box>
                  {period && (
                    <Box mt={0.5}>
                      <Typography variant="body2" fontWeight={600} color="text.primary">
                        {formatPeriodLabel(period)}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {period.start_date.split('-').reverse().join('/')} — {period.end_date.split('-').reverse().join('/')}
                      </Typography>
                    </Box>
                  )}
                </Box>

                <Divider sx={{ my: 1.5 }} />

                {/* Asistencia y Horas — no aplica al aguinaldo */}
                {!isSac && (<>
                <Box display="flex" gap={3} mb={2} flexWrap="wrap">
                  <Box flex={1} minWidth={140}>
                    <Typography variant="overline" color="text.secondary" fontWeight={600}>Asistencia</Typography>
                    {detailEntry.perfect_attendance ? (
                      <Typography variant="body2" color="success.main" fontWeight={600}>✓ Presentismo perfecto</Typography>
                    ) : (
                      <Stack spacing={0.25} mt={0.5}>
                        {Number(detailEntry.absent_unjustified) > 0 && <Typography variant="body2" color="error.main">• {detailEntry.absent_unjustified} falta(s) injustificada(s)</Typography>}
                        {Number(detailEntry.absent_justified) > 0 && <Typography variant="body2" color="warning.main">• {detailEntry.absent_justified} falta(s) justificada(s)</Typography>}
                        {Number(detailEntry.medical_leave_count) > 0 && <Typography variant="body2" color="info.main">• {detailEntry.medical_leave_count} día(s) lic. médica</Typography>}
                        {Number(detailEntry.vacation_count) > 0 && <Typography variant="body2">• {detailEntry.vacation_count} día(s) vacaciones</Typography>}
                      </Stack>
                    )}
                    {Number(detailEntry.late_count) > 0 && (
                      <Typography variant="body2" color="warning.main">• {detailEntry.late_count} llegada(s) tarde</Typography>
                    )}
                  </Box>
                  <Box flex={2} minWidth={280}>
                    <Typography variant="overline" color="text.secondary" fontWeight={600}>Horas en Planta (PEP)</Typography>
                    {detailEntry.pep_summary && detailEntry.pep_summary.total_pep_hours > 0 ? (
                      <TableContainer component={Paper} variant="outlined" sx={{ mt: 0.5 }}>
                        <Table size="small">
                          <TableHead>
                            <TableRow sx={{ bgcolor: 'grey.50' }}>
                              <TableCell sx={{ py: 0.25, px: 1 }}><Typography variant="caption" fontWeight="bold">Concepto</Typography></TableCell>
                              <TableCell align="right" sx={{ py: 0.25, px: 1 }}><Typography variant="caption" fontWeight="bold">Regular</Typography></TableCell>
                              <TableCell align="right" sx={{ py: 0.25, px: 1 }}><Typography variant="caption" fontWeight="bold">50%</Typography></TableCell>
                              <TableCell align="right" sx={{ py: 0.25, px: 1 }}><Typography variant="caption" fontWeight="bold">100%</Typography></TableCell>
                              <TableCell align="right" sx={{ py: 0.25, px: 1 }}><Typography variant="caption" fontWeight="bold">Total</Typography></TableCell>
                            </TableRow>
                          </TableHead>
                          <TableBody>
                            {(() => {
                              const isFixedSalary = isFixedSalaryPayType(detailEntry.employee?.pay_type);

                              const ocaReg = Number(detailEntry.pep_summary.pep_oca?.regular_hours || 0);
                              const oca50 = Number(detailEntry.pep_summary.pep_oca?.overtime_50_hours || 0);
                              const oca100 = Number(detailEntry.pep_summary.pep_oca?.overtime_100_hours || 0);
                              const pepOcaSimples = isFixedSalary ? ocaReg : ocaReg - oca50 - oca100;

                              const regReg = Number(detailEntry.pep_summary.pep_regular?.regular_hours || 0);
                              const reg50 = Number(detailEntry.pep_summary.pep_regular?.overtime_50_hours || 0);
                              const reg100 = Number(detailEntry.pep_summary.pep_regular?.overtime_100_hours || 0);
                              const pepRegSimples = isFixedSalary ? regReg : regReg - reg50 - reg100;

                              const totalSimples = pepOcaSimples + pepRegSimples;
                              const total50 = oca50 + reg50;
                              const total100 = oca100 + reg100;
                              // regular_hours ya es la fuente de verdad de horas PEP para ambos pay_types
                              const totalPep = ocaReg + regReg;

                              return (
                                <TableRow>
                                  <TableCell sx={{ py: 0.25, px: 1 }}><Typography variant="body2" fontWeight="medium">PEP (Total)</Typography></TableCell>
                                  <TableCell align="right" sx={{ py: 0.25, px: 1 }}>
                                    <Typography variant="body2">{totalSimples.toFixed(1)}h</Typography>
                                  </TableCell>
                                  <TableCell align="right" sx={{ py: 0.25, px: 1 }}>
                                    <Typography variant="body2">{total50.toFixed(1)}h</Typography>
                                  </TableCell>
                                  <TableCell align="right" sx={{ py: 0.25, px: 1 }}>
                                    <Typography variant="body2">{total100.toFixed(1)}h</Typography>
                                  </TableCell>
                                  <TableCell align="right" sx={{ py: 0.25, px: 1 }}>
                                    <Typography variant="body2" fontWeight="bold">{totalPep.toFixed(1)}h</Typography>
                                  </TableCell>
                                </TableRow>
                              );
                            })()}
                          </TableBody>
                        </Table>
                      </TableContainer>
                    ) : (
                      <Typography variant="body2" color="text.secondary" sx={{ mt: 1, fontStyle: 'italic' }}>
                        Sin horas en planta (PEP) registradas en este período.
                      </Typography>
                    )}
                  </Box>
                </Box>

                <Divider sx={{ my: 1.5 }} />
                </>)}

                {/* Desglose de haberes */}
                <Typography variant="overline" color="text.secondary" fontWeight={600}>Desglose de haberes</Typography>
                <Stack spacing={0.5} mt={1} mb={1}>
                  {(() => {
                    if (isFinalEntry(detailEntry.lines)) {
                      return <FinalLinesBlock lines={detailEntry.lines || []} adjustments={detailEntry.adjustments as PayrollAdjustment[]} grossAmount={Number(detailEntry.gross_amount)} formatCurrency={formatCurrency} />;
                    }
                    if (detailEntry.lines && detailEntry.lines.length > 0) {
                      const isFixedSalary = isFixedSalaryPayType(detailEntry.employee?.pay_type);

                      const displayLines = buildDisplayLines(detailEntry.lines, isFixedSalary, periodHolidays);

                      const totalHours = isFixedSalary
                        ? 0
                        : displayLines
                            .filter((l: PayrollLine) => ['regular', 'extras_50', 'extras_100', 'holiday', 'medical_leave', 'justified'].includes(l.line_type))
                            .reduce((sum: number, l: PayrollLine) => sum + Number(l.quantity || 0), 0);

                      return (
                        <TableContainer component={Paper} variant="outlined" sx={{ border: 'none', bgcolor: 'transparent' }}>
                          <Table size="small" sx={{ mb: 1, '& th, & td': { borderBottom: 'none', py: 0.5, px: 0 } }}>
                            <TableHead>
                              <TableRow>
                                <TableCell><Typography variant="caption" color="text.secondary">Concepto</Typography></TableCell>
                                <TableCell align="right"><Typography variant="caption" color="text.secondary">Cant.</Typography></TableCell>
                                <TableCell align="right"><Typography variant="caption" color="text.secondary">Tarifa</Typography></TableCell>
                                <TableCell align="right"><Typography variant="caption" color="text.secondary">Subtotal</Typography></TableCell>
                              </TableRow>
                            </TableHead>
                            <TableBody>
                              {displayLines.map((line: DisplayLine) => (
                                <TableRow key={line.id}>
                                  <TableCell sx={{ maxWidth: { xs: 150, sm: 400, md: 500 } }}>
                                    <Typography variant="body2" sx={{ whiteSpace: 'normal', wordWrap: 'break-word' }}>
                                      {line.label}
                                    </Typography>
                                    {line.holidayDetail && (
                                      <Typography variant="caption" color="text.secondary" sx={{ display: 'block', whiteSpace: 'normal', wordWrap: 'break-word' }}>
                                        {line.holidayDetail}
                                      </Typography>
                                    )}
                                  </TableCell>
                                  <TableCell align="right"><Typography variant="body2">{Number(line.quantity).toFixed(1)}</Typography></TableCell>
                                  <TableCell align="right"><Typography variant="body2">{formatCurrency(line.rate)}</Typography></TableCell>
                                  <TableCell align="right"><Typography variant="body2">{formatCurrency(line.subtotal)}</Typography></TableCell>
                                </TableRow>
                              ))}

                              {/* Bonus adjustments inside the table */}
                              {(detailEntry.adjustments as PayrollAdjustment[])?.filter((a: PayrollAdjustment) => a.type === 'bonus').map((a: PayrollAdjustment) => (
                                <TableRow key={a.id}>
                                  <TableCell sx={{ maxWidth: { xs: 150, sm: 400, md: 500 } }}>
                                    <Typography variant="body2" color="success.main" sx={{ whiteSpace: 'normal', wordWrap: 'break-word' }}>
                                      Pagos extra ({a.label})
                                    </Typography>
                                  </TableCell>
                                  <TableCell align="right"><Typography variant="body2" color="success.main">—</Typography></TableCell>
                                  <TableCell align="right"><Typography variant="body2" color="success.main">—</Typography></TableCell>
                                  <TableCell align="right"><Typography variant="body2" color="success.main">+{formatCurrency(a.amount)}</Typography></TableCell>
                                </TableRow>
                              ))}

                              {/* Divider inside table */}
                              <TableRow>
                                <TableCell colSpan={4} sx={{ py: 0.5 }}>
                                  <Divider />
                                </TableCell>
                              </TableRow>

                              {/* Sueldo Bruto inside table */}
                              <TableRow>
                                <TableCell>
                                  <Typography variant="body2" fontWeight={600}>Sueldo bruto</Typography>
                                </TableCell>
                                <TableCell align="right">
                                  <Typography variant="body2" fontWeight={600}>
                                    {isFixedSalary ? '—' : Number(totalHours).toFixed(1)}
                                  </Typography>
                                </TableCell>
                                <TableCell align="right">
                                  <Typography variant="body2" fontWeight={600}>—</Typography>
                                </TableCell>
                                <TableCell align="right">
                                  <Typography variant="body2" fontWeight={600}>
                                    {formatCurrency(detailEntry.gross_amount)}
                                  </Typography>
                                </TableCell>
                              </TableRow>
                            </TableBody>
                          </Table>
                        </TableContainer>
                      );
                    } else {
                      return (
                        <>
                          <Box display="flex" justifyContent="space-between">
                            <Typography variant="body2">
                              {isFixedSalaryPayType(detailEntry.employee?.pay_type)
                                ? (detailEntry.employee?.pay_type === 'biweekly_fixed' ? 'Sueldo quincenal' : 'Sueldo mensual')
                                : `Horas regulares (${parseFloat((Number(detailEntry.total_regular_hours || 0) - Number(detailEntry.total_overtime_50_hours || 0) - Number(detailEntry.total_overtime_100_hours || 0)).toFixed(2))}h)`}
                            </Typography>
                            <Typography variant="body2">{formatCurrency(detailEntry.regular_amount)}</Typography>
                          </Box>
                          {Number(detailEntry.overtime_50_amount) > 0 && (
                            <Box display="flex" justifyContent="space-between">
                              <Typography variant="body2">Horas extra 50% ({detailEntry.total_overtime_50_hours}h)</Typography>
                              <Typography variant="body2">{formatCurrency(detailEntry.overtime_50_amount)}</Typography>
                            </Box>
                          )}
                          {Number(detailEntry.overtime_100_amount) > 0 && (
                            <Box display="flex" justifyContent="space-between">
                              <Typography variant="body2">Horas extra 100% ({detailEntry.total_overtime_100_hours}h)</Typography>
                              <Typography variant="body2">{formatCurrency(detailEntry.overtime_100_amount)}</Typography>
                            </Box>
                          )}
                          {detailEntry.adjustments?.filter((a: { type: string; id: number; label: string; amount: number }) => a.type === 'bonus').map((a: { type: string; id: number; label: string; amount: number }) => (
                            <Box display="flex" justifyContent="space-between" key={a.id}>
                              <Typography variant="body2" color="success.main">
                                Pagos extra ({a.label})
                              </Typography>
                              <Typography variant="body2" color="success.main">+{formatCurrency(a.amount)}</Typography>
                            </Box>
                          ))}
                          <Divider />
                          <Box display="flex" justifyContent="space-between">
                            <Typography variant="body2" fontWeight={600}>Sueldo bruto</Typography>
                            <Typography variant="body2" fontWeight={600}>{formatCurrency(detailEntry.gross_amount)}</Typography>
                          </Box>
                        </>
                      );
                    }
                  })()}
                </Stack>

                <Divider sx={{ my: 1.5 }} />

                {/* Deducciones */}
                <Typography variant="overline" color="text.secondary" fontWeight={600}>Deducciones</Typography>
                <Stack spacing={0.5} mt={1} mb={1}>
                  {Number(detailEntry.advances_deducted) > 0 && (
                    detailEntry.advances && detailEntry.advances.length > 0 ? (
                      detailEntry.advances.map((adv: { id: number; amount: number; payment_method?: string; date: string }) => (
                        <Box display="flex" justifyContent="space-between" key={adv.id}>
                          <Typography variant="body2" color="error.main">
                            Adelanto
                            <Typography component="span" variant="caption" color="text.secondary"> ({formatAdvanceLabel(adv)})</Typography>
                          </Typography>
                          <Typography variant="body2" color="error.main">-{formatCurrency(adv.amount)}</Typography>
                        </Box>
                      ))
                    ) : (
                      <Box display="flex" justifyContent="space-between">
                        <Typography variant="body2" color="error.main">Adelantos</Typography>
                        <Typography variant="body2" color="error.main">-{formatCurrency(detailEntry.advances_deducted)}</Typography>
                      </Box>
                    )
                  )}
                  <LoanReceiptLines installments={detailEntry.loanInstallments} total={Number(detailEntry.loan_installments_deducted)} />
                  {detailEntry.adjustments?.filter((a: { type: string; id: number; label: string; amount: number }) => a.type === 'deduction').map((a: { type: string; id: number; label: string; amount: number }) => (
                    <Box display="flex" justifyContent="space-between" key={a.id}>
                      <Typography variant="body2" color="error.main">
                        Retenciones ({a.label})
                      </Typography>
                      <Typography variant="body2" color="error.main">-{formatCurrency(a.amount)}</Typography>
                    </Box>
                  ))}
                  {detailEntry.adjustments?.filter((a: { type: string }) => a.type === 'deposit').map((a: { id: number; label: string; amount: number }) => (
                    <Box display="flex" justifyContent="space-between" key={a.id}>
                      <Typography variant="body2" color="info.main">
                        Recibo / Depósito ({a.label})
                      </Typography>
                      <Typography variant="body2" color="info.main">-{formatCurrency(a.amount)}</Typography>
                    </Box>
                  ))}
                  {Number(detailEntry.advances_deducted) === 0 && Number(detailEntry.loan_installments_deducted) === 0 && !detailEntry.loanInstallments?.length && (!detailEntry.adjustments || detailEntry.adjustments.filter((a: { type: string }) => a.type === 'deduction' || a.type === 'deposit').length === 0) && (
                    <Typography variant="body2" color="text.secondary">Sin deducciones</Typography>
                  )}
                </Stack>

                <Divider sx={{ my: 1.5 }} />

                {/* Neto */}
                <Box display="flex" justifyContent="space-between" alignItems="center" sx={{ bgcolor: 'success.50', borderRadius: 1, px: 1.5, py: 1 }}>
                  <Typography variant="subtitle1" fontWeight={700}>Neto a cobrar</Typography>
                  <Typography variant="h6" fontWeight={700} color="success.dark">{formatCurrency(detailEntry.net_amount)}</Typography>
                </Box>

                {/* Firma de conformidad */}
                {detailEntry.signature_url && (
                  <>
                    <Divider sx={{ my: 1.5 }} />
                    <Typography variant="body2" textAlign="center" sx={{ mb: 1 }}>
                      Recibí de conformidad la liquidación detallada arriba.
                    </Typography>
                    <Box display="flex" justifyContent="center" py={1}>
                      <StoredImage src={detailEntry.signature_url} alt="Firma del empleado" style={{ maxHeight: 120, maxWidth: '100%' }} />
                    </Box>
                    <Typography variant="body2" fontWeight={700} textAlign="center">
                      {detailEntry.employee?.lastname}, {detailEntry.employee?.name}
                    </Typography>
                    <Typography variant="caption" color="text.secondary" textAlign="center" display="block">
                      Firma del empleado
                    </Typography>
                  </>
                )}
              </Box>
            </DialogContent>
            <DialogActions className="no-print">
              <Button onClick={() => setOpenDetail(false)}>Cerrar</Button>
              {detailEntry.status === 'paid' && (
                <Button
                  variant="outlined"
                  color={detailEntry.signature_url ? 'inherit' : 'warning'}
                  startIcon={<SignatureIcon />}
                  onClick={() => setSignEntry(detailEntry)}
                >
                  {detailEntry.signature_url ? 'Volver a firmar' : 'Firmar recibo'}
                </Button>
              )}
              <Button variant="outlined" startIcon={<PrintIcon />} onClick={handlePrint}>Imprimir</Button>
            </DialogActions>
          </>
        )}
      </AppDialog>

      {/* Sign Dialog */}
      <AppDialog open={!!signEntry} onClose={() => { setSignEntry(null); setSignatureFile(null); }} maxWidth="xs" fullWidth>
        <DialogTitle>Firmar recibo</DialogTitle>
        <DialogContent>
          {signEntry && (
            <Typography variant="body2" color="text.secondary" mb={2}>
              {signEntry.employee?.lastname}, {signEntry.employee?.name} — Neto {formatCurrency(signEntry.net_amount)}
            </Typography>
          )}
          <SignaturePad label="Firma del empleado" onChange={setSignatureFile} disabled={savingSignature} />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => { setSignEntry(null); setSignatureFile(null); }} disabled={savingSignature}>Cancelar</Button>
          <Button variant="contained" onClick={handleAttachSignature} disabled={!signatureFile || savingSignature}>
            Guardar firma
          </Button>
        </DialogActions>
      </AppDialog>

      <AppDialog open={!!deleteEntry} onClose={() => setDeleteEntry(null)} maxWidth="xs" fullWidth>
        <DialogTitle>Eliminar borrador de liquidación</DialogTitle>
        <DialogContent>
          {deleteEntry && (
            <Typography variant="body2" color="text.secondary" mb={1.5}>
              {deleteEntry.employee?.lastname}, {deleteEntry.employee?.name} — Neto {formatCurrency(deleteEntry.net_amount)}
            </Typography>
          )}
          <Typography>
            Se elimina el borrador y se revierte lo que ya imputaba: las cuotas de préstamo descontadas vuelven a
            {' '}<strong>scheduled</strong> (restituyendo el capital) y los adelantos vinculados a esta quincena quedan sin
            asignar. Esto no se puede deshacer; una regeneración posterior crea un borrador nuevo.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteEntry(null)} disabled={deletingDraft}>Volver</Button>
          <Button color="error" variant="contained" onClick={handleDeleteDraft} disabled={deletingDraft}>
            Eliminar borrador
          </Button>
        </DialogActions>
      </AppDialog>

      {/* Edit Adjustments Dialog */}
      <PayrollAdjustmentsModal
        open={openEdit}
        onClose={() => { setOpenEdit(false); loadData(); }}
        payrollEntryId={editingEntry?.id as number}
        employeeId={editingEntry?.employee?.id as number}
        employeeName={editingEntry?.employee ? `${editingEntry.employee.lastname}, ${editingEntry.employee.name}` : ''}
        // La liquidación viva de la lista: se refresca después de cambiar la cuota.
        entry={entries.find((x) => x.id === editingEntry?.id)}
        canEditLoan={!!editingEntry && canEditLoanOf(editingEntry)}
        onLoanChanged={loadData}
      />
      {loanEdit && (
        <LoanDeductionDialog
          loan={summarizeEntryLoans(entries.find((x) => x.id === loanEdit.entryId)?.loanInstallments).find((l) => l.loanId === loanEdit.loanId) || null}
          entryId={loanEdit.entryId}
          employee={entries.find((x) => x.id === loanEdit.entryId)?.employee}
          onClose={() => setLoanEdit(null)}
          onSaved={loadData}
        />
      )}
      {period && (
        <BulkDepositsModal
          open={openBulkDeposits}
          onClose={() => setOpenBulkDeposits(false)}
          onSaved={(msg) => { setSuccess(msg); loadData(); }}
          payPeriodId={payPeriodId}
          periodLabel={formatPeriodLabel(period)}
          entries={draftEntries}
          formatCurrency={formatCurrency}
          isMobile={isMobile}
        />
      )}
      <RateChangesModal
        open={openRateChanges}
        onClose={() => { setOpenRateChanges(false); loadData(); }}
        payPeriodId={payPeriodId}
      />

      {isPrintingAll && (
        <Box 
          className="print-area" 
          sx={{ 
            display: 'none', 
            '@media print': { 
              display: 'block' 
            } 
          }}
        >
          {filteredEntries.map((entry) => (
            <Box 
              key={entry.id} 
              sx={{ 
                breakInside: 'avoid',
                pageBreakInside: 'avoid',
                borderBottom: '2px dotted #999',
                pb: 2,
                mb: 3,
                '&:last-child': {
                  borderBottom: 'none',
                  pb: 0,
                  mb: 0,
                }
              }}
            >
              {/* Línea 1: Nombre, DNI, Puesto, Jornalizado/Mensualizado */}
              <Box display="flex" justifyContent="space-between" alignItems="center" mb={0.5}>
                <Typography variant="body2" fontWeight={700}>
                  {entry.employee?.lastname}, {entry.employee?.name}
                </Typography>
                <Box display="flex" alignItems="center" gap={1}>
                  <Typography variant="caption" color="text.secondary">DNI: {entry.employee?.dni}</Typography>
                  <Typography variant="caption" color="text.secondary">·</Typography>
                  <Typography variant="caption" color="text.secondary">{entry.employee?.position || 'Sin cargo'}</Typography>
                  <Typography variant="caption" color="text.secondary">·</Typography>
                  <Chip
                    label={payTypeLabel(entry.employee?.pay_type)}
                    size="small"
                    variant="outlined"
                    sx={{ fontSize: '0.65rem', height: 18 }}
                  />
                </Box>
              </Box>

              {/* Línea 2: Quincena y Fecha */}
              {period && (
                <Box display="flex" justifyContent="space-between" alignItems="center" mb={1}>
                  <Typography variant="caption" fontWeight={600}>
                    {formatPeriodLabel(period)}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    Período: {period.start_date.split('-').reverse().join('/')} — {period.end_date.split('-').reverse().join('/')}
                  </Typography>
                </Box>
              )}

              <Divider sx={{ my: 0.75 }} />

              {/* Horas en Planta (PEP) - sin Asistencia */}
              {entry.pep_summary && Number(entry.pep_summary.total_pep_hours || 0) > 0 && (
                <Box mb={1}>
                  <Typography variant="caption" color="text.secondary" fontWeight={600} display="block" mb={0.5}>
                    Horas en Planta (PEP)
                  </Typography>
                  <TableContainer component={Paper} variant="outlined" sx={{ mb: 1, borderRadius: 1 }}>
                    <Table size="small">
                      <TableHead>
                        <TableRow sx={{ bgcolor: 'grey.50' }}>
                          <TableCell sx={{ py: 0.25, px: 1 }}><Typography variant="caption" fontWeight="bold">Concepto</Typography></TableCell>
                          <TableCell align="right" sx={{ py: 0.25, px: 1 }}><Typography variant="caption" fontWeight="bold">Regular</Typography></TableCell>
                          <TableCell align="right" sx={{ py: 0.25, px: 1 }}><Typography variant="caption" fontWeight="bold">50%</Typography></TableCell>
                          <TableCell align="right" sx={{ py: 0.25, px: 1 }}><Typography variant="caption" fontWeight="bold">100%</Typography></TableCell>
                          <TableCell align="right" sx={{ py: 0.25, px: 1 }}><Typography variant="caption" fontWeight="bold">Total</Typography></TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {(() => {
                          const isFixedSalary = isFixedSalaryPayType(entry.employee?.pay_type);

                          const ocaReg = Number(entry.pep_summary.pep_oca?.regular_hours || 0);
                          const oca50 = Number(entry.pep_summary.pep_oca?.overtime_50_hours || 0);
                          const oca100 = Number(entry.pep_summary.pep_oca?.overtime_100_hours || 0);
                          const pepOcaSimples = isFixedSalary ? ocaReg : ocaReg - oca50 - oca100;

                          const regReg = Number(entry.pep_summary.pep_regular?.regular_hours || 0);
                          const reg50 = Number(entry.pep_summary.pep_regular?.overtime_50_hours || 0);
                          const reg100 = Number(entry.pep_summary.pep_regular?.overtime_100_hours || 0);
                          const pepRegSimples = isFixedSalary ? regReg : regReg - reg50 - reg100;

                          const totalSimples = pepOcaSimples + pepRegSimples;
                          const total50 = oca50 + reg50;
                          const total100 = oca100 + reg100;
                          // regular_hours ya es la fuente de verdad de horas PEP para ambos pay_types
                          const totalPep = ocaReg + regReg;

                          return (
                            <TableRow>
                              <TableCell sx={{ py: 0.25, px: 1 }}><Typography variant="caption">PEP (Total)</Typography></TableCell>
                              <TableCell align="right" sx={{ py: 0.25, px: 1 }}><Typography variant="caption">{totalSimples.toFixed(1)}h</Typography></TableCell>
                              <TableCell align="right" sx={{ py: 0.25, px: 1 }}><Typography variant="caption">{total50.toFixed(1)}h</Typography></TableCell>
                              <TableCell align="right" sx={{ py: 0.25, px: 1 }}><Typography variant="caption">{total100.toFixed(1)}h</Typography></TableCell>
                              <TableCell align="right" sx={{ py: 0.25, px: 1 }}><Typography variant="caption" fontWeight="bold">{totalPep.toFixed(1)}h</Typography></TableCell>
                            </TableRow>
                          );
                        })()}
                      </TableBody>
                    </Table>
                  </TableContainer>
                </Box>
              )}

              {/* Desglose de haberes */}
              <Box mb={1}>
                <Typography variant="caption" color="text.secondary" fontWeight={600} display="block" mb={0.25}>
                  Desglose de Haberes
                </Typography>
                {(() => {
                  if (isFinalEntry(entry.lines)) {
                    return <FinalLinesBlock lines={entry.lines || []} adjustments={entry.adjustments as PayrollAdjustment[]} grossAmount={Number(entry.gross_amount)} formatCurrency={formatCurrency} />;
                  }
                  if (entry.lines && entry.lines.length > 0) {
                    const isFixedSalary = isFixedSalaryPayType(entry.employee?.pay_type);

                    const displayLines = buildDisplayLines(entry.lines, isFixedSalary, periodHolidays);

                    const totalHours = isFixedSalary
                      ? 0
                      : displayLines
                          .filter((l: PayrollLine) => ['regular', 'extras_50', 'extras_100', 'holiday', 'medical_leave', 'justified'].includes(l.line_type))
                          .reduce((sum: number, l: PayrollLine) => sum + Number(l.quantity || 0), 0);

                    return (
                      <TableContainer component={Paper} variant="outlined" sx={{ border: 'none', bgcolor: 'transparent' }}>
                        <Table size="small" sx={{ mb: 0.5, '& th, & td': { borderBottom: 'none', py: 0.25, px: 0 } }}>
                          <TableHead>
                            <TableRow>
                              <TableCell sx={{ py: 0.1, px: 0 }}><Typography variant="caption" color="text.secondary">Concepto</Typography></TableCell>
                              <TableCell align="right" sx={{ py: 0.1, px: 0 }}><Typography variant="caption" color="text.secondary">Cant.</Typography></TableCell>
                              <TableCell align="right" sx={{ py: 0.1, px: 0 }}><Typography variant="caption" color="text.secondary">Tarifa</Typography></TableCell>
                              <TableCell align="right" sx={{ py: 0.1, px: 0 }}><Typography variant="caption" color="text.secondary">Subtotal</Typography></TableCell>
                            </TableRow>
                          </TableHead>
                          <TableBody>
                            {displayLines.map((line: DisplayLine) => (
                              <TableRow key={line.id}>
                                <TableCell sx={{ py: 0.1, px: 0, maxWidth: 400 }}>
                                  <Typography variant="caption" sx={{ whiteSpace: 'normal', wordWrap: 'break-word' }}>
                                    {line.label}
                                  </Typography>
                                  {line.holidayDetail && (
                                    <Typography variant="caption" color="text.secondary" sx={{ display: 'block', whiteSpace: 'normal', wordWrap: 'break-word' }}>
                                      {line.holidayDetail}
                                    </Typography>
                                  )}
                                </TableCell>
                                <TableCell align="right" sx={{ py: 0.1, px: 0 }}><Typography variant="caption">{Number(line.quantity).toFixed(1)}</Typography></TableCell>
                                <TableCell align="right" sx={{ py: 0.1, px: 0 }}><Typography variant="caption">{formatCurrency(line.rate)}</Typography></TableCell>
                                <TableCell align="right" sx={{ py: 0.1, px: 0 }}><Typography variant="caption">{formatCurrency(line.subtotal)}</Typography></TableCell>
                              </TableRow>
                            ))}

                            {(entry.adjustments as PayrollAdjustment[])?.filter((a: PayrollAdjustment) => a.type === 'bonus').map((a: PayrollAdjustment) => (
                              <TableRow key={a.id}>
                                <TableCell sx={{ py: 0.1, px: 0, maxWidth: 400 }}>
                                  <Typography variant="caption" color="success.main" sx={{ whiteSpace: 'normal', wordWrap: 'break-word' }}>
                                    Pagos extra ({a.label})
                                  </Typography>
                                </TableCell>
                                <TableCell align="right" sx={{ py: 0.1, px: 0 }}><Typography variant="caption" color="success.main">—</Typography></TableCell>
                                <TableCell align="right" sx={{ py: 0.1, px: 0 }}><Typography variant="caption" color="success.main">—</Typography></TableCell>
                                <TableCell align="right" sx={{ py: 0.1, px: 0 }}><Typography variant="caption" color="success.main">+{formatCurrency(a.amount)}</Typography></TableCell>
                              </TableRow>
                            ))}

                            <TableRow>
                              <TableCell colSpan={4} sx={{ py: 0.25 }}>
                                <Divider />
                              </TableCell>
                            </TableRow>

                            <TableRow>
                              <TableCell sx={{ py: 0.1, px: 0 }}>
                                <Typography variant="caption" fontWeight={600}>Sueldo bruto</Typography>
                              </TableCell>
                              <TableCell align="right" sx={{ py: 0.1, px: 0 }}>
                                <Typography variant="caption" fontWeight={600}>
                                  {isFixedSalary ? '—' : Number(totalHours).toFixed(1)}
                                </Typography>
                              </TableCell>
                              <TableCell align="right" sx={{ py: 0.1, px: 0 }}>
                                <Typography variant="caption" fontWeight={600}>—</Typography>
                              </TableCell>
                              <TableCell align="right" sx={{ py: 0.1, px: 0 }}>
                                <Typography variant="caption" fontWeight={600}>
                                  {formatCurrency(entry.gross_amount)}
                                </Typography>
                              </TableCell>
                            </TableRow>
                          </TableBody>
                        </Table>
                      </TableContainer>
                    );
                  } else {
                    return (
                      <Stack spacing={0.1} mb={0.5}>
                        <Box display="flex" justifyContent="space-between">
                          <Typography variant="caption">
                            {isFixedSalaryPayType(entry.employee?.pay_type)
                              ? (entry.employee?.pay_type === 'biweekly_fixed' ? 'Sueldo quincenal' : 'Sueldo mensual')
                              : `Horas regulares (${parseFloat((Number(entry.total_regular_hours || 0) - Number(entry.total_overtime_50_hours || 0) - Number(entry.total_overtime_100_hours || 0)).toFixed(2))}h)`}
                          </Typography>
                          <Typography variant="caption">{formatCurrency(entry.regular_amount)}</Typography>
                        </Box>
                        {Number(entry.overtime_50_amount) > 0 && (
                          <Box display="flex" justifyContent="space-between">
                            <Typography variant="caption">Horas extra 50% ({entry.total_overtime_50_hours}h)</Typography>
                            <Typography variant="caption">{formatCurrency(entry.overtime_50_amount)}</Typography>
                          </Box>
                        )}
                        {Number(entry.overtime_100_amount) > 0 && (
                          <Box display="flex" justifyContent="space-between">
                            <Typography variant="caption">Horas extra 100% ({entry.total_overtime_100_hours}h)</Typography>
                            <Typography variant="caption">{formatCurrency(entry.overtime_100_amount)}</Typography>
                          </Box>
                        )}
                        {entry.adjustments?.filter((a: PayrollAdjustment) => a.type === 'bonus').map((a: PayrollAdjustment) => (
                          <Box display="flex" justifyContent="space-between" key={a.id}>
                            <Typography variant="caption" color="success.main">
                              Pagos extra ({a.label})
                            </Typography>
                            <Typography variant="caption" color="success.main">+{formatCurrency(a.amount)}</Typography>
                          </Box>
                        ))}
                        <Divider />
                        <Box display="flex" justifyContent="space-between">
                          <Typography variant="caption" fontWeight={600}>Sueldo bruto</Typography>
                          <Typography variant="caption" fontWeight={600}>{formatCurrency(entry.gross_amount)}</Typography>
                        </Box>
                      </Stack>
                    );
                  }
                })()}
              </Box>

              {/* Deducciones */}
              <Box mb={1}>
                <Typography variant="caption" color="text.secondary" fontWeight={600} display="block" mb={0.25}>
                  Deducciones
                </Typography>
                <Stack spacing={0.1}>
                  {Number(entry.advances_deducted) > 0 && (
                    <Box display="flex" justifyContent="space-between">
                      <Typography variant="caption" color="error.main">Adelantos</Typography>
                      <Typography variant="caption" color="error.main">-{formatCurrency(entry.advances_deducted)}</Typography>
                    </Box>
                  )}
                  <LoanReceiptLines installments={entry.loanInstallments} total={Number(entry.loan_installments_deducted)} variant="caption" />
                  {entry.adjustments?.filter((a: PayrollAdjustment) => a.type === 'deduction').map((a: PayrollAdjustment) => (
                    <Box display="flex" justifyContent="space-between" key={a.id}>
                      <Typography variant="caption" color="error.main">
                        Retenciones ({a.label})
                      </Typography>
                      <Typography variant="caption" color="error.main">-{formatCurrency(a.amount)}</Typography>
                    </Box>
                  ))}
                  {entry.adjustments?.filter((a: PayrollAdjustment) => a.type === 'deposit').map((a: PayrollAdjustment) => (
                    <Box display="flex" justifyContent="space-between" key={a.id}>
                      <Typography variant="caption" color="info.main">
                        Recibo / Depósito ({a.label})
                      </Typography>
                      <Typography variant="caption" color="info.main">-{formatCurrency(a.amount)}</Typography>
                    </Box>
                  ))}
                  {Number(entry.advances_deducted) === 0 && Number(entry.loan_installments_deducted) === 0 && !entry.loanInstallments?.length && (!entry.adjustments || entry.adjustments.filter((a: PayrollAdjustment) => a.type === 'deduction' || a.type === 'deposit').length === 0) && (
                    <Typography variant="caption" color="text.secondary">Sin deducciones</Typography>
                  )}
                </Stack>
              </Box>

              <Divider sx={{ my: 0.75 }} />

              {/* Neto */}
              <Box display="flex" justifyContent="space-between" alignItems="center" sx={{ bgcolor: 'success.50', borderRadius: 1, px: 1, py: 0.25 }}>
                <Typography variant="caption" fontWeight={700}>Neto a cobrar</Typography>
                <Typography variant="caption" fontWeight={700} color="success.dark">{formatCurrency(entry.net_amount)}</Typography>
              </Box>
            </Box>
          ))}
        </Box>
      )}
    </Box>
  );
}
