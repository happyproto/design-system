import { openDialog } from "./dialog.js";
import { all, listen, once, type Cleanup } from "./lifecycle.js";
import { barOf, discard, formFrom, settleFocus, unsavedBars } from "./save-bar.js";

const PENDING = Symbol.for("happyui:unsaved-pending");

interface Pending {
  dialog: HTMLDialogElement;
  answer: Promise<boolean>;
}

const isPending = (value: unknown): value is Pending =>
  typeof value === "object" && value !== null && "dialog" in value && value.dialog instanceof HTMLDialogElement && "answer" in value && value.answer instanceof Promise;

const pendingOf = (doc: Document): Pending | undefined => {
  const value: unknown = Reflect.get(doc, PENDING);
  return isPending(value) ? value : undefined;
};

/** What the guard reads from ClientRouter's `astro:before-preparation`. */
interface Preparation extends Event {
  navigationType: "push" | "replace" | "traverse";
  sourceElement?: Element;
  loader: () => Promise<void>;
}

const isPreparation = (event: Event): event is Preparation =>
  "navigationType" in event && "loader" in event && typeof event.loader === "function";

const placeOf = (): number | undefined => {
  const state: unknown = history.state;
  return typeof state === "object" && state !== null && "index" in state && typeof state.index === "number" ? state.index : undefined;
};

const pageOf = (): string => location.pathname + location.search;

/**
 * Asks "Discard unsaved changes?" in the first unsaved save bar's dialog, and
 * discards every bar's changes if the answer is yes. Resolves true then, or
 * straight away when nothing is unsaved. Call it before navigating from code.
 */
export function confirmDiscard(doc: Document = document): Promise<boolean> {
  const bars = unsavedBars(doc);
  const dialog = bars[0]?.querySelector<HTMLDialogElement>("dialog[data-hv-unsaved]");
  if (!dialog) return Promise.resolve(true);
  const pending = pendingOf(doc);
  if (pending?.dialog.isConnected) return pending.dialog.open ? pending.answer : pending.answer.then(() => confirmDiscard(doc));
  const answer = new Promise<boolean>((resolve) => {
    dialog.addEventListener(
      "hv-dialog-close",
      (event) => {
        Reflect.deleteProperty(doc, PENDING);
        const yes = event.detail.returnValue === "confirm";
        if (yes) {
          const unsaved = unsavedBars(doc);
          for (const bar of unsaved) discard(bar);
          const first = unsaved[0];
          const focus = doc.activeElement;
          if (first && (!focus || focus === doc.body || dialog.contains(focus))) settleFocus(first);
        }
        resolve(yes);
      },
      { once: true },
    );
  });
  Reflect.set(doc, PENDING, { dialog, answer });
  openDialog(dialog);
  return answer;
}

const leaves = (event: MouseEvent): HTMLAnchorElement | HTMLAreaElement | null => {
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return null;
  const link = event.target instanceof Element ? event.target.closest("a[href], area[href]") : null;
  if (!(link instanceof HTMLAnchorElement || link instanceof HTMLAreaElement)) return null;
  if ((link.target && link.target !== "_self") || link.hasAttribute("download")) return null;
  // Links that cancel themselves: a disabled menu item, or a dialog's opener.
  if (link.matches('[aria-disabled="true"], [data-hv-open]')) return null;
  const to = new URL(link.href, location.href);
  if (to.protocol !== "http:" && to.protocol !== "https:") return null;
  if (to.hash && to.pathname === location.pathname && to.search === location.search) return null;
  return link;
};

/**
 * Asks before unsaved changes are left behind: a link out, a ClientRouter
 * navigation, and, through the browser's own prompt, closing or reloading the
 * tab. A form saving itself leaves without asking. Back and Forward within
 * ClientRouter need `guardHistory` too.
 */
