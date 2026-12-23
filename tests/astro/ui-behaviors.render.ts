// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import {
  dialogs,
  dismissToast,
  fill,
  menus,
  openDialog,
  segmented,
  switches,
  tabs,
  toast,
  toaster,
  toasts,
  tooltips,
  TOAST_MS,
  TOOLTIP_HIDE_MS,
} from "../../src/behaviors/index.js";

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const key = (target: Element, name: string, init: KeyboardEventInit = {}) => {
  const event = new KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true, ...init });
  target.dispatchEvent(event);
  return event;
};
const heard = (type: string) => {
  const events: CustomEvent[] = [];
  const listener = (event: Event) => events.push(event as CustomEvent);
  document.addEventListener(type, listener);
  return Object.assign(events, { stop: () => document.removeEventListener(type, listener) });
};

const bound: (() => void)[] = [];
const bind = (cleanup: () => void) => {
  bound.push(cleanup);
  return cleanup;
};

afterEach(() => {
  for (const cleanup of bound.splice(0)) cleanup();
  document.body.replaceChildren();
});

describe("switches", () => {
  const render = (extra = "") => {
    document.body.innerHTML = `<button id="s" type="button" role="switch" class="hv-switch" aria-checked="false" data-hv-switch ${extra}><span class="hv-switch-thumb"></span></button>`;
    return $<HTMLButtonElement>("s");
  };

  test("a click flips it and announces the new state", () => {
    const cleanup = bind(switches());
    const control = render();
    const events = heard("hv-switch-change");
    control.querySelector("span")!.click();
    expect(control.getAttribute("aria-checked")).toBe("true");
    control.click();
    expect(control.getAttribute("aria-checked")).toBe("false");
    expect(events.map((e) => e.detail)).toEqual([{ checked: true }, { checked: false }]);
    events.stop();
    cleanup();
  });

  test("a disabled or busy switch stays put", () => {
    const cleanup = bind(switches());
    for (const extra of ["disabled", 'aria-busy="true"']) {
      const control = render(extra);
      control.dispatchEvent(new MouseEvent("click", { bubbles: true }));
      expect(control.getAttribute("aria-checked")).toBe("false");
    }
    cleanup();
  });

  test("binds once and stops after cleanup", () => {
    const control = render();
    const cleanup = bind(switches());
    switches();
    control.click();
    expect(control.getAttribute("aria-checked")).toBe("true");
    cleanup();
    control.click();
    expect(control.getAttribute("aria-checked")).toBe("true");
  });
});

describe("segmented", () => {
  const render = () => {
    document.body.innerHTML = `
      <div class="hv-segmented" role="group" aria-label="Range" data-hv-segmented>
        <button type="button" class="hv-segment" id="d" value="day" aria-pressed="true">Day</button>
        <button type="button" class="hv-segment" id="w" value="week" aria-pressed="false">Week</button>
      </div>`;
  };

  test("presses the clicked segment, releases the rest, and announces its value", () => {
    const cleanup = bind(segmented());
    render();
    const events = heard("hv-segment-change");
    $("w").click();
    expect($("w").getAttribute("aria-pressed")).toBe("true");
    expect($("d").getAttribute("aria-pressed")).toBe("false");
    $("w").click();
    expect(events.map((e) => e.detail)).toEqual([{ value: "week" }]);
    events.stop();
    cleanup();
    $("d").click();
    expect($("d").getAttribute("aria-pressed")).toBe("false");
  });
});

test("tabs switch panels that sit outside the tab bar", () => {
  document.body.innerHTML = `
    <div class="hv-tabs" data-hv-tabs>
      <ul role="tablist" aria-label="Views">
        <li role="presentation"><button type="button" role="tab" id="t-a" class="hv-tab" aria-selected="true" aria-controls="t-a-panel" tabindex="0">A</button></li>
        <li role="presentation"><button type="button" role="tab" id="t-b" class="hv-tab" aria-selected="false" aria-controls="t-b-panel" tabindex="-1">B</button></li>
      </ul>
    </div>
    <div class="hv-tab-panel" role="tabpanel" id="t-a-panel">a</div>
    <div class="hv-tab-panel" role="tabpanel" id="t-b-panel" hidden>b</div>`;
  const cleanup = bind(tabs());
  $("t-a").focus();
  key($("t-a"), "ArrowRight");
  expect(document.activeElement).toBe($("t-b"));
  expect($("t-a-panel").hidden).toBe(true);
  expect($("t-b-panel").hidden).toBe(false);
  cleanup();
});

