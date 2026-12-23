import { fill } from "./dom.js";
import { all, listen, once, type Cleanup } from "./lifecycle.js";

export type ToastTone = "done" | "error";

export interface Toast {
  readonly id: number;
  readonly text: string;
  readonly tone: ToastTone;
  readonly at: number;
}

/** How long a done-note stays. */
export const TOAST_MS = 5000;
const MAX = 3;

interface Store {
  next: number;
  said: number;
  items: readonly Toast[];
  listeners: Set<() => void>;
}

const STORE = Symbol.for("happyui:toasts");

function store(): Store {
  const host = globalThis as unknown as Record<symbol, Store | undefined>;
  return (host[STORE] ??= { next: 1, said: 0, items: [], listeners: new Set() });
}

function emit(state: Store): void {
  for (const listener of state.listeners) listener();
}

/**
 * Shows a toast and returns a function that takes it away. The same text
 * again replaces the old one, so it's shown and said afresh. Past three,
 * the oldest done-notes go; failures stay until they're dismissed.
 */
export function toast(text: string, tone: ToastTone = "done"): () => void {
  const state = store();
  const item: Toast = { id: state.next++, text, tone, at: Date.now() };
  let items = [...state.items.filter((i) => i.text !== text || i.tone !== tone), item];
  while (items.length > MAX) {
    const oldest = items.find((i) => i.tone === "done" && i !== item);
    if (!oldest) break;
    items = items.filter((i) => i !== oldest);
  }
  state.items = items;
  emit(state);
  return () => dismissToast(item.id);
}

export function dismissToast(id: number): void {
  const state = store();
  const before = state.items.length;
  state.items = state.items.filter((i) => i.id !== id);
  if (state.items.length !== before) emit(state);
}

/** What's showing, oldest first. */
export const toasts = (): readonly Toast[] => store().items;

const HOST = "[data-hv-toaster]";
const TOAST = "[data-hv-toast]";
const DISMISS = "[data-hv-toast-dismiss]";

/**
 * Renders the toasts into the `[data-hv-toaster]` under `root` from its
 * `<template>`, and keeps them in step. Done-notes leave after `TOAST_MS`,
 * not counting time the pointer or focus spends in the toaster. Escape or Dismiss takes one away and moves focus to the next,
 * or back to where it was before. While a dialog is open the toaster sits
 * inside the last one, above its footer. Its two live regions are filled a
 * frame after each change, so every new toast is read.
 */
