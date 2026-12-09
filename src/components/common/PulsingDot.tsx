import React from 'react';
import { Badge } from '@mui/material';

// Punto rojo pulsante sobre un ícono o texto: "acá hay algo para mirar" (préstamo activo en la
// liquidación, liquidaciones finales por revisar). Con `show` en false devuelve los hijos tal cual.
export default function PulsingDot({ show = true, children }: { show?: boolean; children: React.ReactNode }) {
  if (!show) return <>{children}</>;
  return (
    <Badge
      variant="dot"
      sx={{
        '& .MuiBadge-dot': {
          bgcolor: '#ef4444',
          width: 10,
          height: 10,
          borderRadius: '50%',
          animation: 'pulse-dot 2s ease-in-out infinite',
          '@keyframes pulse-dot': {
            '0%, 100%': { transform: 'scale(1)', opacity: 1 },
            '50%': { transform: 'scale(1.4)', opacity: 0.7 },
          },
        },
      }}
    >
      {children}
    </Badge>
  );
}
