import { all, listen, once, type Cleanup } from "./lifecycle.js";

const GAP = 6;
const MARGIN = 8;

/**
 * One `.hv-tooltip` for every `[data-tooltip]` under `root`, on hover and on
 * keyboard focus. It's placed with fixed positioning above the control, or
 * below when there's no room, and kept inside the viewport. Inside an open
 * dialog it goes in that dialog, so nothing the dialog clips can hide it.
 * Escape, a scroll or a resize hides it.
 */
export function tooltips(root: Document | HTMLElement = document): Cleanup {
  return once(root, "tooltip", () => {
    const doc = root.ownerDocument ?? (root as Document);
    const tip = doc.createElement("div");
    tip.className = "hv-tooltip";
    tip.setAttribute("aria-hidden", "true");
    tip.hidden = true;
    let current: HTMLElement | null = null;

    const show = (target: HTMLElement) => {
      const text = target.getAttribute("data-tooltip");
      if (!text) return;
      current = target;
      tip.textContent = text;
      const host = target.closest("dialog[open]") ?? target.closest(".hv-root") ?? doc.body;
      if (tip.parentElement !== host) host.append(tip);
      tip.hidden = false;
      tip.style.left = "0px";
      tip.style.top = "0px";
      const box = target.getBoundingClientRect();
      const own = tip.getBoundingClientRect();
      const above = box.top - GAP - own.height;
      const top = above >= MARGIN ? above : box.bottom + GAP;
      const width = doc.documentElement.clientWidth;
      const left = Math.min(Math.max(MARGIN, box.left + box.width / 2 - own.width / 2), width - own.width - MARGIN);
      tip.style.top = `${Math.round(top)}px`;
      tip.style.left = `${Math.round(left)}px`;
    };
    const hide = (target?: EventTarget | null) => {
      if (target && target !== current) return;
      current = null;
      tip.hidden = true;
    };
    const tooltipped = (event: Event) =>
      event.target instanceof Element ? event.target.closest<HTMLElement>("[data-tooltip]") : null;
    const away = () => hide();

    const view = doc.defaultView;
    view?.addEventListener("resize", away);
    return all(
      listen(root, {
        pointerover(event) {
          const target = tooltipped(event);
          if (target) show(target);
          else if (current && (event.target !== current || !current.isConnected)) hide();
        },
        pointerout(event) {
          const target = tooltipped(event);
          if (target) hide(target);
        },
        focusin(event) {
          const target = tooltipped(event);
          if (target?.matches(":focus-visible") && !target.closest("dialog[data-opening]")) show(target);
        },
        focusout(event) {
          const target = tooltipped(event);
          if (target) hide(target);
        },
      }),
      listen(
        root,
        {
          scroll: away,
          pointerdown() {
            if (current && (!current.isConnected || current.matches(":disabled"))) hide();
          },
          keydown(event) {
            if (event.key !== "Escape" || tip.hidden) return;
            event.preventDefault();
            event.stopPropagation();
            hide();
          },
        },
        { capture: true },
      ),
      () => {
        view?.removeEventListener("resize", away);
        tip.remove();
      },
    );
  });
}
