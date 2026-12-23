import { listen, once, type Cleanup } from "./lifecycle.js";

/** Cards, or a table. */
export type ViewMode = "list" | "table";

export interface ViewChange {
  list: string;
  view: ViewMode;
}

declare global {
  interface GlobalEventHandlersEventMap {
    "hv-view-change": CustomEvent<ViewChange>;
  }
}

const TOGGLE = "[data-hv-view-toggle]";
const isView = (value: unknown): value is ViewMode => value === "list" || value === "table";

/** Where a list's view is kept: `hv.view.<list>`, as the dashboard keeps it. */
export const viewKey = (list: string): string => `hv.view.${list}`;

function stored(list: string): ViewMode | undefined {
  try {
    const value = localStorage.getItem(viewKey(list));
    return isView(value) ? value : undefined;
  } catch {
    return undefined;
  }
}

function show(toggle: HTMLElement, view: ViewMode): void {
  toggle.dataset["view"] = view;
  const name = toggle.getAttribute(view === "table" ? "data-label-table" : "data-label-list");
  if (name) {
    toggle.setAttribute("aria-label", name);
    toggle.dataset["tooltip"] = name;
  }
  const target = toggle.ownerDocument.getElementById(toggle.getAttribute("aria-controls") ?? "");
  if (target) target.dataset["view"] = view;
}

/**
 * View toggles under `root`: each `[data-hv-view-toggle]` names its list and
 * shows the view kept for it, as `data-view` on itself and on the element it
 * controls. A press switches between cards and a table, keeps the choice,
 * and fires `hv-view-change` with `{ list, view }`.
 */
export function viewToggles(root: Document | HTMLElement = document): Cleanup {
  return once(root, "view-toggle", () => {
    for (const toggle of root.querySelectorAll<HTMLElement>(TOGGLE)) {
      const view = stored(toggle.dataset["hvViewToggle"] ?? "");
      if (view) show(toggle, view);
    }
    return listen(root, {
      click(event) {
        if (!(event.target instanceof Element)) return;
        const toggle = event.target.closest<HTMLElement>(TOGGLE);
        if (!toggle) return;
        const list = toggle.dataset["hvViewToggle"] ?? "";
        const view: ViewMode = toggle.dataset["view"] === "table" ? "list" : "table";
        show(toggle, view);
        try {
          localStorage.setItem(viewKey(list), view);
        } catch {}
        toggle.dispatchEvent(new CustomEvent<ViewChange>("hv-view-change", { bubbles: true, detail: { list, view } }));
      },
    });
  });
}
