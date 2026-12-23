export type Cleanup = () => void;
export type Setup = () => Cleanup | void;

interface Pages {
  setups: Set<Setup>;
  cleanups: Map<Setup, Cleanup>;
  loaded: boolean;
}

const PAGES = Symbol.for("happyui:pages");
const noop: Cleanup = () => {};

function pages(): Pages {
  const host = globalThis as unknown as Record<symbol, Pages | undefined>;
  const existing = host[PAGES];
  if (existing) return existing;
  const state: Pages = { setups: new Set(), cleanups: new Map(), loaded: document.readyState !== "loading" };
  host[PAGES] = state;
  const start = () => {
    state.loaded = true;
    for (const setup of state.setups) run(state, setup);
  };
  if (!state.loaded) document.addEventListener("DOMContentLoaded", start, { once: true });
  document.addEventListener("astro:page-load", start);
  document.addEventListener("astro:before-swap", () => {
    state.loaded = false;
    for (const cleanup of state.cleanups.values()) attempt(cleanup);
    state.cleanups.clear();
  });
  return state;
}

function attempt<T>(fn: () => T): T | undefined {
  try {
    return fn();
  } catch (error) {
    reportError(error);
    return undefined;
  }
}

function run(state: Pages, setup: Setup): void {
  if (!state.cleanups.has(setup)) state.cleanups.set(setup, attempt(setup) ?? noop);
}

/**
 * Runs `setup` once the page has parsed and again after each ClientRouter
 * navigation, and its cleanup before the next swap. Registering the same
 * function twice runs it once.
 */
export function onPage(setup: Setup): void {
  const state = pages();
  state.setups.add(setup);
  if (state.loaded) run(state, setup);
}

type VisibleSetup = (element: Element) => Cleanup | void;

const VISIBLE = Symbol.for("happyui:visible");

function visible(): Map<string, Map<VisibleSetup, Setup>> {
  const existing: unknown = Reflect.get(globalThis, VISIBLE);
  if (existing instanceof Map) return existing;
  const created = new Map<string, Map<VisibleSetup, Setup>>();
  Reflect.set(globalThis, VISIBLE, created);
  return created;
}

/**
 * Runs `setup` for each element matching `selector` the first time it comes
 * into view, on every page as `onPage` does, and its cleanup before the next
 * swap. Without IntersectionObserver it runs at once.
 */
export function onVisible(selector: string, setup: VisibleSetup, options?: IntersectionObserverInit): void {
  const bySelector = visible();
  const bySetup = bySelector.get(selector) ?? new Map<VisibleSetup, Setup>();
  bySelector.set(selector, bySetup);
  const existing = bySetup.get(setup);
  if (existing) return onPage(existing);
  const page: Setup = () => {
    const cleanups: Cleanup[] = [];
    const start = (element: Element) => {
      const cleanup = attempt(() => setup(element));
      if (cleanup) cleanups.push(cleanup);
    };
    const elements = document.querySelectorAll(selector);
    if (typeof IntersectionObserver === "undefined") {
      elements.forEach(start);
      return all(...cleanups);
    }
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        observer.unobserve(entry.target);
        start(entry.target);
      }
    }, options);
    elements.forEach((element) => observer.observe(element));
    return () => {
      observer.disconnect();
      for (const cleanup of cleanups) attempt(cleanup);
    };
  };
  bySetup.set(setup, page);
  onPage(page);
}

/**
 * Binds `attach` to `root` once per `key`, however many copies of this module
 * a page loads. The returned cleanup unbinds it.
 */
export function once(root: Node, key: string, attach: () => Cleanup): Cleanup {
  const marker = Symbol.for(`happyui:${key}`);
  const host = root as unknown as Record<symbol, true | undefined>;
  if (host[marker]) return noop;
  host[marker] = true;
  const cleanup = attach();
  return () => {
    cleanup();
    delete host[marker];
  };
}

/** Adds listeners to `target` and returns one cleanup that removes them all. */
export function listen<K extends keyof DocumentEventMap>(
  target: Document | HTMLElement,
  listeners: { [E in K]?: (event: DocumentEventMap[E]) => void },
  options?: { capture?: boolean },
): Cleanup {
  const entries = Object.entries(listeners) as [string, EventListener][];
  for (const [type, fn] of entries) target.addEventListener(type, fn, options);
  return () => {
    for (const [type, fn] of entries) target.removeEventListener(type, fn, options);
  };
}

/** Runs each cleanup in turn. */
export function all(...cleanups: Cleanup[]): Cleanup {
  return () => {
    for (const cleanup of cleanups) cleanup();
  };
}
