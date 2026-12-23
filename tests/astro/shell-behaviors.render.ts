// @vitest-environment happy-dom
import { afterEach, describe, expect, test, vi } from "vitest";
import "../../src/behaviors/shell-init.js";
import init from "../../src/behaviors/shell-init.js?raw";
import { appShell, navGroups, scrollFade } from "../../src/behaviors/index.js";

const $ = (id: string) => document.getElementById(id)!;
const key = (target: Element, name: string) => {
  const event = new KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true });
  target.dispatchEvent(event);
  return event;
};
const heard = (type: string) => {
  const events: CustomEvent[] = [];
  const listener = (event: Event) => events.push(event as CustomEvent);
  document.addEventListener(type, listener);
  return Object.assign(events, { stop: () => document.removeEventListener(type, listener) });
};

const render = (keys = 'data-key="k-hidden"', navKey = 'data-key="k-nav"', labels = "") => {
  document.body.innerHTML = `
    <div class="hv-root hv-shell" data-hv-shell ${keys} id="shell">
      <a class="hv-skip-link" href="#hv-main" id="skip">Skip to content</a>
      <aside id="hv-sidebar" class="hv-sidebar">
        <div class="hv-sidebar-head">
          <div class="hv-menu" data-hv-menu>
            <button type="button" id="switcher" aria-haspopup="menu">Instance</button>
            <ul role="menu" id="switcher-list"><li role="none"><button type="button" role="menuitem" id="item">Staging</button></li></ul>
          </div>
          <button type="button" id="close" aria-label="Close the menu" data-hv-shell-close>x</button>
        </div>
        <nav data-hv-nav ${navKey}>
          <div class="hv-nav-group">
            <div class="hv-nav-group-heading"><button type="button" id="g-data" aria-expanded="true" aria-controls="hv-nav-data" data-hv-nav-group="data">Data</button></div>
            <ul id="hv-nav-data"><li><a href="/lexicons">Lexicons</a></li></ul>
          </div>
          <div class="hv-nav-group">
            <div class="hv-nav-group-heading"><button type="button" id="g-metrics" aria-expanded="true" aria-controls="hv-nav-metrics" data-hv-nav-group="metrics">Metrics</button></div>
            <ul id="hv-nav-metrics"><li><a href="/analytics">Analytics</a></li></ul>
          </div>
        </nav>
      </aside>
      <div class="hv-scrim" id="scrim" aria-hidden="true" data-hv-shell-close></div>
      <div class="hv-main-column" id="main">
        <header class="hv-topbar">
          <button type="button" id="toggle" aria-label="Hide the sidebar" aria-expanded="true" aria-controls="hv-sidebar" data-hv-shell-toggle ${labels}>Menu</button>
        </header>
        <main id="hv-main"><button type="button" id="page">Page</button></main>
      </div>
    </div>`;
};

const media = (matches: boolean) => {
  const listeners = new Set<() => void>();
  const query = {
    matches,
    listeners,
    addEventListener: (_: string, fn: () => void) => listeners.add(fn),
    removeEventListener: (_: string, fn: () => void) => listeners.delete(fn),
    change(next: boolean) {
      query.matches = next;
      for (const fn of listeners) fn();
    },
  };
  vi.spyOn(window, "matchMedia").mockReturnValue(query as unknown as MediaQueryList);
  return query;
};

const bound: (() => void)[] = [];
const bind = (cleanup: () => void) => {
  bound.push(cleanup);
  return cleanup;
};

afterEach(() => {
  for (const cleanup of bound.splice(0)) cleanup();
  vi.restoreAllMocks();
  document.body.replaceChildren();
  localStorage.clear();
});

describe("navGroups", () => {
  test("a group's button hides its list and keeps the collapsed names under the nav's key", () => {
    render();
    localStorage.setItem("k-nav", JSON.stringify(["metrics"]));
    bind(navGroups());
    const events = heard("hv-nav-group-change");
    $("g-data").click();
    expect($("g-data").getAttribute("aria-expanded")).toBe("false");
    expect($("hv-nav-data").hidden).toBe(true);
    expect(JSON.parse(localStorage.getItem("k-nav")!)).toEqual(["metrics", "data"]);
    $("g-data").click();
    expect($("g-data").getAttribute("aria-expanded")).toBe("true");
    expect($("hv-nav-data").hidden).toBe(false);
    expect(JSON.parse(localStorage.getItem("k-nav")!)).toEqual(["metrics"]);
    expect(events.map((e) => e.detail)).toEqual([
      { name: "data", expanded: false },
      { name: "data", expanded: true },
    ]);
    events.stop();
  });

  test("keeps them under hv-nav-collapsed without a key, and survives a bad stored value", () => {
    render(undefined, "");
    localStorage.setItem("hv-nav-collapsed", "{not json");
    bind(navGroups());
    $("g-metrics").click();
    expect(localStorage.getItem("hv-nav-collapsed")).toBe('["metrics"]');
  });

  test("binds once and stops after cleanup", () => {
    render();
    const cleanup = bind(navGroups());
    navGroups();
    $("g-data").click();
    expect($("g-data").getAttribute("aria-expanded")).toBe("false");
    cleanup();
    $("g-data").click();
    expect($("g-data").getAttribute("aria-expanded")).toBe("false");
  });
});

