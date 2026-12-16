// Parciales de una falta (llegada tarde): en fracciones de 15 minutos, igual que valida la API.
export const MINUTE_STEP = 15;
export const MINUTE_OPTIONS = [0, 15, 30, 45];
export const HOUR_OPTIONS = [0, 1, 2, 3, 4, 5, 6, 7, 8];

export interface PartialTime {
  hours: string;
  minutes: string;
}

export const EMPTY_PARTIAL_TIME: PartialTime = { hours: '0', minutes: '0' };

export const splitHours = (hours: number) => {
  const totalMinutes = Math.round(hours * 60);
  return { h: Math.floor(totalMinutes / 60), m: totalMinutes % 60 };
};

// Horas decimales, o null si no es un parcial válido (más de 0 y hasta 8 horas).
export const partialTimeToHours = ({ hours, minutes }: PartialTime): number | null => {
  const total = Number(hours) + Number(minutes) / 60;
  return total > 0 && total <= 8 ? total : null;
};
