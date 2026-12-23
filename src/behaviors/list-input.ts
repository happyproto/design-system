import { all, listen, once, type Cleanup } from "./lifecycle.js";
import { formFrom } from "./save-bar.js";

/** Where pasted text breaks into items. */
export type ListSeparator = "newline" | "comma" | "space";

const LIST = "[data-hv-list-input]";
const ITEMS = Symbol.for("happyui:list-items");
const PATTERNS: Record<ListSeparator, string> = { newline: "\\r?\\n", comma: ",", space: "[ \\t]+" };

const SELECTABLE = new Set(["text", "search", "url", "tel", "password"]);

type List = HTMLElement & { [ITEMS]?: string[] };

/** `text` as items: split at `separators`, trimmed, empties dropped. */
export function splitItems(text: string, separators: readonly ListSeparator[] = ["newline", "comma", "space"]): string[] {
  const parts = separators.length ? text.split(new RegExp(separators.map((s) => PATTERNS[s]).join("|"))) : [text];
  return parts.map((part) => part.trim()).filter(Boolean);
}

const inputsOf = (list: HTMLElement) => [...list.querySelectorAll<HTMLInputElement>(".hv-list-input-row > input")];

/** A list input's items: its rows, trimmed, without the empty ones. */
export const listItems = (list: HTMLElement): string[] => inputsOf(list).map((input) => input.value.trim()).filter(Boolean);

const separatorsOf = (list: HTMLElement) =>
  (list.dataset["split"] ?? "newline comma space").split(" ").filter((s): s is ListSeparator => s in PATTERNS);

function label(list: HTMLElement): void {
  const inputs = inputsOf(list);
  const name = list.dataset["name"];
  const item = list.dataset["itemLabel"] ?? "Item";
  inputs.forEach((input, i) => {
    const value = input.value.trim();
    // An empty row has no name, so the form leaves it out.
    if (name && value) input.name = name;
    else input.removeAttribute("name");
    input.setAttribute("aria-label", `${item} ${i + 1}`);
    const placeholder = list.dataset["placeholder"];
    if (placeholder && i === inputs.length - 1) input.placeholder = placeholder;
    else input.removeAttribute("placeholder");
    const remove = input.parentElement?.querySelector<HTMLElement>("[data-hv-list-remove]");
    if (!remove) return;
    remove.hidden = !value;
    remove.setAttribute("aria-label", `Remove ${value}`);
    remove.dataset["tooltip"] = `Remove ${value}`;
  });
}

function row(list: HTMLElement, value: string): HTMLLIElement[] {
  const li = list.querySelector<HTMLTemplateElement>("template[data-hv-list-input-row]")?.content.firstElementChild?.cloneNode(true);
  if (!(li instanceof HTMLLIElement)) return [];
  const input = li.querySelector("input");
  if (input) input.defaultValue = value;
  return [li];
}

/** Keeps one empty row at the end to type the next item into. */
function tail(list: HTMLElement): void {
  const inputs = inputsOf(list);
  if (inputs.at(-1)?.value.trim() !== "") list.querySelector(".hv-list-input-rows")?.append(...row(list, ""));
  label(list);
}

const changed = (list: HTMLElement) => list.dispatchEvent(new Event("input", { bubbles: true }));

function rebuild(list: List): void {
  list.querySelector(".hv-list-input-rows")?.replaceChildren(...[...(list[ITEMS] ?? []), ""].flatMap((value) => row(list, value)));
  label(list);
}

const remember = (list: List) => {
  list[ITEMS] = listItems(list);
};

/**
 * List inputs under `root`: typing in the last row opens another, × removes
 * a row, Backspace in an empty row goes back to the one above, and pasting a
 * list adds each item as a row. Rows are named for the form only while they
 * hold something. The list fires a bubbling `input` when a row is added or
 * removed, and a form's reset puts its saved rows back.
 */
export function listInputs(root: Document | HTMLElement = document): Cleanup {
  return once(root, "list-input", () => {
    for (const list of root.querySelectorAll<List>(LIST)) list[ITEMS] ??= listItems(list);
    const listOf = (target: EventTarget | null) => (target instanceof Element ? target.closest<List>(LIST) : null);
    const bubbling = listen(root, {
      focusin(event) {
        const list = listOf(event.target);
        if (list) list[ITEMS] ??= listItems(list);
      },
      input(event) {
        const list = listOf(event.target);
        if (list && event.target !== list) tail(list);
      },
      click(event) {
        const remove = event.target instanceof Element ? event.target.closest<HTMLElement>("[data-hv-list-remove]") : null;
        const list = listOf(remove);
        const li = remove?.closest("li");
        const input = li?.querySelector("input");
        if (!list || !li || !input) return;
        const at = inputsOf(list).indexOf(input);
        li.remove();
        tail(list);
        inputsOf(list)[at]?.focus();
        changed(list);
      },
      keydown(event) {
        const input = event.target;
        const list = listOf(input);
        if (!list || !(input instanceof HTMLInputElement) || event.key !== "Backspace" || input.value !== "") return;
        const inputs = inputsOf(list);
        const at = inputs.indexOf(input);
        const above = inputs[at - 1];
        if (!above) return;
        event.preventDefault();
        if (at < inputs.length - 1) {
          input.closest("li")?.remove();
          tail(list);
          changed(list);
        }
        above.focus();
        if (SELECTABLE.has(above.type)) above.setSelectionRange(above.value.length, above.value.length);
      },
      paste(event) {
        const input = event.target;
        const list = listOf(input);
        if (!list || !(input instanceof HTMLInputElement)) return;
        const items = splitItems(event.clipboardData?.getData("text") ?? "", separatorsOf(list));
        // One item pastes as typing does; a list becomes rows.
        const li = input.closest("li");
        if (items.length < 2 || !li) return;
        event.preventDefault();
        const rows = (input.value.trim() ? [input.value, ...items] : items).flatMap((value) => row(list, value));
        li.replaceWith(...rows);
        tail(list);
        inputsOf(list).at(-1)?.focus();
        changed(list);
      },
      "hv-saved"(event) {
        for (const list of root.querySelectorAll<List>(LIST)) if (formFrom(list) === event.target) remember(list);
      },
    });
    const resetting = listen(
      root,
      {
        reset(event) {
          for (const list of root.querySelectorAll<List>(LIST)) if (formFrom(list) === event.target && list[ITEMS]) rebuild(list);
        },
      },
      { capture: true },
    );
    return all(bubbling, resetting);
  });
}
