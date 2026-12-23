import { listen, once, type Cleanup } from "./lifecycle.js";

declare global {
  interface GlobalEventHandlersEventMap {
    "hv-tab-change": CustomEvent<{ tab: HTMLElement }>;
  }
}

const TAB = '[data-hv-tabs] [role="tab"]';

function tabsOf(tab: HTMLElement): HTMLElement[] {
  const list = tab.closest('[role="tablist"]');
  return list ? [...list.querySelectorAll<HTMLElement>('[role="tab"]')] : [];
}

/** Selects `tab`, shows its panel, and hides the others in the same tablist. */
export function selectTab(tab: HTMLElement): void {
  for (const other of tabsOf(tab)) {
    const selected = other === tab;
    other.setAttribute("aria-selected", String(selected));
    other.tabIndex = selected ? 0 : -1;
    const panel = document.getElementById(other.getAttribute("aria-controls") ?? "");
    if (panel) panel.hidden = !selected;
  }
  tab.dispatchEvent(new CustomEvent("hv-tab-change", { bubbles: true, detail: { tab } }));
}

const KEYS = { ArrowRight: 1, ArrowLeft: -1, Home: "first", End: "last" } as const;

/**
 * ARIA tabs that switch a panel in place, for every `[data-hv-tabs]` under
 * `root`, including ones rendered later. Arrow keys, Home and End move
 * between tabs and select them.
 */
export function tabs(root: Document | HTMLElement = document): Cleanup {
  return once(root, "tabs", () =>
    listen(root, {
      click(event) {
        const tab = (event.target as Element).closest<HTMLElement>(TAB);
        if (tab && tab.getAttribute("aria-disabled") !== "true") selectTab(tab);
      },
      keydown(event) {
        const move = KEYS[event.key as keyof typeof KEYS];
        const tab = (event.target as Element).closest<HTMLElement>(TAB);
        if (move === undefined || !tab) return;
        const all = tabsOf(tab).filter((t) => t.getAttribute("aria-disabled") !== "true");
        const at = all.indexOf(tab);
        const next =
          move === "first" ? all[0] : move === "last" ? all.at(-1) : all[(at + move + all.length) % all.length];
        if (!next) return;
        event.preventDefault();
        selectTab(next);
        next.focus();
      },
    }),
  );
}
