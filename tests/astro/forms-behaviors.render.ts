// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import {
  confirmDiscard,
  setKeep,
  dialogs,
  dismissToast,
  guardHistory,
  listInputs,
  listItems,
  saveBars,
  setSaveState,
  splitItems,
  toasts,
  typeahead,
  TYPEAHEAD_DELAY,
  unsavedBars,
  unsavedGuard,
} from "../../src/behaviors/index.js";

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const type = (input: HTMLInputElement, value: string) => {
  input.focus();
  input.value = value;
  input.dispatchEvent(new Event("input", { bubbles: true }));
};
const key = (target: Element, name: string) => {
  const event = new KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true });
  target.dispatchEvent(event);
  return event;
};
const flush = async () => {
  for (let i = 0; i < 5; i++) await Promise.resolve();
};

const bound: (() => void)[] = [];
const bind = (cleanup: () => void) => {
  bound.push(cleanup);
  return cleanup;
};

afterEach(() => {
  for (const cleanup of bound.splice(0)) cleanup();
  for (const item of toasts()) dismissToast(item.id);
  document.body.replaceChildren();
  document.documentElement.style.removeProperty("--hv-save-bar-h");
});

const bar = ({ attrs = "", shown = false } = {}) => `
  <div id="bar" class="hv-save-bar-slot" data-hv-save-bar data-saved-text="Saved" ${attrs}>
    <p class="hv-visually-hidden" role="status" aria-live="polite" data-hv-save-said></p>
    <div class="hv-save-bar" role="region" aria-label="Save changes" ${shown ? "" : "hidden"}>
      <p class="hv-save-bar-status" data-hv-save-status>Unsaved changes</p>
      <div class="hv-save-bar-actions">
        <button type="button" class="hv-button" data-hv-discard hidden><span class="hv-button-body"><span>Discard</span></span></button>
        <button type="submit" class="hv-button hv-button--primary" data-hv-save><span class="hv-button-body"><span>Save</span></span></button>
      </div>
    </div>
    <p class="hv-visually-hidden" tabindex="-1" data-hv-save-settled></p>
    <dialog id="bar-discard" class="hv-dialog" data-hv-dialog="dialog" data-hv-unsaved>
      <button id="keep" data-hv-close="cancel" autofocus>Keep editing</button>
      <button id="yes" data-hv-close="confirm">Discard</button>
    </dialog>
  </div>`;

const parts = () => ({
  region: document.querySelector<HTMLElement>(".hv-save-bar")!,
  status: document.querySelector<HTMLElement>("[data-hv-save-status]")!,
  said: document.querySelector<HTMLElement>("[data-hv-save-said]")!,
  discard: document.querySelector<HTMLButtonElement>("[data-hv-discard]")!,
  save: document.querySelector<HTMLButtonElement>("[data-hv-save]")!,
});

/** Wraps `el` the way `transition:persist` renders. */
const persist = (el: HTMLElement) => {
  const wrap = document.createElement("div");
  wrap.dataset["astroTransitionPersist"] = el.id;
  el.before(wrap);
  wrap.append(el);
};

const form = (options: Parameters<typeof bar>[0] = {}) => {
  document.body.innerHTML = `<form id="f"><input id="name" name="name" value="alpha"><input id="on" type="checkbox" name="on">${bar(options)}</form>`;
  const f = $<HTMLFormElement>("f");
  f.addEventListener("submit", (event) => event.preventDefault());
  return f;
};

