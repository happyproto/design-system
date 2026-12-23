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
  const state: Pages = { setups: new Set(), cleanups: new Map(), loaded: false };
  host[PAGES] = state;
  document.addEventListener("astro:page-load", () => {
    state.loaded = true;
    for (const setup of state.setups) run(state, setup);
  });
  document.addEventListener("astro:before-swap", () => {
    state.loaded = false;
    for (const cleanup of state.cleanups.values()) cleanup();
    state.cleanups.clear();
  });
  return state;
}

function run(state: Pages, setup: Setup): void {
  if (!state.cleanups.has(setup)) state.cleanups.set(setup, setup() ?? noop);
}

/**
 * Runs `setup` on every `astro:page-load` and its cleanup on the next
 * `astro:before-swap`. Registering the same function twice runs it once.
 */
export function onPage(setup: Setup): void {
  const state = pages();
  state.setups.add(setup);
  if (state.loaded) run(state, setup);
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
