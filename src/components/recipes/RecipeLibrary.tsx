"use client";

import { useRecipeRights } from "@/state/useRights";
import { useRef } from "react";
import { RecipeCard } from "@/components/recipes/RecipeCard";
import { GridIcon, ListIcon, PrintIcon, UploadIcon } from "@/components/ui/icons";
import { categoryChips, emptyReason, scopedRecipes, visibleRecipes, type EmptyReason } from "@/lib/recipes/filter";
import { useApp } from "@/state/AppProvider";
import { useArchiveActions } from "@/state/actions/useArchiveActions";
import { pageWindow } from "@/lib/pages";
import { ALL_CATEGORIES, type RecipeSort, type ViewFilter } from "@/state/view";

/** What an empty list says, by why it is empty: the title and the line under it (Italian keys). */
const EMPTY_TEXTS: Record<EmptyReason, [string, string]> = {
  none: ["Ancora nessuna ricetta", "Crea la prima ricetta, oppure importa un archivio di ricette."],
  menus: ["Nessun piatto nei menu attivi", "Aggiungi i piatti a un menu dalla pagina Menu, oppure riattiva un menu sospeso."],
  menu: ["Questo menu non ha ancora piatti", "Aggiungi i piatti dalla pagina Menu."],
  bases: ["Ancora nessuna base o preparazione", "Le basi sono le ricette usate dentro altre ricette: salse, impasti, fondi. Crea una ricetta e salvala come base."],
  search: ["Nessuna ricetta per «{0}»", "Controlla come è scritto, oppure cerca un ingrediente, un fornitore o un allergene."],
  category: ["Nessuna ricetta in «{0}»", "In questa vista non ci sono ricette di questa categoria."]
};

const SECTION_TITLES: Record<ViewFilter, string> = { all: "Esplora le ricette", menu: "Piatti nel menu", archive: "Basi e preparazioni", stock: "", menus: "", prep: "", rota: "", safety: "", performance: "", kitchen: "" };

