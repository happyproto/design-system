import { all, listen, once, type Cleanup } from "./lifecycle.js";

export type TopBarKey = "pricing" | "docs" | "blog" | "faq";

export interface TopBarLink {
  key: TopBarKey;
  label: string;
  path: string;
}

export const HAPPYPROTO_ORIGIN = "https://happyproto.at";
export const HAPPYPROTO_DASHBOARD = "https://dashboard.happyproto.at/";

export const TOP_BAR_LINKS: readonly TopBarLink[] = [
  { key: "pricing", label: "Pricing", path: "/pricing/" },
  { key: "docs", label: "Docs", path: "/docs/" },
  { key: "blog", label: "Blog", path: "/blog/" },
  { key: "faq", label: "FAQ", path: "/faq/" },
];

/** Set to `1` on the whole happyproto.at domain by the dashboard while someone is signed in. It holds no user data. */
export const SIGNED_IN_COOKIE = "hp_signed_in";
export const ACCOUNT_LABELS = { logIn: "Log in", dashboard: "Dashboard" } as const;
/** Up to this width the links fold into the menu. */
export const TOP_BAR_MENU_QUERY = "(max-width: 839px)";

export interface TopBarMenuChange {
  open: boolean;
}

declare global {
  interface GlobalEventHandlersEventMap {
    "hv-top-bar-menu": CustomEvent<TopBarMenuChange>;
  }
}

const BAR = "[data-hv-top-bar]";
const TOGGLE = "[data-hv-top-bar-toggle]";
const ACCOUNT = "[data-hv-account]";

export function signedIn(cookie: string = document.cookie): boolean {
  return cookie.split(/;\s*/).includes(`${SIGNED_IN_COOKIE}=1`);
}

/** Labels each `[data-hv-account]` "Dashboard" while the signed-in cookie is set, "Log in" otherwise. */
export function labelAccounts(root: Document | HTMLElement = document): void {
  const text = signedIn() ? ACCOUNT_LABELS.dashboard : ACCOUNT_LABELS.logIn;
  for (const label of root.querySelectorAll<HTMLElement>(ACCOUNT)) label.textContent = text;
}

function parts(bar: HTMLElement) {
  const toggle = bar.querySelector<HTMLButtonElement>(TOGGLE);
  const panel = toggle && bar.ownerDocument.getElementById(toggle.getAttribute("aria-controls") ?? "");
  return toggle && panel ? { toggle, panel } : null;
}

function setMenu(bar: HTMLElement, open: boolean, refocus = false): void {
  const found = parts(bar);
  if (!found || (bar.dataset["menu"] === "open") === open) return;
  bar.dataset["menu"] = open ? "open" : "closed";
  found.toggle.setAttribute("aria-expanded", String(open));
  if (refocus) found.toggle.focus();
  bar.dispatchEvent(new CustomEvent("hv-top-bar-menu", { bubbles: true, detail: { open } }));
}

/**
 * Folds each `[data-hv-top-bar]`'s links into a menu on narrow screens: the
 * toggle opens it, and Escape, a click outside, following a link, or
 * widening the window closes it. Also keeps the account labels current.
 */
export function topBars(root: Document | HTMLElement = document): Cleanup {
  return once(root, "top-bar", () => {
    const doc = root instanceof HTMLElement ? root.ownerDocument : root;
    const bars = () => [...root.querySelectorAll<HTMLElement>(BAR)];
    for (const bar of bars()) {
      bar.dataset["menu"] ??= "closed";
      parts(bar)?.toggle.setAttribute("aria-expanded", String(bar.dataset["menu"] === "open"));
    }
    labelAccounts(root);
    const narrow = doc.defaultView?.matchMedia(TOP_BAR_MENU_QUERY);
    const widen = (event: MediaQueryListEvent) => {
      if (!event.matches) for (const bar of bars()) setMenu(bar, false);
    };
    narrow?.addEventListener("change", widen);
    const shown = (event: PageTransitionEvent) => {
      if (event.persisted) labelAccounts(root);
    };
    doc.defaultView?.addEventListener("pageshow", shown);
    return all(
      () => narrow?.removeEventListener("change", widen),
      () => doc.defaultView?.removeEventListener("pageshow", shown),
      listen(doc, {
        click(event) {
          const target = event.target instanceof Element ? event.target : null;
          const toggle = target?.closest<HTMLElement>(TOGGLE);
          const own = toggle?.closest<HTMLElement>(BAR);
          if (toggle && own && root.contains(own)) {
            setMenu(own, own.dataset["menu"] !== "open");
            return;
          }
          for (const bar of bars()) {
            if (bar.dataset["menu"] !== "open") continue;
            const followed = parts(bar)?.panel.contains(target) && target?.closest("a[href]");
            if (!target || !bar.contains(target) || followed) setMenu(bar, false);
          }
        },
        keydown(event) {
          if (event.key !== "Escape") return;
          for (const bar of bars()) {
            if (bar.dataset["menu"] !== "open") continue;
            const inside = event.target instanceof Node && bar.contains(event.target);
            setMenu(bar, false, inside);
          }
        },
      }),
    );
  });
}
