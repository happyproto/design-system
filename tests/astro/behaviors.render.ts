// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import "../../src/behaviors/theme-switch-init.js";
import themeInit from "../../src/behaviors/theme-switch-init.js?raw";
import { fill, getTheme, glyph, icon, icons, onPage, onVisible, once, scrollFade, selectTab, setTheme, tabs, themeSwitch, type IconName, type IconRef } from "../../src/behaviors/index.js";

const pageLoad = () => document.dispatchEvent(new Event("astro:page-load"));
const beforeSwap = () => document.dispatchEvent(new Event("astro:before-swap"));

afterEach(() => {
  beforeSwap();
  document.body.replaceChildren();
  localStorage.clear();
  delete document.documentElement.dataset.theme;
});

describe("onPage", () => {
  test("sets up on each page load and cleans up before each swap", () => {
    const cleanup = vi.fn();
    const setup = vi.fn(() => cleanup);
    onPage(setup);
    pageLoad();
    expect(setup).toHaveBeenCalledTimes(1);
    beforeSwap();
    expect(cleanup).toHaveBeenCalledTimes(1);
    pageLoad();
    expect(setup).toHaveBeenCalledTimes(2);
  });

  test("runs a setup registered twice once", () => {
    const setup = vi.fn();
    onPage(setup);
    onPage(setup);
    pageLoad();
    expect(setup).toHaveBeenCalledTimes(1);
  });

  test("runs a setup registered after the page loaded straight away", () => {
    pageLoad();
    const setup = vi.fn();
    onPage(setup);
    expect(setup).toHaveBeenCalledTimes(1);
  });

  test("keeps going when a setup or a cleanup throws", () => {
    const reportError = vi.fn();
    vi.stubGlobal("reportError", reportError);
    const cleanup = vi.fn();
    const failing = vi.fn().mockImplementationOnce(() => {
      throw new Error("cleanup");
    });
    onPage(
      vi.fn().mockImplementationOnce(() => {
        throw new Error("setup");
      }),
    );
    onPage(() => failing);
    onPage(() => cleanup);
    pageLoad();
    beforeSwap();
    expect(cleanup).toHaveBeenCalledTimes(1);
    expect(reportError.mock.calls.map(([error]) => (error as Error).message)).toEqual(["setup", "cleanup"]);
    vi.unstubAllGlobals();
  });
});

describe("onPage before the page has parsed", () => {
  const PAGES = Symbol.for("happyui:pages");
  const host = globalThis as unknown as Record<symbol, unknown>;
  let saved: unknown;

  beforeEach(() => {
    saved = host[PAGES];
    delete host[PAGES];
    vi.spyOn(document, "readyState", "get").mockReturnValue("loading");
  });
  afterEach(() => {
    vi.restoreAllMocks();
    host[PAGES] = saved;
  });

  test("sets up once the HTML has parsed, without a router", () => {
    const setup = vi.fn();
    onPage(setup);
    expect(setup).not.toHaveBeenCalled();
    document.dispatchEvent(new Event("DOMContentLoaded"));
    expect(setup).toHaveBeenCalledTimes(1);
  });

  test("doesn't wait for the router's first page-load, and doesn't run again on it", () => {
    const setup = vi.fn();
    onPage(setup);
    document.dispatchEvent(new Event("DOMContentLoaded"));
    pageLoad();
    expect(setup).toHaveBeenCalledTimes(1);
    beforeSwap();
    pageLoad();
    expect(setup).toHaveBeenCalledTimes(2);
  });
});

describe("onVisible", () => {
  const observers: { callback: IntersectionObserverCallback; watched: Set<Element>; disconnected: boolean }[] = [];
  const show = (element: Element) => {
    for (const observer of observers) {
      if (!observer.watched.has(element)) continue;
      observer.callback([{ target: element, isIntersecting: true } as IntersectionObserverEntry], {} as IntersectionObserver);
    }
  };

  beforeEach(() => {
    observers.length = 0;
    vi.stubGlobal(
      "IntersectionObserver",
      class {
        state;
        constructor(callback: IntersectionObserverCallback) {
          this.state = { callback, watched: new Set<Element>(), disconnected: false };
          observers.push(this.state);
        }
        observe(element: Element) {
          this.state.watched.add(element);
        }
        unobserve(element: Element) {
          this.state.watched.delete(element);
        }
        disconnect() {
          this.state.watched.clear();
          this.state.disconnected = true;
        }
      },
    );
  });
  afterEach(() => vi.unstubAllGlobals());

  test("sets up each match the first time it comes into view, and cleans up before a swap", () => {
    document.body.innerHTML = `<div class="chart" id="a"></div><div class="chart" id="b"></div>`;
    const cleanup = vi.fn();
    const setup = vi.fn((_: Element) => cleanup);
    onVisible(".chart", setup);
    pageLoad();
    expect(setup).not.toHaveBeenCalled();
    show(document.getElementById("b")!);
    show(document.getElementById("b")!);
    expect(setup.mock.calls.map(([element]) => element.id)).toEqual(["b"]);
    beforeSwap();
    expect(cleanup).toHaveBeenCalledTimes(1);
    expect(observers[0]!.disconnected).toBe(true);
  });

  test("runs a setup registered twice for a selector once", () => {
    document.body.innerHTML = `<div class="once" id="a"></div>`;
    const setup = vi.fn();
    onVisible(".once", setup);
    onVisible(".once", setup);
    pageLoad();
    show(document.getElementById("a")!);
    expect(setup).toHaveBeenCalledTimes(1);
  });

  test("sets up every match at once where there's no IntersectionObserver", () => {
    vi.stubGlobal("IntersectionObserver", undefined);
    document.body.innerHTML = `<div class="now"></div><div class="now"></div>`;
    const setup = vi.fn();
    onVisible(".now", setup);
    pageLoad();
    expect(setup).toHaveBeenCalledTimes(2);
  });
});

