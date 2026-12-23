import { all, listen, once, type Cleanup } from "./lifecycle.js";
import { toast } from "./toast.js";

/** Where a save bar's changes stand. A `problem` holds Save back and says why; an `error` says why a save failed. */
export type SaveState =
  | { status: "clean" }
  | { status: "dirty"; problem?: string }
  | { status: "saving" }
  | { status: "saved" }
  | { status: "failed"; error: string };

declare global {
  interface GlobalEventHandlersEventMap {
    "hv-save": Event;
    "hv-discard": Event;
    "hv-saved": Event;
  }
}

export const BAR = "[data-hv-save-bar]";
const STATE = Symbol.for("happyui:save-state");
const BASELINE = Symbol.for("happyui:save-baseline");

type Bar = HTMLElement & { [STATE]?: SaveState; [BASELINE]?: string };

const stateOf = (bar: Bar): SaveState => bar[STATE] ?? { status: "clean" };

/** The form a control, fieldset or form belongs to. */
export function formFrom(target: EventTarget | null): HTMLFormElement | null {
  if (!(target instanceof Element)) return null;
  const owner = "form" in target ? target.form : null;
  return owner instanceof HTMLFormElement ? owner : target.closest("form");
}

/** The form a save bar saves: the one it names, or the one it's in. */
export const formOf = (bar: HTMLElement): HTMLFormElement | null => {
  const id = bar.dataset["hvForm"];
  const form = id ? bar.ownerDocument.getElementById(id) : bar.closest("form");
  return form instanceof HTMLFormElement ? form : null;
};

/** The save bar that saves `form`, inside it or naming it. */
export const barOf = (form: HTMLFormElement): HTMLElement | null =>
  [...form.ownerDocument.querySelectorAll<HTMLElement>(BAR)].find((bar) => formOf(bar) === form) ?? null;

/** Save bars holding changes that haven't been saved. */
export const unsavedBars = (doc: Document = document): HTMLElement[] => [...doc.querySelectorAll<HTMLElement>(`${BAR}[data-unsaved]`)];

const snapshot = (form: HTMLFormElement): string =>
  JSON.stringify([...new FormData(form)].map(([name, value]) => [name, typeof value === "string" ? value : `${value.name}:${value.size}`]));

/** Makes the form's current values the ones `reset()` goes back to. */
function settle(form: HTMLFormElement): void {
  for (const el of form.elements) {
    if (el instanceof HTMLInputElement) {
      if (el.type === "checkbox" || el.type === "radio") el.defaultChecked = el.checked;
      else if (el.type !== "file") el.defaultValue = el.value;
    } else if (el instanceof HTMLTextAreaElement) el.defaultValue = el.value;
    else if (el instanceof HTMLSelectElement) for (const option of el.options) option.defaultSelected = option.selected;
  }
}

const baseline = (bar: Bar): void => {
  const form = formOf(bar);
  if (form) bar[BASELINE] ??= snapshot(form);
};

function busy(button: HTMLButtonElement, on: boolean): void {
  if (button.hasAttribute("data-loading") === on) return;
  button.toggleAttribute("data-loading", on);
  button.type = on ? "button" : "submit";
  if (on) {
    button.setAttribute("aria-busy", "true");
    button.setAttribute("aria-disabled", "true");
    const spinner = button.ownerDocument.createElement("span");
    spinner.className = "hv-spinner";
    spinner.setAttribute("aria-hidden", "true");
    button.querySelector(".hv-button-body")?.prepend(spinner);
  } else {
    button.removeAttribute("aria-busy");
    button.removeAttribute("aria-disabled");
    button.querySelector(".hv-button-body > .hv-spinner")?.remove();
  }
}

const shownBars = (doc: Document): HTMLElement[] => [...doc.querySelectorAll<HTMLElement>(`${BAR} > .hv-save-bar:not([hidden])`)];

/**
 * Whether a shown bar covers `target`, as WebKit leaves a focused control that
 * scroll-margin should have cleared. With "all", none of it may show above the bar.
 */
