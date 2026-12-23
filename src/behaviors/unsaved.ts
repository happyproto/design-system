import { openDialog } from "./dialog.js";
import { all, listen, once, type Cleanup } from "./lifecycle.js";
import { barOf, discard, formFrom, unsavedBars } from "./save-bar.js";

const PENDING = Symbol.for("happyui:unsaved-pending");

type Asking = Document & { [PENDING]?: { dialog: HTMLDialogElement; answer: Promise<boolean> } | undefined };

/** What the guard reads from ClientRouter's `astro:before-preparation`. */
interface Preparation extends Event {
  navigationType: "push" | "replace" | "traverse";
  sourceElement?: Element;
  loader: () => Promise<void>;
}

const placeOf = (): number | undefined => (history.state as { index?: number } | null)?.index;

/**
 * Asks "Discard unsaved changes?" in the first unsaved save bar's dialog, and
 * discards every bar's changes if the answer is yes. Resolves true then, or
 * straight away when nothing is unsaved. Call it before navigating from code.
 */
export function confirmDiscard(doc: Document = document): Promise<boolean> {
  const bars = unsavedBars(doc);
  const dialog = bars[0]?.querySelector<HTMLDialogElement>("dialog[data-hv-unsaved]");
  if (!dialog) return Promise.resolve(true);
  const asking = doc as Asking;
  const pending = asking[PENDING];
  if (pending?.dialog.open && pending.dialog.isConnected) return pending.answer;
  const answer = new Promise<boolean>((resolve) => {
    dialog.addEventListener(
      "hv-dialog-close",
      (event) => {
        asking[PENDING] = undefined;
        const yes = event.detail.returnValue === "confirm";
        if (yes) for (const bar of unsavedBars(doc)) discard(bar);
        resolve(yes);
      },
      { once: true },
    );
  });
  asking[PENDING] = { dialog, answer };
  openDialog(dialog);
  return answer;
}

const leaves = (event: MouseEvent): HTMLAnchorElement | HTMLAreaElement | null => {
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return null;
  const link = event.target instanceof Element ? event.target.closest("a[href], area[href]") : null;
  if (!(link instanceof HTMLAnchorElement || link instanceof HTMLAreaElement)) return null;
  if ((link.target && link.target !== "_self") || link.hasAttribute("download")) return null;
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
      const prep = event as Preparation;
      if (prep.navigationType === "traverse" || unsavedBars().length === 0) return;
      const source = prep.sourceElement;
      const form = source instanceof HTMLFormElement ? source : source && "form" in source ? formFrom(source) : null;
      if (form && barOf(form)) return;
      const load = prep.loader;
      // Kept editing: a load that never settles, which the router drops at its next navigation.
      prep.loader = async () => ((await confirmDiscard()) ? load() : new Promise<void>(() => {}));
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
      if (now === undefined || place === undefined || now === place || unsavedBars().length === 0) {
        place = now ?? place;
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
