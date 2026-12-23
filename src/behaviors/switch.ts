import { listen, once, type Cleanup } from "./lifecycle.js";

export interface SwitchChange {
  checked: boolean;
}

declare global {
  interface GlobalEventHandlersEventMap {
    "hv-switch-change": CustomEvent<SwitchChange>;
  }
}

/**
 * Flips each `[data-hv-switch]` under `root` on a click, unless it's
 * disabled or `aria-busy`, and fires a bubbling `hv-switch-change` with
 * `{ checked }`.
 */
export function switches(root: Document | HTMLElement = document): Cleanup {
  return once(root, "switch", () =>
    listen(root, {
      click(event) {
        const control = (event.target as Element).closest<HTMLButtonElement>("[data-hv-switch]");
        if (!control || control.disabled) return;
        if (control.getAttribute("aria-busy") === "true" || control.getAttribute("aria-disabled") === "true") return;
        const checked = control.getAttribute("aria-checked") !== "true";
        control.setAttribute("aria-checked", String(checked));
        control.dispatchEvent(new CustomEvent<SwitchChange>("hv-switch-change", { bubbles: true, detail: { checked } }));
      },
    }),
  );
}
