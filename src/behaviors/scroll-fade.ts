import { once, type Cleanup } from "./lifecycle.js";

/**
 * Marks each `[data-hv-scroll-fade]` under `root` with `data-start` and
 * `data-end` while there's more to scroll that way, so CSS can fade the edge.
 */
export function scrollFade(root: Document | HTMLElement = document): Cleanup {
  return once(root, "scroll-fade", () => {
    const update = (el: HTMLElement) => {
      const max = el.scrollWidth - el.clientWidth;
      el.toggleAttribute("data-start", el.scrollLeft > 1);
      el.toggleAttribute("data-end", el.scrollLeft < max - 1);
    };
    const onScroll = (event: Event) => {
      const el = event.target;
      if (el instanceof HTMLElement && el.matches("[data-hv-scroll-fade]")) update(el);
    };
    const resize = new ResizeObserver((entries) => {
      for (const entry of entries) update(entry.target as HTMLElement);
    });
    const found = [...root.querySelectorAll<HTMLElement>("[data-hv-scroll-fade]")];
    if (root instanceof HTMLElement && root.matches("[data-hv-scroll-fade]")) found.push(root);
    for (const el of found) resize.observe(el);
    root.addEventListener("scroll", onScroll, { capture: true, passive: true });
    return () => {
      resize.disconnect();
      root.removeEventListener("scroll", onScroll, { capture: true });
    };
  });
}