describe("save bars", () => {
  test("show while the form differs from its saved values, and say so once", () => {
    form();
    bind(saveBars());
    const { region, status, said, discard } = parts();
    expect(region.hidden).toBe(true);
    type($("name"), "alphabet");
    expect(region.hidden).toBe(false);
    expect(status.textContent).toBe("Unsaved changes");
    expect(said.textContent).toBe("Unsaved changes");
    expect(discard.hidden).toBe(false);
    expect(unsavedBars()).toEqual([$("bar")]);
    expect(document.documentElement.style.getPropertyValue("--hv-save-bar-h")).toBe("0px");
    type($("name"), "alpha");
    expect(region.hidden).toBe(true);
    expect(said.textContent).toBe("");
    expect(unsavedBars()).toEqual([]);
    expect(document.documentElement.style.getPropertyValue("--hv-save-bar-h")).toBe("");
  });

  test("a checkbox counts through change", () => {
    form();
    bind(saveBars());
    const box = $<HTMLInputElement>("on");
    box.checked = true;
    box.dispatchEvent(new Event("change", { bubbles: true }));
    expect(parts().region.hidden).toBe(false);
  });

  test("Discard puts the saved values back, fires hv-discard, and leaves focus at the bar's place", () => {
    form();
    bind(saveBars());
    const heard = vi.fn();
    document.addEventListener("hv-discard", heard);
    type($("name"), "beta");
    parts().discard.focus();
    parts().discard.click();
    expect($<HTMLInputElement>("name").value).toBe("alpha");
    expect(parts().region.hidden).toBe(true);
    expect(heard).toHaveBeenCalledTimes(1);
    expect(document.activeElement).toBe(document.querySelector("[data-hv-save-settled]"));
    document.removeEventListener("hv-discard", heard);
  });

  test("saving holds Save and Discard; saved hides it, toasts, settles focus, and becomes what Discard goes back to", () => {
    const f = form();
    bind(saveBars());
    const submitted = vi.fn();
    f.addEventListener("submit", submitted);
    type($("name"), "beta");
    const { save, discard, region } = parts();
    save.focus();
    save.click();
    expect(submitted).toHaveBeenCalledTimes(1);
    setSaveState(f, { status: "saving" });
    expect(save.getAttribute("aria-busy")).toBe("true");
    expect(save.type).toBe("button");
    expect(save.querySelector(".hv-spinner")).not.toBeNull();
    expect(discard.disabled).toBe(true);
    type($("name"), "betamax");
    expect(region.hidden).toBe(false);
    save.focus();
    setSaveState(f, { status: "saved" });
    expect(region.hidden).toBe(true);
    expect(save.type).toBe("submit");
    expect(save.hasAttribute("aria-busy")).toBe(false);
    expect(save.querySelector(".hv-spinner")).toBeNull();
    expect(toasts().map((t) => [t.text, t.tone])).toEqual([["Saved", "done"]]);
    expect(document.activeElement).toBe(document.querySelector("[data-hv-save-settled]"));
    type($("name"), "gamma");
    parts().discard.click();
    expect($<HTMLInputElement>("name").value).toBe("betamax");
  });

  test("a failed save stays, says it, and toasts the reason", () => {
    const f = form();
    bind(saveBars());
    type($("name"), "beta");
    setSaveState(f, { status: "saving" });
    setSaveState(f, { status: "failed", error: "The name is taken." });
    const { region, status, save, discard } = parts();
    expect(region.hidden).toBe(false);
    expect(status.textContent).toBe("Not saved");
    expect(save.disabled).toBe(false);
    expect(discard.disabled).toBe(false);
    expect(toasts().map((t) => [t.text, t.tone])).toEqual([["The name is taken.", "error"]]);
    expect(unsavedBars()).toHaveLength(1);
  });

  test("a problem holds Save back, keeps it reachable, and says why", () => {
    const f = form();
    bind(saveBars());
    const submitted = vi.fn();
    f.addEventListener("submit", submitted);
    type($("name"), "");
    setSaveState(f, { status: "dirty", problem: "A name is required." });
    const { status, save, said } = parts();
    expect(status.querySelector(".hv-danger-text")?.textContent).toBe("A name is required.");
    expect(said.textContent).toBe("A name is required.");
    expect(save.disabled).toBe(false);
    expect(save.getAttribute("aria-disabled")).toBe("true");
    expect(save.getAttribute("aria-describedby")).toBe(status.id);
    expect(status.id).not.toBe("");
    save.click();
    expect(submitted).not.toHaveBeenCalled();
    setSaveState(f, { status: "dirty" });
    expect(save.hasAttribute("aria-disabled")).toBe(false);
    expect(save.hasAttribute("aria-describedby")).toBe(false);
    save.click();
    expect(submitted).toHaveBeenCalledTimes(1);
  });

  test("a new form's bar shows from the start without Discard, and a quiet one doesn't toast", () => {
    const f = form({ attrs: "data-new data-quiet", shown: true });
    bind(saveBars());
    setSaveState(f, { status: "clean" });
    const { region, status, discard } = parts();
    expect(region.hidden).toBe(false);
    expect(status.textContent).toBe("Not saved yet");
    expect(discard.hidden).toBe(true);
    expect(unsavedBars()).toEqual([]);
    type($("name"), "beta");
    expect(discard.hidden).toBe(false);
    setSaveState(f, { status: "saving" });
    setSaveState(f, { status: "saved" });
    expect(region.hidden).toBe(true);
    expect($("bar").hasAttribute("data-new")).toBe(false);
    expect(toasts()).toEqual([]);
  });

  test("a bar outside its form names it, and a form rendered later is counted from its first focus", () => {
    bind(saveBars());
    document.body.innerHTML = `<form id="f"><input id="name" name="name" value="alpha"></form>${bar({ attrs: 'data-hv-form="f"' })}`;
    $("name").dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
    type($("name"), "beta");
    expect(parts().region.hidden).toBe(false);
    parts().discard.click();
    expect($<HTMLInputElement>("name").value).toBe("alpha");
  });

  test("without a form, the page says when there are changes, and Save and Discard fire events", () => {
    document.body.innerHTML = bar();
    bind(saveBars());
    const target = $("bar");
    const saves = vi.fn();
    const discards = vi.fn();
    target.addEventListener("hv-save", saves);
    target.addEventListener("hv-discard", discards);
    setSaveState(target, { status: "dirty" });
    expect(parts().region.hidden).toBe(false);
    parts().save.click();
    expect(saves).toHaveBeenCalledTimes(1);
    expect(parts().save.type).toBe("submit");
    setSaveState(target, { status: "saving" });
    parts().save.click();
    expect(saves).toHaveBeenCalledTimes(1);
    setSaveState(target, { status: "failed", error: "Offline." });
    parts().discard.click();
    expect(discards).toHaveBeenCalledTimes(1);
    expect(parts().region.hidden).toBe(true);
  });
});

