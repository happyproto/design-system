import { listen, once, type Cleanup } from "./lifecycle.js";

export interface MenuSelect {
  value: string;
  label: string;
}

declare global {
  interface GlobalEventHandlersEventMap {
    "hv-menu-select": CustomEvent<MenuSelect>;
  }
}

const MENU = "[data-hv-menu]";
const ITEM = '[role^="menuitem"]';

function parts(menu: Element) {
  const button = menu.querySelector<HTMLElement>(':scope > [aria-haspopup="menu"]');
  const list = menu.querySelector<HTMLElement>(':scope > [role="menu"]');
  return button && list ? { button, list } : null;
}

const itemsOf = (list: HTMLElement) => [...list.querySelectorAll<HTMLElement>(ITEM)];

/** An item's label, without its check mark or detail. */
export const menuItemLabel = (item: HTMLElement): string =>
  item.querySelector(".hv-menu-item-text > span")?.textContent ??
  [...item.childNodes]
    .filter((node) => node.nodeType === Node.TEXT_NODE)
    .map((node) => node.textContent)
    .join("")
    .trim();

function open(menu: HTMLElement): void {
  const found = parts(menu);
  if (!found || !found.list.hidden) return;
  const { button, list } = found;
  list.hidden = false;
  button.setAttribute("aria-expanded", "true");
  list.removeAttribute("data-up");
  list.removeAttribute("data-start");
  const box = list.getBoundingClientRect();
  const anchor = button.getBoundingClientRect();
  if (box.bottom > window.innerHeight && anchor.top > box.height + 8) list.setAttribute("data-up", "");
  if (box.left < 0 && anchor.left + box.width <= window.innerWidth) list.setAttribute("data-start", "");
  const items = itemsOf(list);
  (items.find((item) => item.getAttribute("aria-checked") === "true") ?? items[0])?.focus();
}

function close(menu: HTMLElement, refocus: boolean): void {
  const found = parts(menu);
  if (!found || found.list.hidden) return;
  found.list.hidden = true;
  found.button.setAttribute("aria-expanded", "false");
  if (refocus) found.button.focus();
}

function choose(menu: HTMLElement, list: HTMLElement, item: HTMLElement): void {
  for (const radio of list.querySelectorAll('[role="menuitemradio"]')) {
    radio.setAttribute("aria-checked", String(radio === item));
  }
  let check = list.querySelector(".hv-menu-check");
  if (!check) {
    check = document.createElement("span");
    check.className = "hv-menu-check";
    check.setAttribute("aria-hidden", "true");
    check.textContent = "✓";
  }
  item.append(check);
  const shown = menu.matches(".hv-menu--fill") ? menu.querySelector(":scope > .hv-button > .hv-button-body > span:last-child") : null;
  if (shown) shown.textContent = menuItemLabel(item);
}

/** Checks the `menuitemradio` in `menu` whose value is `value`, as a choice from its list would. */
export function pickMenuItem(menu: HTMLElement, value: string): void {
  const found = parts(menu);
  const item = found && [...found.list.querySelectorAll<HTMLElement>('[role="menuitemradio"]')].find((radio) => radio.getAttribute("value") === value);
  if (found && item) choose(menu, found.list, item);
}

/**
 * Menu buttons for every `[data-hv-menu]` under `root`. The button toggles
 * its list, and ArrowDown or ArrowUp opens it on the checked item or the
 * first. In the list, arrows move and wrap, Home and End jump, and Escape
 * or Tab closes it and returns focus to the button. A press outside closes
 * it. Choosing an item fires a bubbling `hv-menu-select` with
 * `{ value, label }`; a `menuitemradio` becomes the checked one.
 */
export function menus(root: Document | HTMLElement = document): Cleanup {
  return once(root, "menu", () =>
    listen(root, {
      click(event) {
        const target = event.target as Element;
        const menu = target.closest<HTMLElement>(MENU);
        const found = menu && parts(menu);
        if (!menu || !found) return;
        if (found.button.contains(target)) {
          if (found.list.hidden) open(menu);
          else close(menu, false);
          return;
        }
        const item = target.closest<HTMLElement>(ITEM);
        if (!item || !found.list.contains(item)) return;
        if (item.getAttribute("aria-disabled") === "true") {
          event.preventDefault();
          return;
        }
        if (item.getAttribute("role") === "menuitemradio") choose(menu, found.list, item);
        close(menu, true);
        item.dispatchEvent(
          new CustomEvent<MenuSelect>("hv-menu-select", {
            bubbles: true,
            detail: { value: item.getAttribute("value") ?? "", label: menuItemLabel(item) },
          }),
        );
      },
      keydown(event) {
        const target = event.target as Element;
        const menu = target.closest<HTMLElement>(MENU);
        const found = menu && parts(menu);
        if (!menu || !found) return;
        if (found.button.contains(target)) {
          if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
          event.preventDefault();
          open(menu);
          return;
        }
        if (!found.list.contains(target)) return;
        const items = itemsOf(found.list);
        const at = items.indexOf(target.closest<HTMLElement>(ITEM)!);
        const focus = (index: number) => items[(index + items.length) % items.length]?.focus();
        if (event.key === "ArrowDown") focus(at + 1);
        else if (event.key === "ArrowUp") focus(at - 1);
        else if (event.key === "Home") focus(0);
        else if (event.key === "End") focus(-1);
        else if (event.key === "Escape" || event.key === "Tab") {
          if (event.key === "Escape") event.preventDefault();
          close(menu, true);
          return;
        } else return;
        event.preventDefault();
      },
      pointerdown(event) {
        for (const list of root.querySelectorAll<HTMLElement>(`${MENU} > [role="menu"]:not([hidden])`)) {
          const menu = list.parentElement!;
          if (!menu.contains(event.target as Node)) close(menu, false);
        }
      },
    }),
  );
}