export function RecipeLibrary() {
  const { data, view, setView, openDialog, onMenu, t, fmt } = useApp();
  const rights = useRecipeRights();
  const { importJson } = useArchiveActions();
  const fileInput = useRef<HTMLInputElement>(null);
  const recipes = data.recipes;

  const rows = visibleRecipes(recipes, view, data.menus);
  // Chips count what the view shows: one menu's dishes inside a menu, every recipe under "All recipes".
  const chips = categoryChips(data.settings.categories, scopedRecipes(recipes, view, data.menus), view.filter === "all", view.category);
  const pickedMenu = view.filter === "menu" && view.menuId ? data.menus.find((menu) => menu.id === view.menuId) : undefined;
  const size = view.pageSize === "all" ? Math.max(1, rows.length) : view.pageSize;
  const pages = Math.max(1, Math.ceil(rows.length / size));
  const page = Math.min(view.page, pages);
  const from = (page - 1) * size;
  const items = rows.slice(from, from + size);
  const count = (filter: ViewFilter) => recipes.filter((item) => filter === "all" || (filter === "menu" ? onMenu.has(item.id) : item.archivedBatch)).length;

  return (
    <section className="library-section" id="library">
      <div className="section-heading">
        <div>
          <h2>{pickedMenu ? pickedMenu.name : t(SECTION_TITLES[view.filter])}</h2>
          <p>{fmt(rows.length === 1 ? t("{0} ricetta") : t("{0} ricette"), rows.length)}{view.query ? " " + t("per") + " “" + view.query + "”" : ""}</p>
        </div>
        <div className="section-tools">
          {rights.canCreate ? <button className="button button-quiet" type="button" onClick={() => fileInput.current?.click()}><UploadIcon />{t("Importa")}</button> : null}
          <button className="button button-quiet" type="button" onClick={() => openDialog({ kind: "print", menuId: pickedMenu?.id })}><PrintIcon />{t("Stampe")}</button>
          <input
            ref={fileInput} className="visually-hidden" type="file" accept="application/json,.json" tabIndex={-1} aria-hidden="true"
            onChange={async (event) => { const file = event.target.files?.[0]; if (file) await importJson(file); event.target.value = ""; }}
          />
        </div>
      </div>

      <div className="category-strip-wrap">
        <div className="category-strip" role="tablist" aria-label={t("Filtra per categoria")}>
          {chips.map(({ category, count: total }) => {
            const active = view.category === category;
            return (
              <button key={category} type="button" role="tab" aria-selected={active} className={"category-chip" + (active ? " active" : "")} onClick={() => setView({ category, page: 1 })}>
                {t(category)}<span className="chip-count">{total}</span>
              </button>
            );
          })}
        </div>
        <button type="button" className="category-manage" onClick={() => openDialog({ kind: "settings" })} title={t("Gestisci categorie")} aria-label={t("Gestisci categorie")}>+</button>
      </div>

      <div className="list-controls">
        <div className="filter-tabs" role="group" aria-label={t("Filtra ricette")}>
          {([["all", "Tutte"], ["menu", "In menu"], ["archive", "Basi"]] as [ViewFilter, string][]).map(([filter, label]) => (
            <button key={filter} type="button" className={"filter-tab" + (view.filter === filter && !(filter === "menu" && view.menuId) ? " active" : "")} aria-pressed={view.filter === filter && !(filter === "menu" && view.menuId)} onClick={() => setView({ filter, menuId: null, category: ALL_CATEGORIES, page: 1 })}>
              {t(label)} <span>{count(filter)}</span>
            </button>
          ))}
        </div>
        <div className="sort-tools">
          <label className="sort-label" htmlFor="sortSelect">{t("Ordina")}</label>
          <select id="sortSelect" aria-label={t("Ordina le ricette")} value={view.sort} onChange={(event) => setView({ sort: event.target.value as RecipeSort, page: 1 })}>
            <option value="updated">{t("Ultima modifica")}</option><option value="name">{t("Nome A–Z")}</option><option value="cost-high">{t("Costo più alto")}</option>
            <option value="cost-low">{t("Costo più basso")}</option><option value="category">{t("Categoria")}</option>
          </select>
          <span className="control-divider" />
          <button type="button" className={"view-toggle" + (view.layout === "grid" ? " active" : "")} aria-pressed={view.layout === "grid"} onClick={() => setView({ layout: "grid" })} aria-label={t("Vista a schede")} title={t("Vista a schede")}><GridIcon /></button>
          <button type="button" className={"view-toggle" + (view.layout === "list" ? " active" : "")} aria-pressed={view.layout === "list"} onClick={() => setView({ layout: "list" })} aria-label={t("Vista elenco")} title={t("Vista elenco")}><ListIcon /></button>
        </div>
      </div>

      <div className={"recipe-grid" + (view.layout === "list" ? " list-layout" : "")} aria-live="polite">
        {items.map((recipe) => <RecipeCard key={recipe.id} recipe={recipe} />)}
      </div>

      {rows.length === 0 ? (() => {
        // Each empty list says why it is empty and offers the way out: clear the search or the
        // category, go to the menus, or create the first recipe.
        const reason = emptyReason(recipes, view, data.menus);
        const [title, line] = EMPTY_TEXTS[reason];
        const filtered = view.category !== ALL_CATEGORIES;
        const create = rights.canCreate ? <button className={"button " + (reason === "none" || reason === "bases" ? "button-primary" : "button-secondary")} type="button" onClick={() => openDialog({ kind: "recipeEditor" })}>{t("Crea una ricetta")}</button> : null;
        return (
          <div className="empty-state" role="status">
            <div className="empty-art" aria-hidden="true"><span>✳</span><span>⌕</span></div>
            <h3>{fmt(t(title), reason === "search" ? view.query.trim() : t(view.category))}</h3>
            <p>{t(line)}{reason === "search" && filtered ? " " + fmt(t("La ricerca è limitata alla categoria «{0}»."), t(view.category)) : ""}</p>
            <div className="empty-actions">
              {reason === "search" ? <button className="button button-primary" type="button" onClick={() => setView({ query: "", page: 1 })}>{t("Cancella la ricerca")}</button> : null}
              {(reason === "search" && filtered) || reason === "category" ? (
                <button className={"button " + (reason === "category" ? "button-primary" : "button-secondary")} type="button" onClick={() => setView({ category: ALL_CATEGORIES, query: "", page: 1 })}>{t("Azzera i filtri")}</button>
              ) : null}
              {reason === "menus" || reason === "menu" ? <button className="button button-primary" type="button" onClick={() => setView({ filter: "menus", menuId: null, page: 1 })}>{t("Vai ai menu")}</button> : null}
              {create}
              {reason === "none" && rights.canCreate ? <button className="button button-secondary" type="button" onClick={() => fileInput.current?.click()}><UploadIcon />{t("Importa")}</button> : null}
            </div>
          </div>
        );
      })() : (
        <div className="pagination">
          <span>{fmt(t("Mostrate {0}–{1} di {2} ricette"), from + 1, Math.min(from + size, rows.length), rows.length)}</span>
          <div className="pagination-controls">
            <button className="page-button" type="button" disabled={page === 1} onClick={() => setView({ page: page - 1 })}>‹</button>
            {pageWindow(page, pages).map((number, index) => number === null
              ? <span key={"gap" + index} className="page-gap" aria-hidden="true">…</span>
              : <button key={number} type="button" className={"page-button" + (number === page ? " active" : "")} aria-current={number === page ? "page" : undefined} onClick={() => setView({ page: number })}>{number}</button>)}
            <button className="page-button" type="button" disabled={page === pages} onClick={() => setView({ page: page + 1 })}>›</button>
            <select aria-label={t("Ricette per pagina")} value={String(view.pageSize)} onChange={(event) => setView({ pageSize: event.target.value === "all" ? "all" : Number(event.target.value), page: 1 })}>
              <option value="9">{t("9 per pagina")}</option><option value="18">{t("18 per pagina")}</option><option value="36">{t("36 per pagina")}</option><option value="all">{t("Tutte")}</option>
            </select>
          </div>
        </div>
      )}
    </section>
  );
}