describe("unsaved guard", () => {
  beforeEach(() => {
    form();
    document.body.insertAdjacentHTML(
      "beforeend",
      `<a id="away" href="/elsewhere/">Away</a><a id="here" href="#top">Top</a><a id="blank" href="/x/" target="_blank">New tab</a><a id="file" href="/x.zip" download>File</a><a id="off" href="/off/" aria-disabled="true">Off</a><a id="opens" href="/help/" data-hv-open="help">Help</a>`,
    );
    bind(saveBars());
    bind(dialogs());
    bind(unsavedGuard());
  });
  const seen: boolean[] = [];
  const record = (event: Event) => {
    if (!(event.target as Element).closest("a")) return;
    seen.push(event.defaultPrevented);
    event.preventDefault();
  };
  beforeEach(() => {
    seen.length = 0;
    document.addEventListener("click", record);
  });
  afterEach(() => document.removeEventListener("click", record));

  test("lets every link through while nothing is unsaved", async () => {
    $("away").click();
    expect(seen).toEqual([false]);
    expect(await confirmDiscard()).toBe(true);
  });

  test("holds a link out until the changes are discarded, then follows it", async () => {
    type($("name"), "beta");
    $("away").click();
    expect(seen).toEqual([true]);
    const dialog = $<HTMLDialogElement>("bar-discard");
    expect(dialog.open).toBe(true);
    $("keep").click();
    await flush();
    expect(seen).toEqual([true]);
    expect($<HTMLInputElement>("name").value).toBe("beta");
    $("away").click();
    $("yes").click();
    await flush();
    expect(seen).toEqual([true, true, false]);
    expect($<HTMLInputElement>("name").value).toBe("alpha");
    expect(unsavedBars()).toEqual([]);
  });

  test("asked again before the last answer's close arrives, it waits for that answer, then asks anew", async () => {
    type($("name"), "beta");
    const first = confirmDiscard();
    const dialog = $<HTMLDialogElement>("bar-discard");
    dialog.returnValue = "cancel";
    dialog.removeAttribute("open");
    const second = confirmDiscard();
    expect(dialog.open).toBe(false);
    dialog.dispatchEvent(new Event("close"));
    expect(await first).toBe(false);
    await flush();
    expect(dialog.open).toBe(true);
    $("yes").click();
    expect(await second).toBe(true);
  });

  test("a yes with nothing focused leaves focus at the bar's place", async () => {
    type($("name"), "beta");
    $<HTMLInputElement>("name").blur();
    const answer = confirmDiscard();
    $("yes").click();
    expect(await answer).toBe(true);
    expect(document.activeElement).toBe(document.querySelector("[data-hv-save-settled]"));
  });

  test("a yes still focused in the closed question, with nothing focused before it, leaves focus at the bar's place", async () => {
    type($("name"), "beta");
    $<HTMLInputElement>("name").blur();
    const body = vi.spyOn(document.body, "focus").mockImplementation(() => {});
    const answer = confirmDiscard();
    $("yes").focus();
    $("yes").click();
    expect(await answer).toBe(true);
    expect(document.activeElement).toBe(document.querySelector("[data-hv-save-settled]"));
    body.mockRestore();
  });

  test("leaves alone links that don't leave the page, and modified clicks", () => {
    type($("name"), "beta");
    for (const id of ["here", "blank", "file", "off", "opens"]) $(id).click();
    $("away").dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, metaKey: true }));
    expect(seen).toEqual([false, false, false, false, false, false]);
    expect($<HTMLDialogElement>("bar-discard").open).toBe(false);
  });

  test("the browser asks before the tab closes only while changes are unsaved", () => {
    const unload = () => {
      const event = new Event("beforeunload", { cancelable: true });
      window.dispatchEvent(event);
      return event.defaultPrevented;
    };
    expect(unload()).toBe(false);
    type($("name"), "beta");
    expect(unload()).toBe(true);
  });

  test("a form submitted natively leaves without the browser asking", () => {
    document.body.innerHTML = `<form id="g"><input id="field" name="field" value="a">${bar()}</form>`;
    const g = $<HTMLFormElement>("g");
    type($<HTMLInputElement>("field"), "b");
    g.dispatchEvent(new SubmitEvent("submit", { bubbles: true, cancelable: true }));
    const event = new Event("beforeunload", { cancelable: true });
    window.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(false);
  });

  test("holds a ClientRouter navigation until the answer, and lets its own form's save through", async () => {
    const prepare = (fields: { navigationType: string; sourceElement?: Element }) => {
      const loader = vi.fn(async () => {});
      const event = Object.assign(new Event("astro:before-preparation"), fields, { loader });
      document.dispatchEvent(event);
      return { event, loader };
    };
    type($("name"), "beta");
    const kept = prepare({ navigationType: "push", sourceElement: $("away") });
    let settled = false;
    void kept.event.loader().then(() => (settled = true));
    $("keep").click();
    await flush();
    expect(kept.loader).not.toHaveBeenCalled();
    expect(settled).toBe(false);

    const left = prepare({ navigationType: "push" });
    const done = left.event.loader();
    $("yes").click();
    await done;
    expect(left.loader).toHaveBeenCalledTimes(1);

    type($("name"), "gamma");
    const saving = prepare({ navigationType: "push", sourceElement: $("f") });
    const back = prepare({ navigationType: "traverse" });
    expect(saving.event.loader).toBe(saving.loader);
    expect(back.event.loader).toBe(back.loader);
  });
});