describe("dialogs", () => {
  const render = (variant: "dialog" | "sheet", attrs = "") => {
    document.body.innerHTML = `
      <button id="opener" data-hv-open="d">Open</button>
      <dialog id="d" class="hv-dialog" data-hv-dialog="${variant}" ${attrs}>
        <button id="close" data-hv-close>Close</button>
        <div class="hv-sheet-body"><input id="field"></div>
        <button id="confirm" data-hv-close="confirm">Remove</button>
      </dialog>`;
    const dialog = $<HTMLDialogElement>("d");
    dialog.getBoundingClientRect = () => new DOMRect(500, 0, 300, 600);
    return dialog;
  };
  const press = (target: Element, x: number) => {
    target.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, clientX: x, clientY: 10 }));
    target.dispatchEvent(new MouseEvent("click", { bubbles: true, clientX: x, clientY: 10 }));
  };

  test("an opener opens it, a closer's value becomes the returnValue, and focus goes back", () => {
    const cleanup = bind(dialogs());
    const dialog = render("dialog");
    const events = heard("hv-dialog-close");
    $("opener").click();
    expect(dialog.open).toBe(true);
    expect(document.activeElement).toBe($("field"));
    $("confirm").click();
    expect(dialog.open).toBe(false);
    expect(dialog.returnValue).toBe("confirm");
    expect(document.activeElement).toBe($("opener"));
    $("opener").click();
    expect(dialog.returnValue).toBe("");
    $("close").click();
    expect(events.map((e) => e.detail)).toEqual([{ returnValue: "confirm" }, { returnValue: "" }]);
    events.stop();
    cleanup();
  });

  test("a link that opens one doesn't navigate, even for a router that listens first", () => {
    const seen: boolean[] = [];
    const router = (event: Event) => seen.push(event.defaultPrevented);
    document.addEventListener("click", router);
    const cleanup = bind(dialogs());
    const dialog = render("dialog");
    document.body.insertAdjacentHTML("beforeend", '<a id="link" href="/d/" data-hv-open="d">Open</a><a id="lost" href="/x/" data-hv-open="nothing">Lost</a>');
    $("link").click();
    $("lost").click();
    expect(seen).toEqual([true, false]);
    expect(dialog.open).toBe(true);
    document.removeEventListener("click", router);
    cleanup();
  });

  test("a link to a hand-written dialog opens it without navigating too", () => {
    const seen: boolean[] = [];
    const router = (event: Event) => seen.push(event.defaultPrevented);
    document.addEventListener("click", router);
    const cleanup = bind(dialogs());
    document.body.insertAdjacentHTML("beforeend", '<dialog id="plain"></dialog><a id="link" href="/plain/" data-hv-open="plain">Open</a>');
    $("link").click();
    expect(seen).toEqual([true]);
    expect($<HTMLDialogElement>("plain").open).toBe(true);
    document.removeEventListener("click", router);
    cleanup();
  });

  test("a hand-written dialog it opened gives focus back and says how it closed; one opened elsewhere is left alone", () => {
    const cleanup = bind(dialogs());
    const events = heard("hv-dialog-close");
    document.body.insertAdjacentHTML(
      "beforeend",
      '<button id="opener" data-hv-open="plain">Open</button><dialog id="plain"><button id="done" data-hv-close="done">Done</button></dialog>',
    );
    const dialog = $<HTMLDialogElement>("plain");
    $("opener").click();
    $("done").focus();
    $("done").click();
    expect(document.activeElement).toBe($("opener"));
    dialog.showModal();
    dialog.close("by hand");
    expect(events.map((e) => e.detail)).toEqual([{ returnValue: "done" }]);
    events.stop();
    cleanup();
  });

  test("a press that starts and ends on the backdrop closes a sheet; inside it doesn't", () => {
    const cleanup = bind(dialogs());
    const dialog = render("sheet");
    openDialog(dialog);
    press(dialog, 600);
    expect(dialog.open).toBe(true);
    press(dialog, 10);
    expect(dialog.open).toBe(false);
    cleanup();
  });

  test("data-hv-static keeps the backdrop from closing it", () => {
    const cleanup = bind(dialogs());
    const dialog = render("dialog", "data-hv-static");
    openDialog(dialog);
    press(dialog, 10);
    expect(dialog.open).toBe(true);
    cleanup();
  });

  test("busy holds it open against closers, Escape and the backdrop", () => {
    const cleanup = bind(dialogs());
    const dialog = render("sheet", 'aria-busy="true"');
    openDialog(dialog);
    $("confirm").click();
    press(dialog, 10);
    const cancel = new Event("cancel", { cancelable: true });
    dialog.dispatchEvent(cancel);
    expect(cancel.defaultPrevented).toBe(true);
    expect(key($("field"), "Escape").defaultPrevented).toBe(true);
    expect(dialog.open).toBe(true);
    cleanup();
  });

  test("closedby none stops Escape but not its own buttons", () => {
    const cleanup = bind(dialogs());
    const dialog = render("dialog", 'closedby="none"');
    openDialog(dialog);
    const cancel = new Event("cancel", { cancelable: true });
    dialog.dispatchEvent(cancel);
    expect(cancel.defaultPrevented).toBe(true);
    $("confirm").click();
    expect(dialog.open).toBe(false);
    cleanup();
  });

  test("a sheet doesn't move focus to its first field, and autofocus wins in a dialog", () => {
    const cleanup = bind(dialogs());
    let dialog = render("sheet");
    $("opener").focus();
    openDialog(dialog);
    expect(document.activeElement).toBe($("opener"));
    dialog.close();
    dialog = render("dialog");
    $("confirm").setAttribute("autofocus", "");
    openDialog(dialog);
    expect(document.activeElement).not.toBe($("field"));
    cleanup();
  });

  test("binds once and stops after cleanup", () => {
    const dialog = render("dialog");
    const events = heard("hv-dialog-close");
    const cleanup = bind(dialogs());
    dialogs();
    $("opener").click();
    $("confirm").click();
    expect(events.length).toBe(1);
    cleanup();
    $("opener").click();
    expect(dialog.open).toBe(false);
    events.stop();
  });
});