describe("appShell on a wide screen", () => {
  test("the toggle hides and shows the sidebar and keeps the choice under the shell's key", () => {
    media(false);
    render();
    bind(appShell());
    const events = heard("hv-sidebar-change");
    $("toggle").click();
    expect($("shell").dataset.sidebar).toBe("hidden");
    expect(localStorage.getItem("k-hidden")).toBe("1");
    expect($("toggle").getAttribute("aria-label")).toBe("Show the sidebar");
    expect($("toggle").getAttribute("aria-expanded")).toBe("false");
    $("toggle").click();
    expect($("shell").dataset.sidebar).toBeUndefined();
    expect(localStorage.getItem("k-hidden")).toBe("0");
    expect($("toggle").getAttribute("aria-label")).toBe("Hide the sidebar");
    expect($("toggle").getAttribute("aria-expanded")).toBe("true");
    expect(events.map((e) => e.detail)).toEqual([{ hidden: true }, { hidden: false }]);
    expect($("main").hasAttribute("inert")).toBe(false);
    events.stop();
  });

  test("keeps it under hv.sidebar.hidden without a key", () => {
    media(false);
    render("");
    bind(appShell());
    $("toggle").click();
    expect(localStorage.getItem("hv.sidebar.hidden")).toBe("1");
  });

  test("names the toggle with its data-label attributes", () => {
    const query = media(false);
    render(undefined, undefined, 'data-label-menu="Nav" data-label-hide="Hide" data-label-show="Show"');
    bind(appShell());
    expect($("toggle").getAttribute("aria-label")).toBe("Hide");
    $("toggle").click();
    expect($("toggle").getAttribute("aria-label")).toBe("Show");
    query.change(true);
    expect($("toggle").getAttribute("aria-label")).toBe("Nav");
  });
});

describe("appShell up to 960px", () => {
  test("the toggle opens the drawer, moves focus into it and makes the page inert", () => {
    media(true);
    render();
    bind(appShell());
    expect($("toggle").getAttribute("aria-label")).toBe("Menu");
    expect($("toggle").getAttribute("aria-expanded")).toBe("false");
    const events = heard("hv-drawer-change");
    $("toggle").click();
    expect($("shell").dataset.drawer).toBe("open");
    expect($("main").hasAttribute("inert")).toBe(true);
    expect($("toggle").getAttribute("aria-expanded")).toBe("true");
    expect(document.activeElement).toBe($("switcher"));
    expect($("close").closest("[inert]")).toBeNull();
    expect($("skip").hasAttribute("inert")).toBe(true);
    expect(localStorage.getItem("k-hidden")).toBeNull();
    expect(events.map((e) => e.detail)).toEqual([{ open: true }]);
    events.stop();
  });

  test("Escape closes it and focus goes back to the toggle without scrolling", () => {
    media(true);
    render();
    bind(appShell());
    const events = heard("hv-drawer-change");
    $("toggle").click();
    const focus = vi.spyOn($("toggle"), "focus");
    key($("switcher"), "Escape");
    expect($("shell").dataset.drawer).toBeUndefined();
    expect($("main").hasAttribute("inert")).toBe(false);
    expect($("skip").hasAttribute("inert")).toBe(false);
    expect($("toggle").getAttribute("aria-expanded")).toBe("false");
    expect(focus).toHaveBeenCalledWith({ preventScroll: true });
    expect(document.activeElement).toBe($("toggle"));
    expect(events.map((e) => e.detail)).toEqual([{ open: true }, { open: false }]);
    events.stop();
  });

  test("its close button closes it, and focus goes back to the toggle", () => {
    media(true);
    render();
    bind(appShell());
    $("toggle").click();
    $("close").focus();
    $("close").click();
    expect($("shell").dataset.drawer).toBeUndefined();
    expect(document.activeElement).toBe($("toggle"));
  });

  test("a press on the scrim closes it, and focus leaves the closed drawer", () => {
    media(true);
    render();
    bind(appShell());
    $("toggle").click();
    $("scrim").click();
    expect($("shell").dataset.drawer).toBeUndefined();
    expect(document.activeElement).toBe($("toggle"));
  });

  test("Escape in a menu in the drawer, or one already handled, leaves it open", () => {
    media(true);
    render();
    bind(appShell());
    $("toggle").click();
    key($("item"), "Escape");
    expect($("shell").dataset.drawer).toBe("open");
    const handled = new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true });
    handled.preventDefault();
    $("switcher").dispatchEvent(handled);
    expect($("shell").dataset.drawer).toBe("open");
  });

  test("a wider screen closes it and relabels the toggle", () => {
    const query = media(true);
    render();
    bind(appShell());
    $("toggle").click();
    query.change(false);
    expect($("shell").dataset.drawer).toBeUndefined();
    expect($("main").hasAttribute("inert")).toBe(false);
    expect($("toggle").getAttribute("aria-label")).toBe("Hide the sidebar");
    expect($("toggle").getAttribute("aria-expanded")).toBe("true");
  });

  test("binds once, leaves the page's scroll padding alone, and its cleanup removes its listeners", () => {
    const query = media(true);
    render();
    const cleanup = bind(appShell());
    appShell();
    $("toggle").click();
    expect($("shell").dataset.drawer).toBe("open");
    key($("switcher"), "Escape");
    expect(document.documentElement.getAttribute("style")).toBeNull();
    cleanup();
    expect(query.listeners.size).toBe(0);
    $("toggle").click();
    expect($("shell").dataset.drawer).toBeUndefined();
  });
});