function covered(target: Element, extent: "any" | "all"): boolean {
  const box = target.getBoundingClientRect();
  return shownBars(target.ownerDocument).some((region) => {
    const bar = region.getBoundingClientRect();
    const across = box.right > bar.left && box.left < bar.right;
    return across && box.bottom > bar.top && (extent === "all" ? box.top >= bar.top : box.top < bar.bottom);
  });
}

function pad(doc: Document): void {
  const shown = shownBars(doc);
  const height = Math.max(0, ...shown.map((region) => region.offsetHeight));
  if (shown.length) doc.documentElement.style.setProperty("--hv-save-bar-h", `${height}px`);
  else doc.documentElement.style.removeProperty("--hv-save-bar-h");
}

let statuses = 0;

/** Focus goes to the bar's settled point when what had it is taken away. */
export function settleFocus(bar: HTMLElement): void {
  bar.querySelector<HTMLElement>("[data-hv-save-settled]")?.focus({ preventScroll: true });
}

function show(bar: Bar, next: SaveState): void {
  const doc = bar.ownerDocument;
  const prev = stateOf(bar);
  bar[STATE] = next;
  const region = bar.querySelector<HTMLElement>(".hv-save-bar");
  const status = bar.querySelector<HTMLElement>("[data-hv-save-status]");
  const said = bar.querySelector<HTMLElement>("[data-hv-save-said]");
  const discard = bar.querySelector("[data-hv-discard]");
  const save = bar.querySelector("[data-hv-save]");
  if (!region || !status || !said || !(discard instanceof HTMLButtonElement) || !(save instanceof HTMLButtonElement)) return;
  const unsaved = next.status === "dirty" || next.status === "saving" || next.status === "failed";
  const focusWasIn = region.contains(doc.activeElement);
  const wasHidden = region.hidden;
  if (next.status === "saved") bar.removeAttribute("data-new");
  bar.toggleAttribute("data-unsaved", unsaved);
  region.hidden = !unsaved && !bar.hasAttribute("data-new");

  const problem = next.status === "dirty" ? next.problem : undefined;
  if (problem) {
    const text = doc.createElement("span");
    text.className = "hv-danger-text";
    text.textContent = problem;
    status.replaceChildren(text);
  } else status.textContent = next.status === "failed" ? "Not saved" : unsaved ? "Unsaved changes" : "Not saved yet";
  // Said once as the bar appears or a problem comes up, not again while typing.
  const line = problem ?? (unsaved ? "Unsaved changes" : "");
  if (said.textContent !== line) said.textContent = line;

  discard.hidden = !unsaved;
  discard.disabled = next.status === "saving";
  busy(save, next.status === "saving");
  if (problem) {
    status.id ||= `hv-save-status-${++statuses}`;
    save.setAttribute("aria-disabled", "true");
    save.setAttribute("aria-describedby", status.id);
  } else {
    if (next.status !== "saving") save.removeAttribute("aria-disabled");
    save.removeAttribute("aria-describedby");
  }

  if (prev.status === "saving" && !bar.hasAttribute("data-quiet")) {
    if (next.status === "saved") toast(bar.dataset["savedText"] ?? "Saved");
    else if (next.status === "failed") toast(next.error, "error");
  }
  // Saving or discarding takes away the button that had focus.
  const lost = focusWasIn && (region.hidden || (discard.hidden && doc.activeElement === discard));
  if (lost || (next.status === "saved" && (doc.activeElement === doc.body || !doc.activeElement))) settleFocus(bar);
  pad(doc);
  // The bar mustn't land on the field being typed in.
  if (wasHidden && !region.hidden && doc.activeElement instanceof HTMLElement && doc.activeElement !== doc.body) {
    doc.activeElement.scrollIntoView?.({ block: "nearest" });
  }
}

function track(bar: Bar): void {
  const form = formOf(bar);
  if (!form) return;
  const state = stateOf(bar);
  if (state.status === "saving") return;
  if (bar[BASELINE] === undefined) return baseline(bar);
  const changed = snapshot(form) !== bar[BASELINE];
  if (!changed && state.status !== "clean" && state.status !== "saved") show(bar, { status: "clean" });
  else if (changed && (state.status === "clean" || state.status === "saved")) show(bar, { status: "dirty" });
}