describe("menus", () => {
  const render = (fill = false) => {
    document.body.innerHTML = `
      <button id="before">before</button>
      <div class="hv-menu${fill ? " hv-menu--fill" : ""}" data-hv-menu>
        <button type="button" id="m-button" class="hv-button" aria-haspopup="menu" aria-expanded="false" aria-controls="m-list">
          <span class="hv-button-body"><span>Choose</span></span>
        </button>
        <ul id="m-list" role="menu" aria-labelledby="m-button" class="hv-menu-list" hidden>
          <li role="none"><button type="button" id="i1" role="menuitemradio" aria-checked="false" value="one" class="hv-menu-item">One</button></li>
          <li role="separator" class="hv-menu-separator"></li>
          <li role="none"><button type="button" id="i2" role="menuitemradio" aria-checked="true" value="two" class="hv-menu-item">Two<span class="hv-menu-check" aria-hidden="true">✓</span></button></li>
          <li role="none"><button type="button" id="i3" role="menuitem" aria-disabled="true" value="three" class="hv-menu-item">Three</button></li>
        </ul>
      </div>`;
    return { button: $("m-button"), list: $("m-list") };
  };

  test("the button toggles the list and opens on the checked item", () => {
    const cleanup = bind(menus());
    const { button, list } = render();
    button.click();
    expect(list.hidden).toBe(false);
    expect(button.getAttribute("aria-expanded")).toBe("true");
    expect(document.activeElement).toBe($("i2"));
    button.click();
    expect(list.hidden).toBe(true);
    expect(button.getAttribute("aria-expanded")).toBe("false");
    cleanup();
  });

  test("arrow keys open it, move, wrap and reach disabled items; Home and End jump", () => {
    const cleanup = bind(menus());
    const { button, list } = render();
    button.focus();
    expect(key(button, "ArrowDown").defaultPrevented).toBe(true);
    expect(list.hidden).toBe(false);
    key($("i2"), "ArrowDown");
    expect(document.activeElement).toBe($("i3"));
    key($("i3"), "ArrowDown");
    expect(document.activeElement).toBe($("i1"));
    key($("i1"), "ArrowUp");
    expect(document.activeElement).toBe($("i3"));
    key($("i3"), "Home");
    expect(document.activeElement).toBe($("i1"));
    key($("i1"), "End");
    expect(document.activeElement).toBe($("i3"));
    cleanup();
  });

  test("Escape and Tab close it and return focus to the button", () => {
    const cleanup = bind(menus());
    const { button, list } = render();
    button.click();
    expect(key($("i2"), "Escape").defaultPrevented).toBe(true);
    expect(list.hidden).toBe(true);
    expect(document.activeElement).toBe(button);
    button.click();
    expect(key($("i2"), "Tab").defaultPrevented).toBe(false);
    expect(list.hidden).toBe(true);
    expect(document.activeElement).toBe(button);
    cleanup();
  });

  test("choosing announces it, checks a radio item and shows it in a field menu", () => {
    const cleanup = bind(menus());
    const { button, list } = render(true);
    const events = heard("hv-menu-select");
    button.click();
    $("i1").click();
    expect(events.map((e) => e.detail)).toEqual([{ value: "one", label: "One" }]);
    expect(list.hidden).toBe(true);
    expect(document.activeElement).toBe(button);
    expect($("i1").getAttribute("aria-checked")).toBe("true");
    expect($("i2").getAttribute("aria-checked")).toBe("false");
    expect($("i1").querySelector(".hv-menu-check")).not.toBeNull();
    expect($("i2").querySelector(".hv-menu-check")).toBeNull();
    expect(button.textContent!.trim()).toBe("One");
    events.stop();
    cleanup();
  });

  test("a disabled item does nothing", () => {
    const cleanup = bind(menus());
    const { button, list } = render();
    const events = heard("hv-menu-select");
    button.click();
    $("i3").click();
    expect(events.length).toBe(0);
    expect(list.hidden).toBe(false);
    events.stop();
    cleanup();
  });

  test("a press outside closes it without taking focus", () => {
    const cleanup = bind(menus());
    const { button, list } = render();
    button.click();
    $("before").dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
    expect(list.hidden).toBe(true);
    expect(document.activeElement).not.toBe(button);
    cleanup();
  });

  test("opens upward or from its start edge when it would leave the viewport", () => {
    const cleanup = bind(menus());
    const { button, list } = render();
    button.getBoundingClientRect = () => new DOMRect(16, 700, 80, 32);
    list.getBoundingClientRect = () => new DOMRect(-96, 736, 192, 120);
    button.click();
    expect(list.hasAttribute("data-up")).toBe(true);
    expect(list.hasAttribute("data-start")).toBe(true);
    button.click();
    button.getBoundingClientRect = () => new DOMRect(400, 100, 80, 32);
    list.getBoundingClientRect = () => new DOMRect(288, 136, 192, 120);
    button.click();
    expect(list.hasAttribute("data-up")).toBe(false);
    expect(list.hasAttribute("data-start")).toBe(false);
    cleanup();
  });

  test("binds once, works on menus rendered later, and stops after cleanup", () => {
    const cleanup = bind(menus());
    menus();
    const { button, list } = render();
    button.click();
    expect(list.hidden).toBe(false);
    button.click();
    cleanup();
    button.click();
    expect(list.hidden).toBe(true);
  });
});

