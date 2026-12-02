import { describe, expect, it } from "vitest";
import { emptyData, toAppData } from "@/lib/appData";
import { weekSummary } from "@/lib/performance/summary";
import { emptyReason, visibleRecipes } from "@/lib/recipes/filter";
import { summarizeReport } from "@/lib/stock/report";
import { ALL_CATEGORIES } from "@/state/view";

const COLLECTIONS = ["recipes", "stockItems", "stockReports", "stockDeliveries", "menus", "prepLists", "rotaWeeks", "safetyLogs", "wasteLogs", "salesWeeks"] as const;

describe("data from the server", () => {
  it("turns missing, null or wrong collections into empty lists", () => {
    for (const state of [{}, { recipes: null }, { recipes: "x", menus: 3, wasteLogs: { a: 1 } }, null, undefined]) {
      const data = toAppData(state as never);
      for (const key of COLLECTIONS) expect(data[key]).toEqual([]);
      expect(Array.isArray(data.settings.categories)).toBe(true);
    }
  });

  it("keeps the lists it is given", () => {
    const recipe = { id: "r", name: "Soup", category: "Starters", portions: 1, archivedBatch: false, sellingPrice: 0, ingredients: [] };
    expect(toAppData({ recipes: [recipe] } as never).recipes).toEqual([recipe]);
  });
});

describe("an empty kitchen", () => {
  const data = emptyData();
  const finite = (value: unknown) => typeof value !== "number" || Number.isFinite(value);

  it("works out a week with no sales, shifts or waste without NaN, and leaves the percentages empty", () => {
    const week = weekSummary(data, "2026-11-30");
    for (const value of [week.sales.netSales, week.sales.theoreticalCost, week.waste.total, week.labour.cost, week.primeCost]) expect(finite(value)).toBe(true);
    expect([week.sales.theoreticalGp, week.wastePercent, week.labourPercent, week.primePercent, week.reportSummary]).toEqual([null, null, null, null, null]);
    expect(week.labourByDay.every((cost) => cost === 0)).toBe(true);
  });

  it("summarises a report with no lines without NaN and without a GP", () => {
    const summary = summarizeReport({ id: "r", number: 1, status: "draft", dateFrom: "2026-11-30", dateTo: "2026-12-06", createdAt: "", lines: [], transfer: 0, netSales: 0, invoicesTotal: null, openingTotal: null });
    expect(Object.values(summary).every(finite)).toBe(true);
    expect(summary.gp).toBeNull();
    expect(summary.nonFood).toBeNull();
  });

  it("shows no recipes, and says the archive is empty rather than that the search found nothing", () => {
    const view = { filter: "all" as const, menuId: null, category: ALL_CATEGORIES, query: "zzzz", sort: "name" as const };
    expect(visibleRecipes(data.recipes, view, data.menus)).toEqual([]);
    expect(emptyReason(data.recipes, view, data.menus)).toBe("none");
  });
});
