import { all, listen, once, type Cleanup } from "./lifecycle.js";

export const DEFAULT_SIDEBAR_KEY = "hv.sidebar.hidden";
export const DEFAULT_NAV_KEY = "hv-nav-collapsed";
/** Up to this width the sidebar is a drawer. */
export const DRAWER_QUERY = "(max-width: 960px)";

export interface SidebarChange {
  hidden: boolean;
}

export interface DrawerChange {
  open: boolean;
}

export interface NavGroupChange {
  name: string;
  expanded: boolean;
}

declare global {
  interface GlobalEventHandlersEventMap {
    "hv-sidebar-change": CustomEvent<SidebarChange>;
    "hv-drawer-change": CustomEvent<DrawerChange>;
    "hv-nav-group-change": CustomEvent<NavGroupChange>;
  }
}

const SHELL = "[data-hv-shell]";
const TOGGLE = "[data-hv-shell-toggle]";
const GROUP = "button[data-hv-nav-group]";
const FOCUSABLE = "a[href], button, select";
/** The menu button's names, unless its `data-label-*` attributes give others. */
export const SHELL_LABELS = { menu: "Menu", hide: "Hide the sidebar", show: "Show the sidebar" } as const;

export type ShellLabel = keyof typeof SHELL_LABELS;

function store(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {}
}

function collapsed(key: string): string[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(key) ?? "[]");
    return Array.isArray(parsed) ? parsed.filter((name): name is string => typeof name === "string") : [];
  } catch {
    return [];
  }
}

function within(root: Document | HTMLElement, selector: string): HTMLElement[] {
  const found = [...root.querySelectorAll<HTMLElement>(selector)];
  if (root instanceof HTMLElement && root.matches(selector)) found.unshift(root);
  return found;
}

function parts(shell: HTMLElement) {
  const toggle = shell.querySelector<HTMLElement>(TOGGLE);
  const sidebar = toggle && shell.ownerDocument.getElementById(toggle.getAttribute("aria-controls") ?? "");
  const main = shell.querySelector<HTMLElement>(":scope > .hv-main-column");
  return toggle && sidebar && main ? { toggle, sidebar, main } : null;
}

function named(toggle: HTMLElement, key: ShellLabel): string {
  return toggle.getAttribute(`data-label-${key}`) ?? SHELL_LABELS[key];
}

function label(shell: HTMLElement, narrow: boolean): void {
  const toggle = shell.querySelector<HTMLElement>(TOGGLE);
  if (!toggle) return;
  const hidden = shell.dataset["sidebar"] === "hidden";
  toggle.setAttribute("aria-label", named(toggle, narrow ? "menu" : hidden ? "show" : "hide"));
  toggle.setAttribute("aria-expanded", String(narrow ? shell.dataset["drawer"] === "open" : !hidden));
}

function drawer(shell: HTMLElement, open: boolean, refocus: boolean): void {
  const found = parts(shell);
  if (!found || (shell.dataset["drawer"] === "open") === open) return;
  if (open) shell.dataset["drawer"] = "open";
  else delete shell.dataset["drawer"];
  found.main.toggleAttribute("inert", open);
  shell.querySelector(":scope > .hv-skip-link")?.toggleAttribute("inert", open);
  found.toggle.setAttribute("aria-expanded", String(open));
  if (open) found.sidebar.querySelector<HTMLElement>(FOCUSABLE)?.focus();
  else if (refocus) found.toggle.focus({ preventScroll: true });
  shell.dispatchEvent(new CustomEvent<DrawerChange>("hv-drawer-change", { bubbles: true, detail: { open } }));
}

function hide(shell: HTMLElement, hidden: boolean): void {
  if (hidden) shell.dataset["sidebar"] = "hidden";
  else delete shell.dataset["sidebar"];
  store(shell.dataset["key"] ?? DEFAULT_SIDEBAR_KEY, hidden ? "1" : "0");
  label(shell, false);
  shell.dispatchEvent(new CustomEvent<SidebarChange>("hv-sidebar-change", { bubbles: true, detail: { hidden } }));
}

/**
 * The app shell under `root`. Its `[data-hv-shell-toggle]` button hides and
 * shows the sidebar in place on a wide screen, keeping the choice under the
 * shell's `data-key`, and fires `hv-sidebar-change` with `{ hidden }`. Up to
 * `DRAWER_QUERY` it opens the sidebar as a drawer instead: focus moves into
 * it and the rest of the page is inert until Escape, a press on
 * `[data-hv-shell-close]` or a wider screen closes it. Each fires
 * `hv-drawer-change` with `{ open }`.
 */
export function appShell(root: Document | HTMLElement = document): Cleanup {
  return once(root, "app-shell", () => {
    const doc = root instanceof HTMLElement ? root.ownerDocument : root;
    const view = doc.defaultView;
    if (!view) return () => {};
    const narrow = view.matchMedia(DRAWER_QUERY);
    const resized = () => {
      for (const shell of within(root, SHELL)) {
        if (!narrow.matches) drawer(shell, false, false);
        label(shell, narrow.matches);
      }
    };
    resized();
    narrow.addEventListener("change", resized);

    return all(
      listen(root, {
        click(event) {
          const target = event.target;
          if (!(target instanceof Element)) return;
          const shell = target.closest<HTMLElement>(SHELL);
          if (!shell) return;
          if (target.closest(TOGGLE)) {
            if (narrow.matches) drawer(shell, shell.dataset["drawer"] !== "open", false);
            else hide(shell, shell.dataset["sidebar"] !== "hidden");
          } else if (target.closest("[data-hv-shell-close]")) {
            const sidebar = parts(shell)?.sidebar;
            drawer(shell, false, !!sidebar?.contains(doc.activeElement));
          }
        },
        keydown(event) {
          if (event.key !== "Escape" || event.defaultPrevented) return;
          if (event.target instanceof Element && event.target.closest('[role="menu"], dialog')) return;
          for (const shell of within(root, `${SHELL}[data-drawer="open"]`)) drawer(shell, false, true);
        },
      }),
      () => narrow.removeEventListener("change", resized),
    );
  });
}

/**
 * Collapsible nav groups under `root`: a `[data-hv-nav-group]` button shows
 * or hides the list it controls, keeps the collapsed groups' names under its
 * `[data-hv-nav]`'s `data-key`, and fires `hv-nav-group-change` with
 * `{ name, expanded }`.
 */
export function navGroups(root: Document | HTMLElement = document): Cleanup {
  return once(root, "nav-groups", () =>
    listen(root, {
      click(event) {
        if (!(event.target instanceof Element)) return;
        const button = event.target.closest<HTMLElement>(GROUP);
        if (!button) return;
        const name = button.dataset["hvNavGroup"] ?? "";
        const expanded = button.getAttribute("aria-expanded") === "false";
        button.setAttribute("aria-expanded", String(expanded));
        const list = button.ownerDocument.getElementById(button.getAttribute("aria-controls") ?? "");
        if (list) list.hidden = !expanded;
        const key = button.closest<HTMLElement>("[data-hv-nav]")?.dataset["key"] ?? DEFAULT_NAV_KEY;
        const others = collapsed(key).filter((other) => other !== name);
        store(key, JSON.stringify(expanded ? others : [...others, name]));
        button.dispatchEvent(new CustomEvent<NavGroupChange>("hv-nav-group-change", { bubbles: true, detail: { name, expanded } }));
      },
    }),
  );
}