test("once binds a root once until its cleanup runs", () => {
  const attach = vi.fn(() => () => {});
  const first = once(document, "test", attach);
  once(document, "test", attach);
  expect(attach).toHaveBeenCalledTimes(1);
  first();
  once(document, "test", attach)();
  expect(attach).toHaveBeenCalledTimes(2);
});

describe("tabs", () => {
  const render = () => {
    document.body.innerHTML = `
      <div class="hv-tabs" data-hv-tabs>
        <ul role="tablist" aria-label="Views">
          <li role="presentation"><button role="tab" id="t1" aria-controls="p1" aria-selected="true" tabindex="0">One</button></li>
          <li role="presentation"><button role="tab" id="t2" aria-controls="p2" aria-selected="false" tabindex="-1">Two</button></li>
          <li role="presentation"><button role="tab" id="t3" aria-controls="p3" aria-selected="false" tabindex="-1" aria-disabled="true">Three</button></li>
        </ul>
        <div role="tabpanel" id="p1" aria-labelledby="t1">1</div>
        <div role="tabpanel" id="p2" aria-labelledby="t2" hidden>2</div>
        <div role="tabpanel" id="p3" aria-labelledby="t3" hidden>3</div>
      </div>`;
    return (id: string) => document.getElementById(id)!;
  };

  test("a click selects a tab and shows only its panel", () => {
    const $ = render();
    const cleanup = tabs();
    $("t2").click();
    expect($("t2").getAttribute("aria-selected")).toBe("true");
    expect($("t1").tabIndex).toBe(-1);
    expect($("p1").hidden).toBe(true);
    expect($("p2").hidden).toBe(false);
    cleanup();
  });

  test("arrow keys skip disabled tabs and wrap", () => {
    const $ = render();
    const cleanup = tabs();
    $("t1").focus();
    $("t1").dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
    expect(document.activeElement).toBe($("t2"));
    $("t2").dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
    expect(document.activeElement).toBe($("t1"));
    $("t1").dispatchEvent(new KeyboardEvent("keydown", { key: "End", bubbles: true }));
    expect($("t2").getAttribute("aria-selected")).toBe("true");
    cleanup();
  });

  test("works on tabs rendered after it was bound, and stops after cleanup", () => {
    const cleanup = tabs();
    const $ = render();
    $("t2").click();
    expect($("p2").hidden).toBe(false);
    cleanup();
    $("t1").click();
    expect($("p1").hidden).toBe(true);
  });

  test("selectTab announces the change", () => {
    const $ = render();
    const heard = vi.fn();
    document.addEventListener("hv-tab-change", heard, { once: true });
    selectTab($("t2"));
    expect(heard).toHaveBeenCalledTimes(1);
  });
});

describe("theme", () => {
  test("setTheme stores and paints a choice, and System clears both", () => {
    setTheme("light", "k");
    expect(localStorage.getItem("k")).toBe("light");
    expect(document.documentElement.dataset.theme).toBe("light");
    setTheme("system", "k");
    expect(localStorage.getItem("k")).toBeNull();
    expect(document.documentElement.dataset.theme).toBeUndefined();
    expect(getTheme("k")).toBe("system");
  });

  test("the switch shows the stored choice and stores a new one", () => {
    localStorage.setItem("k", "dark");
    document.body.innerHTML = `
      <fieldset data-hv-theme-switch data-key="k">
        <input type="radio" name="k" value="system" checked>
        <input type="radio" name="k" value="light">
        <input type="radio" name="k" value="dark">
      </fieldset>`;
    const cleanup = themeSwitch();
    const radio = (value: string) => document.querySelector<HTMLInputElement>(`input[value="${value}"]`)!;
    expect(radio("dark").checked).toBe(true);
    radio("light").click();
    expect(getTheme("k")).toBe("light");
    expect(document.documentElement.dataset.theme).toBe("light");
    cleanup();
  });

  test("its init script checks the stored choice as soon as it runs, and again after a swap", () => {
    const group = `
      <fieldset data-hv-theme-switch data-key="k">
        <input type="radio" name="k" value="system" checked>
        <input type="radio" name="k" value="light">
        <input type="radio" name="k" value="dark">
      </fieldset>`;
    const checked = () => document.querySelector<HTMLInputElement>("input:checked")?.value;
    localStorage.setItem("k", "light");
    document.body.innerHTML = group;
    const listen = vi.spyOn(document, "addEventListener");
    new Function(themeInit)();
    expect(checked()).toBe("light");
    expect(listen).not.toHaveBeenCalled();
    localStorage.setItem("k", "dark");
    document.body.innerHTML = group;
    document.dispatchEvent(new Event("astro:after-swap"));
    expect(checked()).toBe("dark");
    localStorage.setItem("k", "sepia");
    document.dispatchEvent(new Event("astro:after-swap"));
    expect(checked()).toBe("system");
    vi.restoreAllMocks();
  });

  test("two switches on a page stay in step", () => {
    const group = (name: string) => `
      <fieldset data-hv-theme-switch data-key="k">
        <input type="radio" name="${name}" value="system" checked>
        <input type="radio" name="${name}" value="light">
        <input type="radio" name="${name}" value="dark">
      </fieldset>`;
    document.body.innerHTML = group("a") + group("b");
    const cleanup = themeSwitch();
    const radio = (name: string, value: string) => document.querySelector<HTMLInputElement>(`input[name="${name}"][value="${value}"]`)!;
    radio("a", "dark").click();
    expect(radio("b", "dark").checked).toBe(true);
    expect(radio("b", "system").checked).toBe(false);
    cleanup();
  });
});