describe("shell-init", () => {
  test("applies what has been parsed each time it runs, and listens for swaps once", () => {
    localStorage.setItem("k-hidden", "1");
    localStorage.setItem("k-nav", JSON.stringify(["metrics"]));
    document.body.innerHTML = `<div data-hv-shell data-key="k-hidden" id="shell"></div>`;
    const listen = vi.spyOn(document, "addEventListener");
    new Function(init)();
    expect($("shell").dataset.sidebar).toBe("hidden");
    $("shell").insertAdjacentHTML(
      "beforeend",
      `<nav data-hv-nav data-key="k-nav"><button type="button" id="g-metrics" aria-expanded="true" aria-controls="hv-nav-metrics" data-hv-nav-group="metrics">Metrics</button><ul id="hv-nav-metrics"></ul></nav>`,
    );
    new Function(init)();
    expect($("g-metrics").getAttribute("aria-expanded")).toBe("false");
    expect($("hv-nav-metrics").hidden).toBe(true);
    expect(listen).not.toHaveBeenCalled();
  });

  test("after a swap it puts back a hidden sidebar and the collapsed groups, each under its key", () => {
    render();
    localStorage.setItem("k-hidden", "1");
    localStorage.setItem("k-nav", JSON.stringify(["metrics"]));
    document.dispatchEvent(new Event("astro:after-swap"));
    expect($("shell").dataset.sidebar).toBe("hidden");
    expect($("g-metrics").getAttribute("aria-expanded")).toBe("false");
    expect($("hv-nav-metrics").hidden).toBe(true);
    expect($("g-data").getAttribute("aria-expanded")).toBe("true");
    expect($("hv-nav-data").hidden).toBe(false);
  });

  test("leaves the shell as rendered when nothing is stored or the value is bad", () => {
    render("", "");
    localStorage.setItem("hv.sidebar.hidden", "0");
    localStorage.setItem("hv-nav-collapsed", "{not json");
    document.dispatchEvent(new Event("astro:after-swap"));
    expect($("shell").dataset.sidebar).toBeUndefined();
    expect($("g-data").getAttribute("aria-expanded")).toBe("true");
  });
});

test("scrollFade fades a block scroller's top and bottom edges", () => {
  document.body.innerHTML = `<nav data-hv-scroll-fade="block"><ul><li>x</li></ul></nav>`;
  const nav = document.querySelector<HTMLElement>("nav")!;
  Object.defineProperties(nav, { scrollHeight: { value: 600 }, clientHeight: { value: 200 }, scrollWidth: { value: 100 }, clientWidth: { value: 100 } });
  bind(scrollFade());
  nav.scrollTop = 0;
  nav.dispatchEvent(new Event("scroll"));
  expect(nav.hasAttribute("data-start")).toBe(false);
  expect(nav.hasAttribute("data-end")).toBe(true);
  nav.scrollTop = 100;
  nav.dispatchEvent(new Event("scroll"));
  expect(nav.hasAttribute("data-start")).toBe(true);
  expect(nav.hasAttribute("data-end")).toBe(true);
  nav.scrollTop = 400;
  nav.dispatchEvent(new Event("scroll"));
  expect(nav.hasAttribute("data-end")).toBe(false);
});