describe("toast", () => {
  beforeEach(() => {
    for (const item of toasts()) dismissToast(item.id);
  });

  test("the same note twice is one; past three, done-notes go first", () => {
    toast("Saved");
    toast("Saved");
    expect(toasts().map((i) => i.text)).toEqual(["Saved"]);
    toast("Couldn't save.", "error");
    toast("Published.");
    toast("Ended 2 sessions.");
    expect(toasts().length).toBe(3);
    expect(toasts().some((i) => i.tone === "error")).toBe(true);
    const before = toasts().find((i) => i.tone === "error")!.id;
    toast("Couldn't save.", "error");
    expect(toasts().find((i) => i.tone === "error")!.id).toBeGreaterThan(before);
  });

  test("a done-note beside three failures still shows, and the failures stay", () => {
    toast("one failed", "error");
    toast("two failed", "error");
    toast("three failed", "error");
    toast("Saved");
    expect(toasts().map((i) => i.text)).toEqual(["one failed", "two failed", "three failed", "Saved"]);
  });

  test("returns a function that takes it away", () => {
    const take = toast("Saved");
    take();
    expect(toasts()).toEqual([]);
  });
});

describe("toaster", () => {
  const TEMPLATE = `
    <section class="hv-toasts" aria-label="Notifications" data-hv-toaster>
      <template><div class="hv-toast"><svg data-hv-slot="done"></svg><svg data-hv-slot="error"></svg><p class="hv-toast-text" data-hv-slot="text"></p><button type="button" data-hv-toast-dismiss>x</button></div></template>
      <p class="hv-visually-hidden" role="status" aria-live="polite"></p>
      <p class="hv-visually-hidden" role="alert" aria-live="assertive"></p>
    </section>`;
  const shown = () => [...document.querySelectorAll<HTMLElement>("[data-hv-toast]")];
  const polite = () => document.querySelector('[aria-live="polite"]')!.textContent;
  const assertive = () => document.querySelector('[aria-live="assertive"]')!.textContent;

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "requestAnimationFrame", "cancelAnimationFrame", "Date"] });
    for (const item of toasts()) dismissToast(item.id);
    document.body.innerHTML = `<button id="outside">outside</button>${TEMPLATE}`;
  });
  afterEach(() => {
    for (const item of toasts()) dismissToast(item.id);
    vi.useRealTimers();
  });

  test("renders each toast from the template, with its tone and one icon", () => {
    const cleanup = bind(toaster());
    toast("Saved");
    toast("Couldn't save.", "error");
    const [done, error] = shown();
    expect(done!.dataset.tone).toBe("done");
    expect(done!.querySelector(".hv-toast-text")!.textContent).toBe("Saved");
    expect(done!.querySelector('[data-hv-slot="done"]')).not.toBeNull();
    expect(done!.querySelector('[data-hv-slot="error"]')).toBeNull();
    expect(error!.dataset.tone).toBe("error");
    expect(error!.querySelector('[data-hv-slot="done"]')).toBeNull();
    expect(error!.nextElementSibling).toBe(document.querySelector('[aria-live="polite"]'));
    cleanup();
  });

  test("done-notes leave after TOAST_MS; failures stay", () => {
    const cleanup = bind(toaster());
    toast("Saved");
    toast("Couldn't save.", "error");
    vi.advanceTimersByTime(TOAST_MS - 1);
    expect(shown().length).toBe(2);
    vi.advanceTimersByTime(1);
    expect(shown().map((el) => el.dataset.tone)).toEqual(["error"]);
    vi.advanceTimersByTime(TOAST_MS * 10);
    expect(shown().length).toBe(1);
    cleanup();
  });

  test("a done-note waits while the pointer or focus is in the toaster", () => {
    const cleanup = bind(toaster());
    toast("Saved");
    const [note] = shown();
    vi.advanceTimersByTime(TOAST_MS - 1000);
    note!.dispatchEvent(new PointerEvent("pointerover", { bubbles: true }));
    vi.advanceTimersByTime(TOAST_MS * 2);
    toast("Published.");
    expect(shown().length).toBe(2);
    note!.dispatchEvent(new PointerEvent("pointerout", { bubbles: true, relatedTarget: $("outside") }));
    vi.advanceTimersByTime(999);
    expect(shown().length).toBe(2);
    vi.advanceTimersByTime(1);
    expect(shown().length).toBe(1);
    shown()[0]!.querySelector("button")!.focus();
    vi.advanceTimersByTime(TOAST_MS * 2);
    expect(shown().length).toBe(1);
    $("outside").focus();
    vi.advanceTimersByTime(TOAST_MS - 1001);
    expect(shown().length).toBe(1);
    vi.advanceTimersByTime(1);
    expect(shown().length).toBe(0);
    cleanup();
  });

  test("the live regions are filled two frames later, polite for notes and assertive for failures", () => {
    const cleanup = bind(toaster());
    toast("Saved");
    toast("Couldn't save.", "error");
    expect(polite()).toBe("");
    vi.advanceTimersToNextFrame();
    expect(polite()).toBe("");
    vi.advanceTimersToNextFrame();
    expect(polite()).toBe("Saved");
    expect(assertive()).toBe("Couldn't save.");
    toast("Saved");
    expect(polite()).toBe("");
    vi.advanceTimersToNextFrame();
    vi.advanceTimersToNextFrame();
    expect(polite()).toBe("Saved");
    cleanup();
  });

  test("Escape dismisses a toast and moves focus to the next, then back where it came from", () => {
    const cleanup = bind(toaster());
    toast("one failed", "error");
    toast("two failed", "error");
    const [first, second] = shown();
    const outside = $("outside");
    outside.focus();
    first!.querySelector("button")!.focus();
    expect(key(first!.querySelector("button")!, "Escape").defaultPrevented).toBe(true);
    vi.advanceTimersToNextFrame();
    expect(shown()).toEqual([second]);
    expect(document.activeElement).toBe(second!.querySelector("button"));
    second!.querySelector("button")!.click();
    vi.advanceTimersToNextFrame();
    expect(shown()).toEqual([]);
    expect(document.activeElement).toBe(outside);
    cleanup();
  });

  test("a pointer dismiss leaves focus alone, and the rest still leave on time", () => {
    const cleanup = bind(toaster());
    toast("Saved");
    toast("Published.");
    const [first, second] = shown();
    first!.querySelector("button")!.focus();
    first!.querySelector("button")!.dispatchEvent(new MouseEvent("click", { bubbles: true, detail: 1 }));
    vi.advanceTimersToNextFrame();
    expect(shown()).toEqual([second]);
    expect(document.activeElement).not.toBe(second!.querySelector("button"));
    vi.advanceTimersByTime(TOAST_MS);
    expect(shown()).toEqual([]);
    cleanup();
  });

  test("sits inside an open dialog, above its footer, and goes back when it closes", () => {
    document.body.insertAdjacentHTML(
      "beforeend",
      `<dialog id="sheet"><div class="hv-sheet-body"></div><div class="hv-dialog-actions"><button>Save</button></div></dialog>`,
    );
    const sheet = $<HTMLDialogElement>("sheet");
    sheet.querySelector<HTMLElement>(".hv-dialog-actions")!.getBoundingClientRect = () => new DOMRect(0, 0, 300, 54);
    const host = document.querySelector<HTMLElement>("[data-hv-toaster]")!;
    const cleanup = bind(toaster());
    sheet.showModal();
    toast("Saved");
    expect(host.parentElement).toBe(sheet);
    expect(host.style.bottom).toBe("calc(54px + var(--hv-space-3))");
    sheet.close();
    toast("Published.");
    expect(host.parentElement).toBe(document.body);
    expect(host.style.bottom).toBe("");
    expect(host.previousElementSibling).toBe($("outside"));
    cleanup();
  });

  test("binds once, and its cleanup clears its timers", () => {
    const cleanup = bind(toaster());
    toaster();
    toast("Saved");
    expect(shown().length).toBe(1);
    cleanup();
    vi.advanceTimersByTime(TOAST_MS);
    expect(toasts().length).toBe(1);
    toast("Published.");
    expect(shown().length).toBe(1);
  });

  test("a toast raised before the toaster bound shows, and leaves on time", () => {
    toast("Saved");
    vi.advanceTimersByTime(TOAST_MS - 100);
    const cleanup = bind(toaster());
    expect(shown().length).toBe(1);
    vi.advanceTimersByTime(100);
    expect(shown().length).toBe(0);
    cleanup();
  });
});

