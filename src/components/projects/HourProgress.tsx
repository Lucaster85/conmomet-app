'use client';
import React from 'react';
import { alpha, Box, Tooltip, Typography } from '@mui/material';

interface Props {
  consumed: number;
  // Sin presupuestado (o 0) solo se muestra lo consumido: el usuario no ve el presupuesto o el rubro no tiene bolsa.
  budgeted?: number;
  // La parte manual de `consumed` (FLOWS.md §56): si hay, se muestra el desglose "N hs empleados + M hs manuales".
  manual?: number;
  // Desglose de las horas de empleados en horas REALES (FLOWS.md §102): simples, al 50% y al 100%. Las del 50% / 100% están dentro de las trabajadas.
  // En el consumo del proyecto pesan 1,5 y 2 (una hora al 50% consume 1,5 hs de la bolsa), así que la barra pinta cada tramo con ese peso: el largo total sigue siendo `consumed`.
  simple?: number;
  ot50?: number;
  ot100?: number;
}

const fmt = (n: number) => n.toLocaleString('es-AR', { maximumFractionDigits: 1 });

// Colores de los tramos: simples (verde, el de siempre), 50% (ámbar) y 100% (violeta, para no confundirlo con el rojo de "pasado del presupuesto").
const COLOR_SIMPLE = 'success.main';
const COLOR_OT50 = '#F9A825';
const COLOR_OT100 = '#6A1B9A';
const OT50_WEIGHT = 1.5;
const OT100_WEIGHT = 2;

// Barra de avance de horas de un rubro (consumido / presupuestado): el tramo consumido se divide en simples / al 50% / al 100%, con leyenda en horas reales
// y el desglose empleados + manuales. Sin desglose (o sin horas con recargo) se ve como una sola barra verde.
export default function HourProgress({ consumed, budgeted, manual = 0, simple, ot50 = 0, ot100 = 0 }: Props) {
  const hasDetail = simple !== undefined;
  const breakdown = manual > 0 ? (
    <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 0.25 }}>
      {fmt(Math.max(0, consumed - manual))} hs empleados + {fmt(manual)} hs manuales
    </Typography>
  ) : null;

  // Leyenda en horas reales: lo que se cargó, no lo ponderado. Las manuales cuentan como simples en la barra y se explican en el texto de arriba.
  const legendItems = hasDetail ? [
    { key: 'simple', label: 'simples', hours: simple as number, color: COLOR_SIMPLE },
    { key: 'ot50', label: 'al 50%', hours: ot50, color: COLOR_OT50 },
    { key: 'ot100', label: 'al 100%', hours: ot100, color: COLOR_OT100 },
  ].filter((item) => item.hours > 0 && (item.key === 'simple' ? (ot50 > 0 || ot100 > 0) : true)) : [];
  const legend = legendItems.length > 0 ? (
    <Tooltip title={`Las horas al 50% pesan ${OT50_WEIGHT.toLocaleString('es-AR')} y las del 100% pesan ${OT100_WEIGHT} en lo consumido del proyecto: una hora al 50% consume ${OT50_WEIGHT.toLocaleString('es-AR')} hs de la bolsa.`}>
      <Box display="flex" flexWrap="wrap" columnGap={1.5} rowGap={0.25} sx={{ mt: 0.5 }}>
        {legendItems.map((item) => (
          <Box key={item.key} display="flex" alignItems="center" gap={0.5}>
            <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: item.color, flexShrink: 0 }} />
            <Typography variant="caption" color="text.secondary">{fmt(item.hours)} hs {item.label}</Typography>
          </Box>
        ))}
      </Box>
    </Tooltip>
  ) : null;

  if (!budgeted || budgeted <= 0) {
    return (
      <Box>
        <Typography variant="body2">{fmt(consumed)} hs</Typography>
        {legend}
        {breakdown}
      </Box>
    );
  }

  const isOverBudget = consumed > budgeted;
  // Largo de cada tramo como % de lo presupuestado. Las manuales cuentan como simples. Pasado el 100% se achican todos juntos para que la barra no se desborde.
  const weighted = hasDetail
    ? [
        { key: 'simple', color: COLOR_SIMPLE, hours: Math.max(0, consumed - ot50 * OT50_WEIGHT - ot100 * OT100_WEIGHT) },
        { key: 'ot50', color: COLOR_OT50, hours: ot50 * OT50_WEIGHT },
        { key: 'ot100', color: COLOR_OT100, hours: ot100 * OT100_WEIGHT },
      ]
    : [{ key: 'simple', color: COLOR_SIMPLE, hours: consumed }];
  const scale = Math.max(consumed, budgeted);
  return (
    <Box sx={{ width: '100%', maxWidth: 320 }}>
      <Box display="flex" justifyContent="space-between" mb={0.5}>
        <Typography variant="caption" fontWeight="bold" color={isOverBudget ? 'error.main' : 'text.primary'}>{fmt(consumed)} hs</Typography>
        <Typography variant="caption" color="text.secondary">/ {fmt(budgeted)} hs ({Math.round((consumed / budgeted) * 100)}%)</Typography>
      </Box>
      <Box
        role="progressbar" aria-valuenow={Math.round((consumed / budgeted) * 100)} aria-valuemin={0} aria-valuemax={100}
        sx={{
          display: 'flex', height: 6, borderRadius: 3, overflow: 'hidden',
          bgcolor: (theme) => alpha(theme.palette.success.main, 0.3),
          outline: isOverBudget ? '1px solid' : 'none', outlineColor: 'error.main',
        }}
      >
        {weighted.filter((segment) => segment.hours > 0).map((segment) => (
          <Box key={segment.key} sx={{ width: `${(segment.hours / scale) * 100}%`, bgcolor: segment.color }} />
        ))}
      </Box>
      {legend}
      {breakdown}
    </Box>
  );
}
