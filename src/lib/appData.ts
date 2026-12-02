import { normalizeSettings } from "@/lib/settings";
import type { AppData, AppState } from "@/lib/types";

/** An app with nothing in it: what the screens show before the archive loads, or when it is empty. */
export function emptyData(): AppData {
  return { recipes: [], settings: normalizeSettings(null), stockItems: [], stockReports: [], stockDeliveries: [], menus: [], prepLists: [], rotaWeeks: [], safetyLogs: [], wasteLogs: [], salesWeeks: [] };
}

const list = <T,>(value: unknown): T[] => (Array.isArray(value) ? (value as T[]) : []);

/**
 * The data as the screens use it. Any collection the server leaves out, or sends as null or as
 * something else, becomes an empty list, so no screen breaks on map, filter or a total.
 */
export function toAppData(state: Partial<AppState> | null | undefined): AppData {
  const value = (state && typeof state === "object" ? state : {}) as Partial<Record<keyof AppData, unknown>>;
  return {
    recipes: list(value.recipes),
    settings: normalizeSettings(value.settings as never),
    stockItems: list(value.stockItems),
    stockReports: list(value.stockReports),
    stockDeliveries: list(value.stockDeliveries),
    menus: list(value.menus),
    prepLists: list(value.prepLists),
    rotaWeeks: list(value.rotaWeeks),
    safetyLogs: list(value.safetyLogs),
    wasteLogs: list(value.wasteLogs),
    salesWeeks: list(value.salesWeeks)
  };
}
