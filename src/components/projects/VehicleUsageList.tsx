'use client';
import React from 'react';
import { useRouter } from 'next/navigation';
import { Box, Card, Chip, Stack, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Typography } from '@mui/material';
import { OpenInNewOutlined as OpenIcon } from '@mui/icons-material';
import { VehicleUsage } from '../../utils/api';
import { useAuth, userHasPermission } from '../../utils/auth';
import { formatDate } from '../../utils/billing';

interface VehicleUsageListProps {
  usage: VehicleUsage[];
  // Suma la columna «Dónde» (códigos de proyecto / adicional): solo tiene sentido si la lista mezcla más de uno.
  showProjects?: boolean;
}

const vehicleLabel = ({ brand, model, plate }: VehicleUsage['vehicle']) => [[brand, model].filter(Boolean).join(' '), plate].filter(Boolean).join(' — ');
const formatHours = (hours: number) => `${hours.toLocaleString('es-AR', { maximumFractionDigits: 2 })} hs`;
const projectCodes = (row: VehicleUsage) => row.projects.map((p) => p.code).join(' · ');

// Vehículos utilizados según la Carga de Horas (FLOWS.md §118). Son horas de uso del vehículo, no horas-hombre.
export default function VehicleUsageList({ usage, showProjects = false }: VehicleUsageListProps) {
  const router = useRouter();
  const { user } = useAuth();
  const canOpenVehicle = userHasPermission(user, 'vehicles_read');

  if (usage.length === 0) {
    return <Typography color="text.secondary">No hay horas cargadas con grúa/vehículo.</Typography>;
  }

  // Un vehículo eliminado ya no tiene ficha: se muestra pero no se abre.
  const openHandler = ({ vehicle }: VehicleUsage) =>
    canOpenVehicle && !vehicle.deleted ? () => router.push(`/dashboard/vehicles/${vehicle.id}`) : undefined;

  const renderName = (row: VehicleUsage) => (
    <Box display="flex" alignItems="center" gap={0.5} flexWrap="wrap">
      {vehicleLabel(row.vehicle)}
      {openHandler(row) && <OpenIcon fontSize="inherit" />}
      {row.vehicle.deleted && <Chip size="small" variant="outlined" label="Eliminado" />}
    </Box>
  );

  return (
    <>
      {/* Mobile Cards */}
      <Stack spacing={1} sx={{ display: { xs: 'flex', md: 'none' } }}>
        {usage.map((row) => (
          <Card key={row.vehicle.id} sx={{ p: 1.5, borderRadius: 2, cursor: openHandler(row) ? 'pointer' : 'default' }} onClick={openHandler(row)}>
            <Typography variant="body2" fontWeight={600} component="div">{renderName(row)}</Typography>
            <Typography variant="body2">
              <strong>{formatHours(row.hours)}</strong> · {row.days} {row.days === 1 ? 'día' : 'días'}
            </Typography>
            <Typography variant="caption" color="text.secondary" display="block">
              Primer uso: {formatDate(row.first_date)} · Último uso: {formatDate(row.last_date)}
            </Typography>
            {showProjects && <Typography variant="caption" color="text.secondary" display="block">Dónde: {projectCodes(row)}</Typography>}
          </Card>
        ))}
      </Stack>
      {/* Desktop Table */}
      <TableContainer sx={{ display: { xs: 'none', md: 'block' } }}>
        <Table size="small">
          <TableHead>
            <TableRow sx={{ bgcolor: 'grey.50' }}>
              <TableCell>Grúa/Vehículo</TableCell>
              <TableCell align="right">Horas de uso</TableCell>
              <TableCell align="right">Días</TableCell>
              <TableCell>Primer uso</TableCell>
              <TableCell>Último uso</TableCell>
              {showProjects && <TableCell>Dónde</TableCell>}
            </TableRow>
          </TableHead>
          <TableBody>
            {usage.map((row) => (
              <TableRow key={row.vehicle.id} hover sx={{ cursor: openHandler(row) ? 'pointer' : 'default' }} onClick={openHandler(row)}>
                <TableCell>{renderName(row)}</TableCell>
                <TableCell align="right">{formatHours(row.hours)}</TableCell>
                <TableCell align="right">{row.days}</TableCell>
                <TableCell>{formatDate(row.first_date)}</TableCell>
                <TableCell>{formatDate(row.last_date)}</TableCell>
                {showProjects && <TableCell>{projectCodes(row)}</TableCell>}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    </>
  );
}