describe("unsaved guard, with paths a bar keeps", () => {
  beforeEach(() => {
    form({ attrs: 'data-hv-keep="/lexicons/abc/* /settings"' });
    document.body.insertAdjacentHTML("beforeend", '<a id="tab" href="/lexicons/abc/fields">Fields</a><a id="away" href="/lexicons/abcd">Away</a>');
    bind(saveBars());
    bind(dialogs());
    bind(unsavedGuard());
    type($("name"), "beta");
  });

  test("moves to a kept path without asking, and keeps the changes", async () => {
    for (const to of ["/lexicons/abc", "/lexicons/abc/", "/lexicons/abc/fields/1?x=1#y", "/settings/", "/settings?tab=2", new URL("/settings", location.href)]) {
      expect(await confirmDiscard(document, to)).toBe(true);
      expect($<HTMLDialogElement>("bar-discard").open).toBe(false);
    }
    expect($<HTMLInputElement>("name").value).toBe("beta");
    expect(unsavedBars()).toHaveLength(1);
  });

  test("still asks before anywhere else, and without a destination", async () => {
    for (const to of ["/lexicons/abcd", "/lexicons", "/settings/more", "https://elsewhere.example/settings", undefined]) {
      const answer = confirmDiscard(document, to);
      expect($<HTMLDialogElement>("bar-discard").open).toBe(true);
      $("keep").click();
      expect(await answer).toBe(false);
      await flush();
    }
    expect(unsavedBars()).toHaveLength(1);
  });

  test("reads a keep path with doubled slashes as a path, not as another host", async () => {
    $("bar").dataset["hvKeep"] = "//lexicons/*";
    expect(await confirmDiscard(document, "/lexicons/abc")).toBe(true);
    const answer = confirmDiscard(document, "/other/");
    expect($<HTMLDialogElement>("bar-discard").open).toBe(true);
    $("keep").click();
    expect(await answer).toBe(false);
  });

  test("lets a link to a kept path through, and holds one out", () => {
    const seen: boolean[] = [];
    const record = (event: Event) => {
      seen.push(event.defaultPrevented);
      event.preventDefault();
    };
    document.addEventListener("click", record);
    $("tab").click();
    $("away").click();
    document.removeEventListener("click", record);
    expect(seen).toEqual([false, true]);
    expect($<HTMLDialogElement>("bar-discard").open).toBe(true);
  });

  const prepare = (to: URL) => {
    const loader = vi.fn(async () => {});
    const event = Object.assign(new Event("astro:before-preparation"), { navigationType: "push", to, loader });
    document.dispatchEvent(event);
    return { event, loader };
  };

  test("lets a ClientRouter navigation to a kept path through when the form persists", () => {
    persist($("f"));
    const tab = prepare(new URL("/lexicons/abc/fields", location.href));
    expect(tab.event.loader).toBe(tab.loader);
    const away = prepare(new URL("/lexicons/abcd", location.href));
    expect(away.event.loader).not.toBe(away.loader);
  });

  test("asks before a ClientRouter navigation to a kept path when the form doesn't persist", async () => {
    const tab = prepare(new URL("/lexicons/abc/fields", location.href));
    expect(tab.event.loader).not.toBe(tab.loader);
    const done = tab.event.loader();
    expect($<HTMLDialogElement>("bar-discard").open).toBe(true);
    $("yes").click();
    await done;
    expect(tab.loader).toHaveBeenCalledTimes(1);
    expect(unsavedBars()).toEqual([]);
  });

  test("lets a ClientRouter navigation to a kept path through when the page keeps the draft itself", () => {
    $("bar").toggleAttribute("data-hv-keep-draft", true);
    const tab = prepare(new URL("/lexicons/abc/fields", location.href));
    expect(tab.event.loader).toBe(tab.loader);
    const away = prepare(new URL("/lexicons/abcd", location.href));
    expect(away.event.loader).not.toBe(away.loader);
  });

  test("asks when the form persists but a bar outside it doesn't", () => {
    const bar = $("bar");
    bar.dataset["hvForm"] = "f";
    document.body.append(bar);
    persist($("f"));
    const tab = prepare(new URL("/lexicons/abc/fields", location.href));
    expect(tab.event.loader).not.toBe(tab.loader);
  });

  test("with another unsaved bar that doesn't keep the path, asks for that one and discards only its changes", async () => {
    document.body.insertAdjacentHTML("beforeend", `<form id="g"><input id="other" name="other" value="x">${bar().replaceAll('id="', 'id="g-')}</form>`);
    bind(saveBars());
    type($("other"), "y");
    const answer = confirmDiscard(document, "/settings");
    expect($<HTMLDialogElement>("bar-discard").open).toBe(false);
    expect($<HTMLDialogElement>("g-bar-discard").open).toBe(true);
    $("g-yes").click();
    expect(await answer).toBe(true);
    expect($<HTMLInputElement>("other").value).toBe("x");
    expect($<HTMLInputElement>("name").value).toBe("beta");
    expect(unsavedBars()).toEqual([$("bar")]);
  });
});

