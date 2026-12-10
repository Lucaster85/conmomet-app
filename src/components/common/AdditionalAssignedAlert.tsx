'use client';
import React, { useEffect, useMemo, useState } from 'react';
import { Box, Button, Typography } from '@mui/material';
import { AssignmentIndOutlined as AssignIcon } from '@mui/icons-material';
import { useRouter } from 'next/navigation';
import { Additional, AdditionalService } from '../../utils/api';
import { useAuth, userHasPermission } from '../../utils/auth';
import DashboardAlertCard, { DashboardAlertItem } from './DashboardAlertCard';
import { useRegisterAlertSummary } from './AlertViewsProvider';
import { ALERT_SHORT_LABEL } from '../../utils/alerts';
import ProjectCodeLabel from '../projects/ProjectCodeLabel';

// Aviso "Adicionales asignados a vos" (ver FLOWS.md §88): adicionales en curso (borrador, activo o
// pausado) de los que el usuario es responsable. La revisión es el id del último evento de
// asignación: si alguien se lo vuelve a asignar (con otro comentario), reaparece aunque ya estuviera
// visto. Sale solo al reasignarlo a otro, finalizarlo o cancelarlo.
export default function AdditionalAssignedAlert() {
  const { user } = useAuth();
  const router = useRouter();
  const hasAccess = userHasPermission(user, 'additionals_read');

  const [assigned, setAssigned] = useState<Additional[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!hasAccess) {
      setLoading(false);
      return;
    }
    AdditionalService.getAll({ assigned_to_me: true })
      .then(setAssigned)
      .catch(() => setAssigned([]))
      .finally(() => setLoading(false));
  }, [hasAccess]);

  const items: DashboardAlertItem[] = useMemo(
    () =>
      assigned.map((a) => {
        const last = a.last_assignment;
        return {
          entity_id: a.id,
          revision: last ? String(last.id) : 'sin-asignacion',
          content: (
            <Box onClick={() => router.push(`/dashboard/additionals/${a.id}`)} sx={{ cursor: 'pointer', '&:hover': { opacity: 0.8 } }}>
              <ProjectCodeLabel project={a} />
              <Typography variant="body2">{a.name}</Typography>
              <Typography variant="caption" color="text.secondary" display="block">
                {a.client?.razonSocial}
                {last?.from ? ` · ${last.event === 'reassigned' ? 'reasignado' : 'asignado'} por ${last.from.name} ${last.from.lastname}` : ''}
                {last ? ` el ${new Date(last.at).toLocaleDateString('es-AR')}` : ''}
              </Typography>
              {last?.comment && (
                <Typography variant="caption" display="block" sx={{ fontStyle: 'italic', whiteSpace: 'pre-wrap' }}>
                  “{last.comment}”
                </Typography>
              )}
            </Box>
          ),
        };
      }),
    [assigned, router]
  );

  const ready = hasAccess && !loading;
  useRegisterAlertSummary(
    ready
      ? { type: 'additional_assigned', label: ALERT_SHORT_LABEL.additional_assigned, total: assigned.length, href: '/dashboard/additionals?tab=active', color: 'info' }
      : null
  );

  if (!ready) return null;

  return (
    <DashboardAlertCard
      type="additional_assigned"
      title="Adicionales asignados a vos"
      icon={<AssignIcon />}
      color="info"
      items={items}
      footer={
        <Button variant="contained" size="small" onClick={() => router.push('/dashboard/additionals?tab=active')}>
          Ver adicionales
        </Button>
      }
    />
  );
}
