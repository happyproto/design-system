import { once, type Cleanup } from "./lifecycle.js";

const FADE = "[data-hv-scroll-fade]";
const SLACK = 8;

/**
 * Marks each `[data-hv-scroll-fade]` under `root` with `data-start` and
 * `data-end` while there's more than a few pixels to scroll that way, so CSS
 * can fade the edge. It scrolls sideways, or down when the attribute is `block`.
 */
export function scrollFade(root: Document | HTMLElement = document): Cleanup {
  return once(root, "scroll-fade", () => {
    const update = (el: HTMLElement) => {
      const down = el.dataset["hvScrollFade"] === "block";
      const at = down ? el.scrollTop : el.scrollLeft;
      const max = down ? el.scrollHeight - el.clientHeight : el.scrollWidth - el.clientWidth;
      el.toggleAttribute("data-start", at > SLACK);
      el.toggleAttribute("data-end", at < max - SLACK);
    };
    const onScroll = (event: Event) => {
      const el = event.target;
      if (el instanceof HTMLElement && el.matches(FADE)) update(el);
    };
    const resize = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const el = entry.target.closest<HTMLElement>(FADE);
        if (el) update(el);
      }
    });
    const found = [...root.querySelectorAll<HTMLElement>(FADE)];
    if (root instanceof HTMLElement && root.matches(FADE)) found.push(root);
    for (const el of found) {
      resize.observe(el);
      for (const child of el.children) resize.observe(child);
    }
    root.addEventListener("scroll", onScroll, { capture: true, passive: true });
    return () => {
      resize.disconnect();
      root.removeEventListener("scroll", onScroll, { capture: true });
    };
  });
}