/** Throws away a bar's changes: its form goes back to its saved values, and the bar fires `hv-discard`. */
export function discard(bar: HTMLElement): void {
  formOf(bar)?.reset();
  show(bar, { status: "clean" });
  bar.dispatchEvent(new Event("hv-discard", { bubbles: true }));
}

/**
 * Tells a save bar, or the form it saves, where its changes stand. With a
 * form, `clean` and `saved` make the form's values the saved ones, and the
 * form fires `hv-saved`. Leaving `saving` for `saved` or `failed` toasts how
 * it went, unless the bar is `quiet`.
 */
export function setSaveState(target: HTMLElement, state: SaveState): void {
  const bar: Bar | null = target.matches(BAR) ? target : target instanceof HTMLFormElement ? barOf(target) : target.querySelector(BAR);
  if (!bar) return;
  const form = formOf(bar);
  if (form && (state.status === "clean" || state.status === "saved")) {
    settle(form);
    bar[BASELINE] = snapshot(form);
    form.dispatchEvent(new Event("hv-saved", { bubbles: true }));
  }
  show(bar, state);
}

/**
 * Save bars under `root`. One in a form, or naming one with `data-hv-form`,
 * counts the form's changes itself as it's edited; Discard resets the form,
 * and Save submits it. Without a form, Save fires `hv-save` and Discard
 * fires `hv-discard`, and `setSaveState` says when there are changes.
 */
export function saveBars(root: Document | HTMLElement = document): Cleanup {
  return once(root, "save-bar", () => {
    const doc = root instanceof HTMLElement ? root.ownerDocument : root;
    for (const bar of root.querySelectorAll<Bar>(BAR)) baseline(bar);
    const barFor = (target: EventTarget | null): Bar | null => {
      const form = formFrom(target);
      return form ? barOf(form) : null;
    };
    let pressing = false;
    const unpress = () => setTimeout(() => (pressing = false));
    const bubbling = listen(root, {
      focusin(event) {
        const bar = barFor(event.target);
        if (bar) baseline(bar);
        const target = event.target;
        if (!(target instanceof Element) || !target.closest(".hv-main, .hv-site-main") || target.closest(`${BAR}, dialog`)) return;
        // Focus during a press moves a control only if the bar hides all of it.
        const extent = pressing ? "all" : "any";
        const view = doc.defaultView;
        // The browser scrolls to a focused control after focusin; look once it has had two frames to.
        view?.requestAnimationFrame(() =>
          view.requestAnimationFrame(() => {
            if (doc.activeElement === target && covered(target, extent)) target.scrollIntoView({ block: "nearest" });
          }),
        );
      },
      input(event) {
        const bar = barFor(event.target);
        if (bar) track(bar);
      },
      change(event) {
        const bar = barFor(event.target);
        if (bar) track(bar);
      },
      click(event) {
        const button = event.target instanceof Element ? event.target.closest("[data-hv-discard], [data-hv-save]") : null;
        const bar = button?.closest<Bar>(BAR);
        if (!(button instanceof HTMLButtonElement) || !bar || button.disabled) return;
        if (button.getAttribute("aria-disabled") === "true") return event.preventDefault();
        if (button.hasAttribute("data-hv-discard")) discard(bar);
        else if (!formOf(bar)) bar.dispatchEvent(new Event("hv-save", { bubbles: true }));
      },
    });
    const capturing = listen(
      root,
      {
        pointerdown(event) {
          // A disabled control takes no focus, and sends no click to end the press.
          const off = event.target instanceof Element ? event.target.closest(":disabled") : null;
          pressing = !off || off instanceof HTMLFieldSetElement;
        },
        pointermove(event) {
          if (event.buttons === 0) pressing = false;
        },
        click: unpress,
        auxclick: unpress,
        contextmenu: unpress,
        pointercancel() {
          pressing = false;
        },
        keydown() {
          pressing = false;
        },
        reset(event) {
          const bar = barFor(event.target);
          if (bar) setTimeout(() => track(bar));
        },
      },
      { capture: true },
    );
    const resize = () => pad(doc);
    doc.defaultView?.addEventListener("resize", resize);
    return all(bubbling, capturing, () => {
      doc.defaultView?.removeEventListener("resize", resize);
      doc.documentElement.style.removeProperty("--hv-save-bar-h");
    });
  });
}
