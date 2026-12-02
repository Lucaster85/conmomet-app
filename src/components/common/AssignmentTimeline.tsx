'use client';
import React from 'react';
import {
  Box, Card, Stack, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Typography,
} from '@mui/material';

type UserRef = { id: number; name: string; lastname: string };

// Lo mínimo que la línea de tiempo necesita de cada evento: lo cumplen QuoteRequestHistoryEntry (§27g)
// y AdditionalHistoryEntry (§88), que ya llegan ordenados por el backend.
export interface AssignmentTimelineEntry {
  id: string;
  event: string;
  at: string;
  actor: UserRef | null;
  recipients: UserRef[];
  comment?: string | null;
}

const fullName = (u: UserRef) => `${u.lastname}, ${u.name}`;

/**
 * Línea de tiempo del ida y vuelta de una asignación: cards en mobile y tabla en desktop, un evento
 * por fila. Extraída del diálogo de Pedidos de Cotización para reusarla en la ficha del adicional.
 */
export default function AssignmentTimeline({
  entries, labels, loading = false, emptyMessage = 'Sin eventos registrados todavía.',
}: {
  entries: AssignmentTimelineEntry[];
  labels: Record<string, string>;
  loading?: boolean;
  emptyMessage?: string;
}) {
  if (loading) return <Typography variant="body2" color="text.secondary">Cargando…</Typography>;
  if (entries.length === 0) return <Typography variant="body2" color="text.secondary">{emptyMessage}</Typography>;

  return (
    <>
      {/* Mobile Cards */}
      <Box sx={{ display: { xs: 'block', md: 'none' } }}>
        <Stack spacing={1}>
          {entries.map((h) => (
            <Card key={h.id} sx={{ p: 1.5 }}>
              <Typography variant="body2" fontWeight={600}>{labels[h.event] || h.event}</Typography>
              <Typography variant="caption" color="text.secondary" display="block">
                {new Date(h.at).toLocaleString('es-AR')}
                {h.actor ? ` · ${fullName(h.actor)}` : ''}
                {h.recipients.length > 0 ? ` → ${h.recipients.map(fullName).join('; ')}` : ''}
              </Typography>
              {h.comment && <Typography variant="body2" sx={{ mt: 0.5, whiteSpace: 'pre-wrap' }}>{h.comment}</Typography>}
            </Card>
          ))}
        </Stack>
      </Box>
      {/* Desktop Table */}
      <Box sx={{ display: { xs: 'none', md: 'block' } }}>
        <TableContainer>
          <Table size="small">
            <TableHead>
              <TableRow><TableCell>Fecha</TableCell><TableCell>Evento</TableCell><TableCell>De → Para</TableCell><TableCell>Comentario</TableCell></TableRow>
            </TableHead>
            <TableBody>
              {entries.map((h) => (
                <TableRow key={h.id}>
                  <TableCell>{new Date(h.at).toLocaleString('es-AR')}</TableCell>
                  <TableCell>{labels[h.event] || h.event}</TableCell>
                  <TableCell>
                    {h.actor ? fullName(h.actor) : '—'}
                    {h.recipients.length > 0 ? ` → ${h.recipients.map(fullName).join('; ')}` : ''}
                  </TableCell>
                  <TableCell sx={{ whiteSpace: 'pre-wrap' }}>{h.comment || '—'}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Box>
    </>
  );
}
