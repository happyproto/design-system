import { listen, once, type Cleanup } from "./lifecycle.js";
import { activeFilters, type FilterValue, type ListState, type RangeEnd } from "./list-state.js";
import { menuItemLabel, pickMenuItem } from "./menu.js";

export interface ListChange {
  list: string;
  state: ListState;
}

declare global {
  interface GlobalEventHandlersEventMap {
    "hv-list-change": CustomEvent<ListChange>;
  }
}

const CONTROLS = "[data-hv-list-controls]";
const PANEL = "[data-hv-list-filters]";
const CHECKED = '[role="menuitemradio"][aria-checked="true"]';
const isEnd = (value: string | undefined): value is RangeEnd => value === "from" || value === "to" || value === "min" || value === "max";

interface Parts {
  controls: HTMLElement;
  sort: HTMLElement | null;
  direction: HTMLElement | null;
  toggle: HTMLElement | null;
  panel: HTMLElement | null;
}

function parts(doc: Document, list: string): Parts | null {
  const controls = doc.getElementById(list);
  if (!controls?.matches(CONTROLS)) return null;
  return {
    controls,
    sort: controls.querySelector<HTMLElement>("[data-hv-list-sort]"),
    direction: controls.querySelector<HTMLElement>("[data-hv-list-direction]"),
    toggle: controls.querySelector<HTMLElement>("[data-hv-list-toggle]"),
    panel: doc.getElementById(`${list}-filters`),
  };
}

const choiceMenus = (panel: HTMLElement) => panel.querySelectorAll<HTMLElement>("[data-hv-menu][data-filter]");
const rangeInputs = (panel: HTMLElement) => panel.querySelectorAll<HTMLInputElement>("input[data-filter]");

/** The state the controls for `list` show, or null without them. */
export function readList(list: string, doc: Document = document): ListState | null {
  const found = parts(doc, list);
  if (!found) return null;
  const filters: Record<string, FilterValue> = {};
  const set = (id: string, patch: FilterValue) => {
    filters[id] = { ...filters[id], ...patch };
  };
  if (found.panel) {
    for (const menu of choiceMenus(found.panel)) {
      const choice = menu.querySelector(CHECKED)?.getAttribute("value");
      if (choice) set(menu.dataset["filter"] ?? "", { choice });
    }
    for (const input of rangeInputs(found.panel)) {
      const end = input.dataset["end"];
      if (input.value && isEnd(end)) set(input.dataset["filter"] ?? "", { [end]: input.value });
    }
  }
  return {
    sort: found.sort?.querySelector(CHECKED)?.getAttribute("value") ?? "",
    descending: found.direction?.dataset["direction"] === "descending",
    filters,
  };
}

function show(found: Parts, state: ListState): void {
  const { controls, sort, direction, toggle, panel } = found;
  const label = (key: string, fallback: string) => controls.getAttribute(`data-label-${key}`) ?? fallback;
  const field = sort?.querySelector<HTMLElement>(CHECKED);
  const shown = sort?.querySelector(":scope > button .hv-button-body > span:last-child");
  if (field && shown) shown.textContent = `${label("sort", "Sort")}: ${menuItemLabel(field)}`;
  if (direction) {
    const way = state.descending ? "descending" : "ascending";
    const name = label(way, way);
    direction.dataset["direction"] = way;
    direction.setAttribute("aria-label", name);
    direction.dataset["tooltip"] = name;
  }
  const count = activeFilters(state);
  const words = toggle?.querySelector(".hv-button-body > span:last-child");
  if (words) words.textContent = count > 0 ? `${label("filters", "Filters")} (${count})` : label("filters", "Filters");
  toggle?.toggleAttribute("data-active", count > 0);
  const clear = panel?.querySelector<HTMLElement>("[data-hv-list-clear]");
  if (clear) clear.hidden = count === 0;
}

/** Puts `state` into the controls for `list`, as a Clear filters elsewhere on the page would. Fires nothing. */
export function setListState(list: string, state: ListState, doc: Document = document): void {
  const found = parts(doc, list);
  if (!found) return;
  if (found.sort) pickMenuItem(found.sort, state.sort);
  if (found.panel) {
    for (const menu of choiceMenus(found.panel)) pickMenuItem(menu, state.filters[menu.dataset["filter"] ?? ""]?.choice ?? "");
    for (const input of rangeInputs(found.panel)) {
      const end = input.dataset["end"];
      input.value = (isEnd(end) && state.filters[input.dataset["filter"] ?? ""]?.[end]) || "";
    }
  }
  show(found, state);
}

function changed(doc: Document, list: string): void {
  const found = parts(doc, list);
  const state = readList(list, doc);
  if (!found || !state) return;
  show(found, state);
  found.controls.dispatchEvent(new CustomEvent<ListChange>("hv-list-change", { bubbles: true, detail: { list, state } }));
}

/**
 * List controls under `root`: a `ListControls` (sort field, direction, and
 * Filters) and its `ListFilters` panel. Each change updates their labels and
 * fires `hv-list-change` on the controls with `{ list, state }`.
 */
export function listControls(root: Document | HTMLElement = document): Cleanup {
  return once(root, "list-controls", () => {
    const doc = root instanceof HTMLElement ? root.ownerDocument : root;
    const listOf = (target: Element) => {
      const panel = target.closest<HTMLElement>(PANEL);
      return panel ? panel.dataset["hvListFilters"] : target.closest(CONTROLS)?.id;
    };
    return listen(root, {
      "hv-menu-select"(event) {
        if (!(event.target instanceof Element) || !event.target.closest("[data-hv-list-sort], [data-filter]")) return;
        const list = listOf(event.target);
        if (list) changed(doc, list);
      },
      click(event) {
        if (!(event.target instanceof Element)) return;
        const list = listOf(event.target);
        if (!list) return;
        const direction = event.target.closest<HTMLElement>("[data-hv-list-direction]");
        if (direction) {
          direction.dataset["direction"] = direction.dataset["direction"] === "descending" ? "ascending" : "descending";
          changed(doc, list);
          return;
        }
        const toggle = event.target.closest<HTMLElement>("[data-hv-list-toggle]");
        const found = parts(doc, list);
        if (toggle && found?.panel) {
          const open = toggle.getAttribute("aria-expanded") !== "true";
          toggle.setAttribute("aria-expanded", String(open));
          found.panel.hidden = !open;
          return;
        }
        if (event.target.closest("[data-hv-list-clear] button") && found?.panel) {
          const state = readList(list, doc);
          if (!state) return;
          setListState(list, { ...state, filters: {} }, doc);
          changed(doc, list);
          found.panel.querySelector<HTMLElement>("input, button")?.focus();
        }
      },
      input(event) {
        if (event.target instanceof HTMLInputElement && event.target.matches(`${PANEL} input[data-filter]`)) {
          const list = listOf(event.target);
          if (list) changed(doc, list);
        }
      },
    });
  });
}