test("fill sets text, swaps nodes and drops empty slots", () => {
  document.body.innerHTML = `<template id="row"><li><span data-hv-slot="name"></span><b data-hv-slot="badge"></b><i data-hv-slot="note"></i></li></template>`;
  const fragment = fill(document.querySelector("template")!, { name: "<x>", badge: icon("check"), note: null });
  const li = fragment.querySelector("li")!;
  expect(li.querySelector('[data-hv-slot="name"]')!.textContent).toBe("<x>");
  expect(li.querySelector("svg.hv-icon")).not.toBeNull();
  expect(li.querySelector("i")).toBeNull();
});

test("icon builds the Icon component's svg from either set", () => {
  const refs: IconRef[] = ["check", "menu", { grid: 24, name: "menu" }, { grid: 24, name: "more" }, { grid: 24, name: "caret" }];
  for (const ref of refs) {
    const svg = icon(ref);
    const { attrs, d } = glyph(ref);
    expect(svg.getAttribute("class")).toBe("hv-icon");
    for (const [key, value] of Object.entries(attrs)) expect(svg.getAttribute(key)).toBe(value);
    expect(svg.querySelector("path")!.getAttribute("d")).toBe(d);
  }
  expect(icon("menu").getAttribute("viewBox")).toBe("0 0 16 16");
  expect(icon("menu").querySelector("path")!.getAttribute("d")).toBe(icons.menu);
  expect(icon({ grid: 24, name: "menu" }).getAttribute("viewBox")).toBe("0 0 24 24");
  expect(icon({ grid: 24, name: "menu" }).getAttribute("stroke-width")).toBe("1.75");
  expect(icon({ grid: 24, name: "more" }).getAttribute("stroke-width")).toBe("3");
  expect(icon({ grid: 24, name: "caret" }).getAttribute("fill")).toBe("currentColor");
  expect(icon({ grid: 24, name: "caret" }).getAttribute("stroke")).toBe("none");
});

test("icons keeps 1.6.0's shape: every value a 16-grid path", () => {
  const asString: (name: IconName) => string = (name) => icons[name];
  for (const name of Object.keys(icons) as IconName[]) expect(typeof asString(name)).toBe("string");
});

test("scrollFade marks the edges that have more to scroll", () => {
  document.body.innerHTML = `<div data-hv-scroll-fade style="width:100px;overflow:auto"><div style="width:400px">x</div></div>`;
  const el = document.querySelector<HTMLElement>("[data-hv-scroll-fade]")!;
  Object.defineProperties(el, { scrollWidth: { value: 400 }, clientWidth: { value: 100 } });
  const cleanup = scrollFade();
  el.scrollLeft = 50;
  el.dispatchEvent(new Event("scroll"));
  expect(el.hasAttribute("data-start")).toBe(true);
  expect(el.hasAttribute("data-end")).toBe(true);
  el.scrollLeft = 296;
  el.dispatchEvent(new Event("scroll"));
  expect(el.hasAttribute("data-end")).toBe(false);
  cleanup();
});

test("scrollFade leaves a few pixels of overflow unfaded", () => {
  document.body.innerHTML = `<div data-hv-scroll-fade><div>x</div></div>`;
  const el = document.querySelector<HTMLElement>("[data-hv-scroll-fade]")!;
  Object.defineProperties(el, { scrollWidth: { value: 104 }, clientWidth: { value: 100 } });
  const cleanup = scrollFade();
  el.dispatchEvent(new Event("scroll"));
  expect(el.hasAttribute("data-start")).toBe(false);
  expect(el.hasAttribute("data-end")).toBe(false);
  cleanup();
});
