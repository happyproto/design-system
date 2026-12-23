import { listen, once, type Cleanup } from "./lifecycle.js";

const FIELD = "[data-hv-search]";

function inputOf(field: Element): HTMLInputElement | null {
  return field.querySelector<HTMLInputElement>('input[type="search"]');
}

function sync(field: Element): void {
  const input = inputOf(field);
  const clear = field.querySelector<HTMLElement>(".hv-search-clear");
  if (input && clear) clear.hidden = input.value === "" || input.disabled;
}

/**
 * Search fields under `root`: each `[data-hv-search]` shows its Clear button
 * while it holds text, and a press on Clear empties it, fires `input`, and
 * puts focus back in it.
 */
export function searchFields(root: Document | HTMLElement = document): Cleanup {
  return once(root, "search", () => {
    for (const field of root.querySelectorAll(FIELD)) sync(field);
    return listen(root, {
      input(event) {
        if (event.target instanceof Element) {
          const field = event.target.closest(FIELD);
          if (field) sync(field);
        }
      },
      click(event) {
        if (!(event.target instanceof Element) || !event.target.closest(".hv-search-clear")) return;
        const field = event.target.closest(FIELD);
        const input = field && inputOf(field);
        if (!input) return;
        input.value = "";
        input.dispatchEvent(new Event("input", { bubbles: true }));
        input.focus();
      },
      reset(event) {
        if (!(event.target instanceof HTMLFormElement)) return;
        const form = event.target;
        setTimeout(() => {
          for (const field of form.querySelectorAll(FIELD)) sync(field);
        });
      },
    });
  });
}