describe("unsaved guard, with paths set from script", () => {
  beforeEach(() => {
    form();
    bind(saveBars());
    bind(dialogs());
    bind(unsavedGuard());
    type($("name"), "beta");
  });

  test("reads the paths at each move, so ones set after binding hold, and none asks again", async () => {
    setKeep($("bar"), ["/projects/p1/lexicons/com.example.thing/*"]);
    expect($("bar").dataset["hvKeep"]).toBe("/projects/p1/lexicons/com.example.thing/*");
    expect(await confirmDiscard(document, "/projects/p1/lexicons/com.example.thing/json")).toBe(true);
    expect($<HTMLDialogElement>("bar-discard").open).toBe(false);
    setKeep($("bar"), []);
    expect($("bar").hasAttribute("data-hv-keep")).toBe(false);
    const answer = confirmDiscard(document, "/projects/p1/lexicons/com.example.thing/json");
    expect($<HTMLDialogElement>("bar-discard").open).toBe(true);
    $("keep").click();
    expect(await answer).toBe(false);
  });

  test("takes a bar's form, and encodes a space so the path stays whole", async () => {
    setKeep($<HTMLFormElement>("f"), ["/a b/*"]);
    expect($("bar").dataset["hvKeep"]).toBe("/a%20b/*");
    expect(await confirmDiscard(document, "/a%20b/x")).toBe(true);
    const answer = confirmDiscard(document, "/a");
    expect($<HTMLDialogElement>("bar-discard").open).toBe(true);
    $("keep").click();
    expect(await answer).toBe(false);
  });
});

