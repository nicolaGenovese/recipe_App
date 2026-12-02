"use client";

import { InventoryTableRow } from "@/components/stock/inventory/InventoryTableRow";
import { Callout, MetricTile } from "@/components/ui/bits";
import { CheckPill } from "@/components/ui/Field";
import { hasPrice, inventoryRow } from "@/lib/stock/inventory";
import { isFood, KIND_LABELS, PRODUCT_KINDS, productKind, type ProductKind } from "@/lib/stock/kind";
import { INVENTORY_COLUMNS, sortInventory } from "@/lib/stock/inventory-sort";
import { MEASURE_LABELS } from "@/lib/stock/sources";
import { useApp } from "@/state/AppProvider";
import type { InventorySortKey } from "@/state/view";

export function InventoryTab() {
  const { data, stockView, setStockView, openDialog, f, t, fmt } = useApp();
  const { inventoryQuery, inventoryGroup, inventoryKind, inventoryReorderOnly, inventoryNoPrice, inventorySort } = stockView;
  const all = data.stockItems.map((item) => ({ item, data: inventoryRow(item, data.stockReports, data.stockDeliveries) }));
  const groups = Array.from(new Set(data.stockItems.map((item) => item.group).filter(Boolean))).sort((a, b) => a.localeCompare(b));
  const query = inventoryQuery.trim().toLocaleLowerCase();
  const unitLabel = (item: { measurement: string }) => t(MEASURE_LABELS[item.measurement] || item.measurement || "");

  const nonFoodValue = all.filter((row) => !isFood(row.item)).reduce((total, row) => total + row.data.value, 0);
  // Products without a price count as zero: the total value is too low until they get one.
  const unpriced = all.filter((row) => !hasPrice(row.item)).length;

  const rows = sortInventory(all.filter(({ item, data: row }) => (!inventoryGroup || item.group === inventoryGroup) &&
    (!inventoryKind || productKind(item) === inventoryKind) &&
    (!inventoryNoPrice || !hasPrice(item)) &&
    (!query || [item.code, item.name, item.supplier, item.group].join(" ").toLocaleLowerCase().includes(query)) &&
    (!inventoryReorderOnly || row.status === "reorder")), inventorySort.key, inventorySort.dir, unitLabel);

  const sortBy = (key: InventorySortKey) => setStockView((view) => ({ inventorySort: { key, dir: view.inventorySort.key === key ? (-view.inventorySort.dir as 1 | -1) : 1 } }));

  return (
    <>
      <div className="pill-metrics stock-inv-metrics">
        <MetricTile label={t("Valore totale")} foot={nonFoodValue || unpriced ? (
          <small className="field-hint">
            {[nonFoodValue ? t("di cui non alimentari") + " " + f.money(nonFoodValue) : "", unpriced ? fmt(t(unpriced === 1 ? "{0} prodotto senza prezzo non conta" : "{0} prodotti senza prezzo non contano"), unpriced) : ""].filter(Boolean).join(" · ")}
          </small>
        ) : undefined}>
          {f.money(all.reduce((total, row) => total + row.data.value, 0))}
        </MetricTile>
        <MetricTile label={t("Prodotti da riordinare")}>{all.filter((row) => row.data.status === "reorder").length}</MetricTile>
      </div>
      <div className="stock-toolbar">
        <input type="search" value={inventoryQuery} placeholder={t("Cerca prodotti, fornitori…")} aria-label={t("Cerca prodotti, fornitori…")} onChange={(event) => setStockView({ inventoryQuery: event.target.value })} />
        <select aria-label={t("Reparto")} value={inventoryGroup} onChange={(event) => setStockView({ inventoryGroup: event.target.value })}>
          <option value="">{t("Tutti i reparti")}</option>
          {groups.map((group) => <option key={group} value={group}>{t(group)}</option>)}
        </select>
        <select aria-label={t("Tipo")} value={inventoryKind} onChange={(event) => setStockView({ inventoryKind: event.target.value as "" | ProductKind })}>
          <option value="">{t("Tutti i tipi")}</option>
          {PRODUCT_KINDS.map((kind) => <option key={kind} value={kind}>{t(KIND_LABELS[kind])}</option>)}
        </select>
        <CheckPill checked={inventoryReorderOnly} onChange={(checked) => setStockView({ inventoryReorderOnly: checked })}>{t("Solo da riordinare")}</CheckPill>
        {unpriced || inventoryNoPrice ? <CheckPill checked={inventoryNoPrice} onChange={(checked) => setStockView({ inventoryNoPrice: checked })}>{fmt(t("Senza prezzo ({0})"), unpriced)}</CheckPill> : null}
        <button className="button button-primary" type="button" onClick={() => openDialog({ kind: "stockItem" })}>{t("Nuovo prodotto")}</button>
      </div>
      <Callout title={t("Conteggio")}>{t("Le celle gialle si salvano da sole. Una giacenza corretta qui vale finché non invii un nuovo report; le consegne successive si sommano. ⚠ accanto a un nome: c'è una nota da controllare (passaci sopra o apri il prodotto).")}</Callout>
      <div className="stock-table-wrap">
        <table className="stock-table stock-inventory">
          <thead>
            <tr>
              {INVENTORY_COLUMNS.map(([column, label, numeric]) => {
                if (!column) return <th key="actions">{t(label)}</th>;
                const active = column === inventorySort.key;
                return (
                  <th key={column} className={"stock-sortable" + (numeric ? " stock-num" : "")} aria-sort={active ? (inventorySort.dir > 0 ? "ascending" : "descending") : "none"}>
                    <button type="button" className="stock-sort" onClick={() => sortBy(column)}>
                      {t(label)}<span className="stock-sort-mark" aria-hidden="true">{active ? (inventorySort.dir > 0 ? "▲" : "▼") : "↕"}</span>
                    </button>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {rows.length ? rows.map(({ item, data: row }) => <InventoryTableRow key={item.id} item={item} row={row} unit={unitLabel(item)} />) : (
              // An empty stock and a filter that hides everything are different: each says what to do.
              <tr>
                <td colSpan={11} className="stock-empty">
                  {all.length ? <>
                    <span>{t("Nessun prodotto con questi filtri.")}</span>{" "}
                    <button type="button" className="link-button" onClick={() => setStockView({ inventoryQuery: "", inventoryGroup: "", inventoryKind: "", inventoryReorderOnly: false, inventoryNoPrice: false })}>{t("Azzera i filtri")}</button>
                  </> : <>
                    <span>{t("Ancora nessun prodotto in magazzino. Si creano da soli registrando una consegna (anche fotografando la fattura), oppure uno alla volta con Nuovo prodotto.")}</span>{" "}
                    <button type="button" className="link-button" onClick={() => { setStockView({ tab: "deliveries" }); openDialog({ kind: "stockDelivery" }); }}>{t("Registra una consegna")}</button>
                  </>}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}