export function unsavedGuard(): Cleanup {
  return once(document, "unsaved-guard", () => {
    let submitted = false;
    const beforeunload = (event: BeforeUnloadEvent) => {
      if (submitted || unsavedBars().length === 0) return;
      event.preventDefault();
    };
    const submittedNatively = (event: Event) => {
      if (!event.defaultPrevented) submitted = true;
    };
    const preparing = (event: Event) => {
      if (!isPreparation(event) || event.navigationType === "traverse" || unsavedBars().length === 0) return;
      const source = event.sourceElement;
      const form = source instanceof HTMLFormElement ? source : source && "form" in source ? formFrom(source) : null;
      if (form && barOf(form)) return;
      const load = event.loader;
      // Kept editing: a load that never settles, which the router drops at its next navigation.
      event.loader = async () => ((await confirmDiscard()) ? load() : new Promise<void>(() => {}));
    };

    addEventListener("beforeunload", beforeunload);
    document.addEventListener("astro:before-preparation", preparing);
    const capturing = listen(
      document,
      {
        click(event) {
          const link = unsavedBars().length ? leaves(event) : null;
          if (!link) return;
          event.preventDefault();
          void confirmDiscard().then((yes) => yes && link.click());
        },
        submit(event) {
          const form = event.target;
          if (form instanceof HTMLFormElement && barOf(form)) addEventListener("submit", submittedNatively, { once: true });
        },
        input() {
          submitted = false;
        },
      },
      { capture: true },
    );
    return all(capturing, () => {
      removeEventListener("beforeunload", beforeunload);
      removeEventListener("submit", submittedNatively);
      document.removeEventListener("astro:before-preparation", preparing);
    });
  });
}

/**
 * Holds Back and Forward between ClientRouter's pages while changes are
 * unsaved: the move is undone, and redone if they're discarded. It has to hear
 * `popstate` before the router does, so bind it in a script ahead of
 * `<ClientRouter />`, as `UnsavedGuard` does. It lasts as long as the document.
 */
export function guardHistory(): Cleanup {
  return once(document, "unsaved-history", () => {
    let place = placeOf();
    let page = pageOf();
    let undoingTo: number | undefined;
    let redo = 0;
    let settle: ReturnType<typeof setTimeout> | undefined;

    const landed = () => {
      undoingTo = undefined;
      clearTimeout(settle);
      if (redo) history.go(redo);
      redo = 0;
    };
    // Another move can land first (a quick second Back): once they've all landed, step back again.
    const checkSoon = (ms: number) => {
      clearTimeout(settle);
      settle = setTimeout(() => {
        const at = placeOf();
        if (undoingTo === undefined || at === undefined) return;
        if (at === undoingTo) landed();
        else history.go(undoingTo - at);
      }, ms);
    };
    const popstate = (event: PopStateEvent) => {
      const now = placeOf();
      if (undoingTo !== undefined) {
        event.stopImmediatePropagation();
        if (now === undoingTo) landed();
        else checkSoon(50);
        return;
      }
      // A move within the page, to or from one of its anchors, leaves nothing behind.
      if (pageOf() === page || now === undefined || place === undefined || now === place || unsavedBars().length === 0) {
        place = now ?? place;
        page = pageOf();
        return;
      }
      event.stopImmediatePropagation();
      const distance = now - place;
      undoingTo = place;
      history.go(-distance);
      checkSoon(300);
      void confirmDiscard().then((yes) => {
        if (!yes) return;
        if (undoingTo === undefined) history.go(distance);
        else redo = distance;
      });
    };
    const placed = () => {
      place = placeOf() ?? place;
      page = pageOf();
    };

    addEventListener("popstate", popstate);
    document.addEventListener("astro:page-load", placed);
    document.addEventListener("astro:after-swap", placed);
    return () => {
      clearTimeout(settle);
      removeEventListener("popstate", popstate);
      document.removeEventListener("astro:page-load", placed);
      document.removeEventListener("astro:after-swap", placed);
    };
  });
}
