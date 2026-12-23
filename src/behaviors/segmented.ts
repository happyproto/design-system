import { listen, once, type Cleanup } from "./lifecycle.js";

export interface SegmentChange {
  value: string;
}

declare global {
  interface GlobalEventHandlersEventMap {
    "hv-segment-change": CustomEvent<SegmentChange>;
  }
}

const SEGMENT = "[data-hv-segmented] button";

/**
 * Presses the clicked button in each `[data-hv-segmented]` group under
 * `root`, releases the others, and fires a bubbling `hv-segment-change`
 * with the button's `{ value }`.
 */
export function segmented(root: Document | HTMLElement = document): Cleanup {
  return once(root, "segmented", () =>
    listen(root, {
      click(event) {
        const segment = (event.target as Element).closest<HTMLButtonElement>(SEGMENT);
        const group = segment?.closest("[data-hv-segmented]");
        if (!segment || !group || segment.disabled || segment.getAttribute("aria-pressed") === "true") return;
        for (const other of group.querySelectorAll("button")) other.setAttribute("aria-pressed", String(other === segment));
        segment.dispatchEvent(new CustomEvent<SegmentChange>("hv-segment-change", { bubbles: true, detail: { value: segment.value } }));
      },
    }),
  );
}