describe("guardHistory", () => {
  const pop = (index: number, url = `/p${index}/`) => {
    history.replaceState({ index }, "", url);
    const event = new PopStateEvent("popstate", { state: { index } });
    window.dispatchEvent(event);
  };

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    history.replaceState({ index: 3 }, "", "/p3/");
    bind(guardHistory());
    form();
    bind(saveBars());
    bind(dialogs());
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  test("lets Back through to a path the unsaved bar keeps, and holds the next one out", () => {
    const go = vi.spyOn(history, "go").mockImplementation(() => {});
    const router = vi.fn();
    addEventListener("popstate", router);
    persist($("f"));
    $("bar").dataset["hvKeep"] = "/p2";
    type($("name"), "beta");
    pop(2);
    expect(router).toHaveBeenCalledTimes(1);
    expect(go).not.toHaveBeenCalled();
    expect($<HTMLDialogElement>("bar-discard").open).toBe(false);
    pop(1);
    expect(router).toHaveBeenCalledTimes(1);
    expect(go).toHaveBeenLastCalledWith(1);
    expect($<HTMLDialogElement>("bar-discard").open).toBe(true);
    removeEventListener("popstate", router);
  });

  test("lets Back through to a kept path when the page keeps the draft itself", () => {
    const go = vi.spyOn(history, "go").mockImplementation(() => {});
    $("bar").dataset["hvKeep"] = "/p2";
    $("bar").toggleAttribute("data-hv-keep-draft", true);
    type($("name"), "beta");
    pop(2);
    expect(go).not.toHaveBeenCalled();
    expect($<HTMLDialogElement>("bar-discard").open).toBe(false);
  });

  test("holds Back to a path the bar keeps when its form doesn't persist", () => {
    const go = vi.spyOn(history, "go").mockImplementation(() => {});
    $("bar").dataset["hvKeep"] = "/p2";
    type($("name"), "beta");
    pop(2);
    expect(go).toHaveBeenLastCalledWith(1);
    expect($<HTMLDialogElement>("bar-discard").open).toBe(true);
  });

  test("redoes a Back pressed twice over the question only once", async () => {
    const go = vi.spyOn(history, "go").mockImplementation(() => {});
    type($("name"), "beta");
    pop(2);
    pop(3);
    pop(2);
    pop(3);
    expect($<HTMLDialogElement>("bar-discard").open).toBe(true);
    go.mockClear();
    $("yes").click();
    await flush();
    expect(go.mock.calls).toEqual([[-1]]);
  });

  test("undoes Back over unsaved changes ahead of the router, and redoes it once they're discarded", async () => {
    const go = vi.spyOn(history, "go").mockImplementation(() => {});
    const router = vi.fn();
    addEventListener("popstate", router);
    type($("name"), "beta");
    pop(2);
    expect(router).not.toHaveBeenCalled();
    expect(go).toHaveBeenLastCalledWith(1);
    expect($<HTMLDialogElement>("bar-discard").open).toBe(true);
    pop(3);
    expect(router).not.toHaveBeenCalled();
    $("yes").click();
    await flush();
    expect(go).toHaveBeenLastCalledWith(-1);
    pop(2);
    expect(router).toHaveBeenCalledTimes(1);
    removeEventListener("popstate", router);
  });

  test("Keep editing stays put, and moves pass while nothing is unsaved", async () => {
    const go = vi.spyOn(history, "go").mockImplementation(() => {});
    const router = vi.fn();
    addEventListener("popstate", router);
    type($("name"), "beta");
    pop(4);
    expect(go).toHaveBeenLastCalledWith(-1);
    pop(3);
    $("keep").click();
    await flush();
    expect(go).toHaveBeenCalledTimes(1);
    type($("name"), "alpha");
    pop(2);
    expect(router).toHaveBeenCalledTimes(1);
    removeEventListener("popstate", router);
  });

  test("lets moves to and from the page's own anchors through, and counts them", () => {
    const go = vi.spyOn(history, "go").mockImplementation(() => {});
    const router = vi.fn();
    addEventListener("popstate", router);
    type($("name"), "beta");
    pop(4, "/p3/#section");
    pop(3, "/p3/");
    pop(4, "/p3/#section");
    expect(router).toHaveBeenCalledTimes(3);
    expect(go).not.toHaveBeenCalled();
    expect($<HTMLDialogElement>("bar-discard").open).toBe(false);
    pop(2);
    expect(go).toHaveBeenLastCalledWith(2);
    expect(router).toHaveBeenCalledTimes(3);
    removeEventListener("popstate", router);
  });

  test("steps back again when a second move lands before the undo", () => {
    const go = vi.spyOn(history, "go").mockImplementation(() => {});
    type($("name"), "beta");
    pop(2);
    pop(1);
    vi.advanceTimersByTime(50);
    expect(go).toHaveBeenLastCalledWith(2);
  });
});

