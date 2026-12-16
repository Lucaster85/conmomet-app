'use client';
import React from 'react';
import { Box, TextField } from '@mui/material';
import { HOUR_OPTIONS, MINUTE_OPTIONS, PartialTime } from '../../utils/partialHours';

// Listas de horas y minutos para un parcial. La usan Presentismo y Carga de horas.
export default function PartialHoursFields({ value, onChange }: { value: PartialTime; onChange: (value: PartialTime) => void }) {
  return (
    <Box display="flex" gap={2}>
      <TextField label="Horas" select fullWidth value={value.hours}
        onChange={(e) => onChange({ ...value, hours: e.target.value })}
        SelectProps={{ native: true }} InputLabelProps={{ shrink: true }}>
        {HOUR_OPTIONS.map((h) => <option key={h} value={h}>{h} h</option>)}
      </TextField>
      <TextField label="Minutos" select fullWidth value={value.minutes}
        onChange={(e) => onChange({ ...value, minutes: e.target.value })}
        SelectProps={{ native: true }} InputLabelProps={{ shrink: true }}>
        {MINUTE_OPTIONS.map((m) => <option key={m} value={m}>{m} min</option>)}
      </TextField>
    </Box>
  );
}
