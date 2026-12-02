"use client";

import { costState, recipeCostGaps } from "@/lib/recipes/math";
import type { Recipe } from "@/lib/types";
import { useApp } from "@/state/AppProvider";

/**
 * A recipe cost as it can be trusted: a dash when no ingredient has a cost (zero would look like a
 * free dish), the figure with a warning mark when some ingredients have none (it reads too low).
 */
export function CostValue({ recipe, value }: { recipe: Pick<Recipe, "ingredients" | "portions">; value: number }) {
  const { f, t, fmt } = useApp();
  const state = costState(recipe);
  if (state === "missing") return <span className="cost-missing" title={t("Gli ingredienti non hanno ancora un costo.")}>—</span>;
  if (state === "complete") return <>{f.money(value)}</>;
  const gaps = recipeCostGaps(recipe).length;
  const note = fmt(t(gaps === 1 ? "Costo incompleto: {0} ingrediente senza costo" : "Costo incompleto: {0} ingredienti senza costo"), gaps);
  return <>{f.money(value)}<span className="cost-partial" title={note} aria-label={note} role="img">⚠</span></>;
}