describe("tooltips", () => {
  const render = () => {
    document.body.innerHTML = `<div class="hv-root" id="root"><button id="b" data-tooltip="Close" aria-label="Close">x</button><span id="plain">plain</span></div>`;
  };
  const tip = () => document.querySelector<HTMLElement>(".hv-tooltip");

  const pointer = (target: Element, type: string) => target.dispatchEvent(new PointerEvent(type, { bubbles: !type.endsWith("enter") && !type.endsWith("leave") }));

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  test("hover shows the control's name in one tooltip inside the root, and leaving hides it", () => {
    render();
    const cleanup = bind(tooltips());
    pointer($("b"), "pointerover");
    expect(tip()!.hidden).toBe(false);
    expect(tip()!.textContent).toBe("Close");
    expect(tip()!.parentElement).toBe($("root"));
    expect(tip()!.getAttribute("aria-hidden")).toBe("true");
    pointer($("b"), "pointerout");
    vi.advanceTimersByTime(TOOLTIP_HIDE_MS - 1);
    expect(tip()!.hidden).toBe(false);
    vi.advanceTimersByTime(1);
    expect(tip()!.hidden).toBe(true);
    cleanup();
  });

  test("stays while the pointer is over the tooltip, and goes when it leaves", () => {
    render();
    const cleanup = bind(tooltips());
    pointer($("b"), "pointerover");
    pointer($("b"), "pointerout");
    pointer($("plain"), "pointerover");
    pointer(tip()!, "pointerover");
    pointer(tip()!, "pointerenter");
    vi.advanceTimersByTime(TOOLTIP_HIDE_MS * 2);
    expect(tip()!.hidden).toBe(false);
    pointer(tip()!, "pointerout");
    pointer(tip()!, "pointerleave");
    pointer($("b"), "pointerover");
    vi.advanceTimersByTime(TOOLTIP_HIDE_MS * 2);
    expect(tip()!.hidden).toBe(false);
    pointer($("b"), "pointerout");
    pointer($("plain"), "pointerover");
    vi.advanceTimersByTime(TOOLTIP_HIDE_MS);
    expect(tip()!.hidden).toBe(true);
    cleanup();
  });

  test("keyboard focus shows it, and Escape hides it before anything else hears the key", () => {
    render();
    const cleanup = bind(tooltips());
    const later = vi.fn();
    document.body.addEventListener("keydown", later);
    $("b").focus();
    expect(tip()!.hidden).toBe(false);
    const escape = key($("b"), "Escape");
    expect(escape.defaultPrevented).toBe(true);
    expect(later).not.toHaveBeenCalled();
    expect(tip()!.hidden).toBe(true);
    key($("b"), "Escape");
    expect(later).toHaveBeenCalledTimes(1);
    document.body.removeEventListener("keydown", later);
    cleanup();
  });

  test("inside an open dialog it goes in the dialog", () => {
    document.body.innerHTML = `<div class="hv-root"><dialog id="d"><button id="b" data-tooltip="Close">x</button></dialog></div>`;
    const cleanup = bind(tooltips());
    $<HTMLDialogElement>("d").showModal();
    $("b").dispatchEvent(new PointerEvent("pointerover", { bubbles: true }));
    expect(tip()!.parentElement).toBe($("d"));
    cleanup();
  });

  test("cleanup removes the tooltip and its listeners", () => {
    render();
    const cleanup = bind(tooltips());
    tooltips();
    $("b").dispatchEvent(new PointerEvent("pointerover", { bubbles: true }));
    expect(document.querySelectorAll(".hv-tooltip").length).toBe(1);
    cleanup();
    expect(tip()).toBeNull();
    $("b").dispatchEvent(new PointerEvent("pointerover", { bubbles: true }));
    expect(tip()).toBeNull();
  });
});

test("fill keeps a slot given true and drops one given false", () => {
  document.body.innerHTML = `<template id="t"><div><i data-hv-slot="a">a</i><b data-hv-slot="b">b</b></div></template>`;
  const div = fill($<HTMLTemplateElement>("t"), { a: true, b: false }).firstElementChild!;
  expect(div.innerHTML).toBe('<i data-hv-slot="a">a</i>');
});