describe("list inputs", () => {
  const list = (items: string[], attrs = "") => {
    const rows = [...items, ""]
      .map(
        (value, i, all) =>
          `<li class="hv-list-input-row"><input class="hv-input" type="text" ${value ? 'name="uris"' : ""} value="${value}" aria-label="URI ${i + 1}" ${i === all.length - 1 ? 'placeholder="https://"' : ""}><button type="button" data-hv-list-remove aria-label="Remove ${value}" ${value ? "" : "hidden"}>x</button></li>`,
      )
      .join("");
    return `<fieldset id="list" class="hv-list-input" data-hv-list-input data-name="uris" data-item-label="URI" data-placeholder="https://" ${attrs}>
      <legend>URIs</legend><ul class="hv-list-input-rows">${rows}</ul>
      <template data-hv-list-input-row><li class="hv-list-input-row"><input class="hv-input" type="text"><button type="button" data-hv-list-remove hidden>x</button></li></template>
    </fieldset>`;
  };
  const inputs = () => [...document.querySelectorAll<HTMLInputElement>("#list input")];
  const values = () => inputs().map((input) => input.value);
  const paste = (input: HTMLInputElement, text: string) => {
    const event = new Event("paste", { bubbles: true, cancelable: true }) as ClipboardEvent;
    Object.defineProperty(event, "clipboardData", { value: { getData: () => text } });
    input.dispatchEvent(event);
    return event;
  };

  test("typing in the last row opens another; only rows with something are named", () => {
    document.body.innerHTML = list(["a.test"]);
    bind(listInputs());
    type(inputs()[1]!, "b.test");
    expect(values()).toEqual(["a.test", "b.test", ""]);
    expect(inputs().map((i) => i.name)).toEqual(["uris", "uris", ""]);
    expect(inputs().map((i) => i.getAttribute("aria-label"))).toEqual(["URI 1", "URI 2", "URI 3"]);
    expect(inputs().map((i) => i.placeholder)).toEqual(["", "", "https://"]);
    const remove = inputs()[1]!.nextElementSibling as HTMLElement;
    expect(remove.hidden).toBe(false);
    expect(remove.getAttribute("aria-label")).toBe("Remove b.test");
    type(inputs()[0]!, "");
    expect(values()).toEqual(["", "b.test", ""]);
    expect(listItems($("list"))).toEqual(["b.test"]);
  });

  test("× removes a row, focuses the one in its place, and the list fires input", () => {
    document.body.innerHTML = list(["a.test", "b.test"]);
    bind(listInputs());
    const heard = vi.fn();
    $("list").addEventListener("input", heard);
    (inputs()[0]!.nextElementSibling as HTMLElement).click();
    expect(values()).toEqual(["b.test", ""]);
    expect(document.activeElement).toBe(inputs()[0]);
    expect(heard).toHaveBeenCalledTimes(1);
    expect(inputs()[0]!.getAttribute("aria-label")).toBe("URI 1");
  });

  test("Backspace in an empty row goes back to the one above, taking the row with it unless it's the last", () => {
    document.body.innerHTML = list(["a.test", "b.test"]);
    bind(listInputs());
    type(inputs()[1]!, "");
    expect(key(inputs()[1]!, "Backspace").defaultPrevented).toBe(true);
    expect(values()).toEqual(["a.test", ""]);
    expect(document.activeElement).toBe(inputs()[0]);
    key(inputs()[1]!, "Backspace");
    expect(values()).toEqual(["a.test", ""]);
    expect(document.activeElement).toBe(inputs()[0]);
    expect(key(inputs()[0]!, "Backspace").defaultPrevented).toBe(false);
  });

  test("pasting a list adds each item as a row; one item pastes as typed", () => {
    document.body.innerHTML = list(["a.test"], 'data-split="newline comma"');
    bind(listInputs());
    expect(paste(inputs()[1]!, "b.test, c.test\nd e.test").defaultPrevented).toBe(true);
    expect(values()).toEqual(["a.test", "b.test", "c.test", "d e.test", ""]);
    expect(document.activeElement).toBe(inputs()[4]);
    expect(paste(inputs()[4]!, "f.test").defaultPrevented).toBe(false);
    expect(splitItems(" a b,c\r\nd ")).toEqual(["a", "b", "c", "d"]);
    expect(splitItems("a b", [])).toEqual(["a b"]);
  });

  test("a save bar counts its rows, and Discard puts them back; once saved, those are what come back", () => {
    document.body.innerHTML = `<form id="f">${list(["a.test", "b.test"])}${bar()}</form>`;
    const f = $<HTMLFormElement>("f");
    bind(listInputs());
    bind(saveBars());
    (inputs()[0]!.nextElementSibling as HTMLElement).click();
    expect(parts().region.hidden).toBe(false);
    parts().discard.click();
    expect(values()).toEqual(["a.test", "b.test", ""]);
    expect(parts().region.hidden).toBe(true);
    type(inputs()[2]!, "c.test");
    setSaveState(f, { status: "saved" });
    (inputs()[0]!.nextElementSibling as HTMLElement).click();
    parts().discard.click();
    expect(values()).toEqual(["a.test", "b.test", "c.test", ""]);
    expect([...new FormData(f).getAll("uris")]).toEqual(["a.test", "b.test", "c.test"]);
  });
});