export function toaster(root: Document | HTMLElement = document): Cleanup {
  return once(root, "toaster", () => {
    const state = store();
    const doc = root.ownerDocument ?? (root as Document);
    const timers = new Map<number, ReturnType<typeof setTimeout>>();
    const ends = new Map<number, number>();
    const frames = new Set<number>();
    let heldAt: number | null = null;
    let hovered = false;
    let focused = false;
    let home: Comment | null = null;
    let cameFrom: HTMLElement | null = null;

    const frame = (fn: () => void) => {
      const id = requestAnimationFrame(() => {
        frames.delete(id);
        fn();
      });
      frames.add(id);
    };
    const regions = (host: HTMLElement) =>
      [host.querySelector('[aria-live="polite"]'), host.querySelector('[aria-live="assertive"]')] as const;
    const openDialog = () => {
      const open = root.querySelectorAll<HTMLDialogElement>("dialog[open]");
      return open.length ? open[open.length - 1]! : null;
    };

    const place = (host: HTMLElement, dialog: HTMLDialogElement | null) => {
      if (dialog ? host.parentElement === dialog : !home) return;
      if (dialog) {
        if (!home) host.before((home = doc.createComment("hv-toaster")));
        dialog.append(host);
      } else {
        home!.replaceWith(host);
        home = null;
      }
      for (const region of regions(host)) if (region) region.textContent = "";
    };

    let saying = false;
    const say = (host: HTMLElement) => {
      if (saying || !state.items.some((i) => i.id > state.said)) return;
      saying = true;
      const from = state.said;
      const [polite, assertive] = regions(host);
      for (const region of [polite, assertive]) if (region) region.textContent = "";
      frame(() =>
        frame(() => {
          saying = false;
          const fresh = state.items.filter((i) => i.id > from);
          if (!fresh.length) return;
          state.said = Math.max(state.said, fresh.at(-1)!.id);
          const of = (tone: ToastTone) =>
            fresh
              .filter((i) => i.tone === tone)
              .map((i) => i.text)
              .join(" ");
          if (polite) polite.textContent = of("done");
          if (assertive) assertive.textContent = of("error");
        }),
      );
    };

    const time = () => {
      for (const timer of timers.values()) clearTimeout(timer);
      timers.clear();
      for (const id of ends.keys()) if (!state.items.some((i) => i.id === id)) ends.delete(id);
      for (const item of state.items) {
        if (item.tone !== "done") continue;
        if (!ends.has(item.id)) ends.set(item.id, Math.min(item.at, heldAt ?? item.at) + TOAST_MS);
        if (heldAt !== null) continue;
        timers.set(
          item.id,
          setTimeout(() => {
            timers.delete(item.id);
            dismissToast(item.id);
          }, Math.max(0, ends.get(item.id)! - Date.now())),
        );
      }
    };
    const hold = () => {
      const on = hovered || focused;
      if (on === (heldAt !== null)) return;
      if (on) heldAt = Date.now();
      else {
        const paused = Date.now() - heldAt!;
        for (const [id, end] of ends) ends.set(id, end + paused);
        heldAt = null;
      }
      time();
    };
    const inside = (target: EventTarget | null) => target instanceof Element && target.closest(HOST) !== null;

    const render = () => {
      time();
      const host = root.querySelector<HTMLElement>(HOST);
      const template = host?.querySelector("template");
      if (!host || !template) return;
      const dialog = openDialog();
      place(host, dialog);
      const shown = new Map([...host.querySelectorAll<HTMLElement>(TOAST)].map((el) => [Number(el.dataset["hvToast"]), el]));
      for (const [id, el] of shown) if (!state.items.some((i) => i.id === id)) el.remove();
      const before = regions(host)[0];
      for (const item of state.items) {
        if (shown.has(item.id)) continue;
        const fragment = fill(template, { text: item.text, done: item.tone === "done", error: item.tone === "error" });
        const el = fragment.firstElementChild as HTMLElement;
        el.dataset["hvToast"] = String(item.id);
        el.dataset["tone"] = item.tone;
        host.insertBefore(fragment, before);
      }
      const foot = dialog?.querySelector(":scope > .hv-dialog-actions:not(:empty)");
      host.style.bottom = foot ? `calc(${foot.getBoundingClientRect().height}px + var(--hv-space-3))` : "";
      say(host);
    };

    const dismiss = (el: HTMLElement, refocus: boolean) => {
      const host = el.closest<HTMLElement>(HOST)!;
      const index = [...host.querySelectorAll(TOAST)].indexOf(el);
      dismissToast(Number(el.dataset["hvToast"]));
      frame(() => {
        if (refocus) {
          const buttons = host.querySelectorAll<HTMLElement>(`${TOAST} ${DISMISS}`);
          const next = buttons.length ? buttons[Math.min(index, buttons.length - 1)] : cameFrom?.isConnected ? cameFrom : null;
          next?.focus();
        }
        focused = host.contains(document.activeElement);
        hold();
      });
    };

    const watch = new MutationObserver(() => {
      const host = root.querySelector<HTMLElement>(HOST);
      if (host && (openDialog() ? host.parentElement !== openDialog() : home)) render();
    });
    watch.observe(root instanceof Document ? root.documentElement : root, {
      attributes: true,
      attributeFilter: ["open"],
      childList: true,
      subtree: true,
    });
    state.listeners.add(render);
    render();

    return all(
      listen(root, {
        click(event) {
          const button = (event.target as Element).closest(DISMISS);
          const el = button?.closest<HTMLElement>(TOAST);
          if (el) dismiss(el, event.detail === 0);
        },
        keydown(event) {
          if (event.key !== "Escape") return;
          const el = (event.target as Element).closest<HTMLElement>(TOAST);
          if (!el) return;
          event.preventDefault();
          event.stopPropagation();
          dismiss(el, true);
        },
        focusin(event) {
          const host = (event.target as Element).closest(HOST);
          const from = event.relatedTarget;
          if (host && from instanceof HTMLElement && !host.contains(from)) cameFrom = from;
          focused = host !== null;
          hold();
        },
        focusout(event) {
          if (inside(event.relatedTarget)) return;
          focused = false;
          hold();
        },
        pointerover(event) {
          if (!inside(event.target)) return;
          hovered = true;
          hold();
        },
        pointerout(event) {
          if (!inside(event.target) || inside(event.relatedTarget)) return;
          hovered = false;
          hold();
        },
      }),
      () => {
        state.listeners.delete(render);
        watch.disconnect();
        for (const timer of timers.values()) clearTimeout(timer);
        for (const id of frames) cancelAnimationFrame(id);
        const host = root.querySelector<HTMLElement>(HOST);
        if (host && home) home.replaceWith(host);
      },
    );
  });
}
