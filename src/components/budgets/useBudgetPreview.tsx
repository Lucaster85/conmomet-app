'use client';
import React, { useCallback, useState } from 'react';
import { useRouter } from 'next/navigation';
import BudgetPreviewDialog from './BudgetPreviewDialog';
import { Budget, BudgetService } from '../../utils/api';

interface UseBudgetPreviewOptions {
  onError: (message: string) => void;
  // Cómo navegar a «Abrir en Presupuestos». Por defecto `router.push`; los listados que recuerdan su estado (FLOWS.md §103) pasan su `leaveTo`.
  navigate?: (path: string) => void;
}

/**
 * Ver un presupuesto desde otra pantalla (Proyectos, Adicionales, Pedidos de Cotización…) sin salir de ella (FLOWS.md §104): mismo diálogo de solo lectura que usa Facturación
 * (`BudgetPreviewDialog`). `openBudgetPreview(id)` pide el presupuesto completo y abre la vista; `budgetPreviewDialog` se renderiza una vez en la pantalla. La vista trae un botón
 * «Abrir en Presupuestos» para quien además quiere editarlo, enviarlo o seguir su ciclo. Pide `budgets_read`, el mismo permiso con el que ya se mostraban esos enlaces.
 */
export function useBudgetPreview({ onError, navigate }: UseBudgetPreviewOptions) {
  const router = useRouter();
  const [budget, setBudget] = useState<Budget | null>(null);
  const [opening, setOpening] = useState(false);

  const openBudgetPreview = useCallback(async (id: number) => {
    if (opening) return;
    setOpening(true);
    try {
      setBudget(await BudgetService.getById(id));
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Error al abrir el presupuesto');
    } finally {
      setOpening(false);
    }
  }, [opening, onError]);

  const budgetPreviewDialog = (
    <BudgetPreviewDialog
      budget={budget}
      onClose={() => setBudget(null)}
      onError={onError}
      readOnly
      onOpenInBudgets={(current) => {
        setBudget(null);
        (navigate || router.push)(`/dashboard/budgets?view=${current.id}`);
      }}
    />
  );

  return { openBudgetPreview, openingBudgetPreview: opening, budgetPreviewDialog };
}