describe("typeahead", () => {
  type Person = { handle: string; name?: string };
  const people: Person[] = [{ handle: "alice.test", name: "Alice" }, { handle: "alex.test" }, { handle: "bob.test", name: "Bob" }];
  const render = () => {
    document.body.innerHTML = `
      <div id="ta" class="hv-field hv-typeahead" data-hv-typeahead>
        <label for="who" class="hv-field-label">Who</label>
        <div class="hv-typeahead-box">
          <input id="who" class="hv-input" role="combobox" aria-expanded="false" aria-controls="who-list" aria-autocomplete="list">
          <ul id="who-list" role="listbox" class="hv-typeahead-list" hidden></ul>
        </div>
        <p class="hv-visually-hidden" role="status" aria-live="polite" data-hv-typeahead-count></p>
        <template data-hv-typeahead-option>
          <li role="option" class="hv-typeahead-option" aria-selected="false"><span class="hv-typeahead-label" data-hv-slot="label"></span><span class="hv-typeahead-detail" data-hv-slot="detail"></span></li>
        </template>
      </div>`;
    return { input: $<HTMLInputElement>("who"), list: $("who-list"), count: document.querySelector("[data-hv-typeahead-count]")! };
  };
  const options = () => [...document.querySelectorAll<HTMLElement>("[role=option]")];
  const start = (overrides: Partial<Parameters<typeof typeahead<Person>>[1]> = {}) => {
    const parts = render();
    const suggest = vi.fn((query: string) => people.filter((p) => p.handle.startsWith(query)));
    const onPick = vi.fn();
    bind(typeahead<Person>($("ta"), { suggest, describe: (p) => ({ label: p.handle, detail: p.name }), onPick, ...overrides }));
    return { ...parts, suggest, onPick };
  };

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  test("asks after a pause and lists what comes back, with its count said", async () => {
    const { input, list, count, suggest } = start();
    type(input, "al");
    expect(suggest).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(TYPEAHEAD_DELAY);
    expect(suggest).toHaveBeenCalledWith("al", expect.any(AbortSignal));
    expect(list.hidden).toBe(false);
    expect(input.getAttribute("aria-expanded")).toBe("true");
    expect(options().map((o) => o.textContent)).toEqual(["alice.testAlice", "alex.test"]);
    expect(options()[1]!.querySelector(".hv-typeahead-detail")).toBeNull();
    expect(count.textContent).toBe("2 suggestions");
  });

  test("arrow keys move and wrap; Enter picks, fills the field and hands back the item", async () => {
    const { input, list, onPick } = start();
    type(input, "al");
    await vi.advanceTimersByTimeAsync(TYPEAHEAD_DELAY);
    const typed = vi.fn();
    input.addEventListener("input", typed);
    key(input, "ArrowDown");
    expect(input.getAttribute("aria-activedescendant")).toBe("who-list-0");
    key(input, "ArrowDown");
    key(input, "ArrowDown");
    expect(input.getAttribute("aria-activedescendant")).toBe("who-list-0");
    key(input, "ArrowUp");
    expect(options().map((o) => o.getAttribute("aria-selected"))).toEqual(["false", "true"]);
    const composing = new KeyboardEvent("keydown", { key: "Enter", isComposing: true, bubbles: true, cancelable: true });
    input.dispatchEvent(composing);
    expect(composing.defaultPrevented).toBe(false);
    const committing = new KeyboardEvent("keydown", { key: "Enter", keyCode: 229, bubbles: true, cancelable: true });
    input.dispatchEvent(committing);
    expect(committing.defaultPrevented).toBe(false);
    expect(onPick).not.toHaveBeenCalled();
    expect(key(input, "Enter").defaultPrevented).toBe(true);
    expect(input.value).toBe("alex.test");
    expect(onPick).toHaveBeenCalledWith(people[1]);
    expect(typed).toHaveBeenCalledTimes(1);
    expect(list.hidden).toBe(true);
    expect(input.hasAttribute("aria-activedescendant")).toBe(false);
    await vi.advanceTimersByTimeAsync(TYPEAHEAD_DELAY);
    expect(list.hidden).toBe(true);
  });

  test("Escape closes the list without reaching anything around it; Tab and blur close it too", async () => {
    const { input, list } = start();
    const outer = vi.fn();
    document.addEventListener("keydown", outer);
    for (const close of [() => key(input, "Escape"), () => key(input, "Tab"), () => input.dispatchEvent(new FocusEvent("blur"))]) {
      type(input, "a");
      await vi.advanceTimersByTimeAsync(TYPEAHEAD_DELAY);
      expect(list.hidden).toBe(false);
      close();
      expect(list.hidden).toBe(true);
    }
    expect(outer).toHaveBeenCalledTimes(1);
    expect(key(input, "Escape").defaultPrevented).toBe(false);
    document.removeEventListener("keydown", outer);
  });

  test("a click picks, and the press keeps focus in the field", async () => {
    const { input, onPick } = start({ value: (p) => `@${p.handle}` });
    type(input, "b");
    await vi.advanceTimersByTimeAsync(TYPEAHEAD_DELAY);
    const option = options()[0]!;
    const press = new MouseEvent("mousedown", { bubbles: true, cancelable: true });
    option.dispatchEvent(press);
    expect(press.defaultPrevented).toBe(true);
    option.click();
    expect(input.value).toBe("@bob.test");
    expect(onPick).toHaveBeenCalledWith(people[2]);
  });

  test("a newer keystroke drops the older answer; too short or a failed ask shows nothing", async () => {
    const pending: ((found: Person[]) => void)[] = [];
    const signals: AbortSignal[] = [];
    const { input, list } = start({
      minLength: 2,
      suggest: (_query, signal) => {
        signals.push(signal);
        return new Promise<Person[]>((resolve) => pending.push(resolve));
      },
    });
    type(input, "a");
    await vi.advanceTimersByTimeAsync(TYPEAHEAD_DELAY);
    expect(signals).toHaveLength(0);
    type(input, "al");
    await vi.advanceTimersByTimeAsync(TYPEAHEAD_DELAY);
    type(input, "ali");
    expect(signals[0]!.aborted).toBe(true);
    pending[0]!(people);
    await vi.advanceTimersByTimeAsync(0);
    expect(list.hidden).toBe(true);
    await vi.advanceTimersByTimeAsync(TYPEAHEAD_DELAY);
    pending[1]!([people[0]!]);
    await vi.advanceTimersByTimeAsync(0);
    expect(options()).toHaveLength(1);

    const failing = start({ suggest: () => Promise.reject(new Error("offline")) });
    type(failing.input, "al");
    await vi.advanceTimersByTimeAsync(TYPEAHEAD_DELAY);
    expect(failing.list.hidden).toBe(true);
  });
});
