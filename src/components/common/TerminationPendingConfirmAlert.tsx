'use client';
import React, { useEffect, useMemo, useState } from 'react';
import { Box, Button, Typography } from '@mui/material';
import { ExitToAppOutlined as PendingConfirmIcon } from '@mui/icons-material';
import { useRouter } from 'next/navigation';
import { EmployeeTerminationService, TerminationPendingConfirmAlertItem } from '../../utils/api';
import { useAuth, userHasPermission } from '../../utils/auth';
import DashboardAlertCard, { DashboardAlertItem } from './DashboardAlertCard';
import { useRegisterAlertSummary } from './AlertViewsProvider';
import { ALERT_SHORT_LABEL } from '../../utils/alerts';

// Egresos en borrador cuya fecha de egreso ya pasó, sin confirmar (PLAN_BAJA_QUINCENA_V2.md §1.6):
// sin este aviso, un borrador sin confirmar puede quedar un mes entero en suspenso (caso real que
// motivó el hotfix). Sin montos a propósito: no lleva employee_salaries_read.
export default function TerminationPendingConfirmAlertWidget() {
  const { user } = useAuth();
  const router = useRouter();
  const hasAccess = userHasPermission(user, 'employee_terminations_read');

  const [alerts, setAlerts] = useState<TerminationPendingConfirmAlertItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!hasAccess) {
      setLoading(false);
      return;
    }
    EmployeeTerminationService.getPendingConfirmAlerts()
      .then(setAlerts)
      .catch(() => setAlerts([]))
      .finally(() => setLoading(false));
  }, [hasAccess]);

  const items: DashboardAlertItem[] = useMemo(
    () =>
      alerts.map((a) => ({
        entity_id: a.id,
        revision: `m${Math.floor(a.days_overdue / 30)}`,
        content: (
          <Box>
            <Typography variant="body2">
              Egreso de <strong>{a.employee.lastname}, {a.employee.name}</strong> sin confirmar
            </Typography>
            <Typography variant="caption" color="text.secondary" display="block">
              Último día {new Date(a.termination_date + 'T12:00:00').toLocaleDateString('es-AR')} ({a.days_overdue} {a.days_overdue === 1 ? 'día' : 'días'} de atraso)
            </Typography>
            <Button size="small" sx={{ mt: 0.5, px: 0 }} onClick={() => router.push(`/dashboard/employees/${a.employee.id}?tab=termination`)}>
              Ver egreso
            </Button>
          </Box>
        ),
      })),
    [alerts, router]
  );

  const ready = hasAccess && !loading;
  useRegisterAlertSummary(
    ready
      ? { type: 'termination_pending_confirm', label: ALERT_SHORT_LABEL.termination_pending_confirm, total: alerts.length, href: '/dashboard/employees', color: 'warning' }
      : null
  );

  if (!ready) return null;

  return (
    <DashboardAlertCard
      type="termination_pending_confirm"
      title="Egresos pendientes de confirmar"
      icon={<PendingConfirmIcon />}
      color="warning"
      items={items}
    />
  );
}
