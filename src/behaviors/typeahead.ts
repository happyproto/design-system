import { fill } from "./dom.js";
import { listen, once, type Cleanup } from "./lifecycle.js";

/** How a suggestion reads in the list. */
export interface Suggestion {
  label: string;
  detail?: string | undefined;
}

export interface TypeaheadOptions<T> {
  /** The suggestions for what's typed. A newer keystroke aborts `signal`. */
  suggest: (query: string, signal: AbortSignal) => Promise<readonly T[]> | readonly T[];
  describe: (item: T) => Suggestion;
  /** What the field holds once `item` is picked: its label unless this says otherwise. */
  value?: (item: T) => string;
  onPick?: (item: T) => void;
  /** Characters typed before it asks; 1 unless set. */
  minLength?: number;
  /** Milliseconds after the last keystroke before it asks. */
  delay?: number;
}

export const TYPEAHEAD_DELAY = 150;

/**
 * A combobox on a `Typeahead`, given its field or its input: it asks `suggest` for what's typed and lists
 * the answer. Arrow keys move, Enter or a click picks, and Escape closes. A
 * pick fills the field, fires `input` on it, and calls `onPick` with the item.
 * Anything typed by hand stays as typed.
 */
export function typeahead<T>(target: HTMLElement, options: TypeaheadOptions<T>): Cleanup {
  const root = target.closest<HTMLElement>("[data-hv-typeahead]") ?? target;
  return once(root, "typeahead", () => {
    const input = root.querySelector("input[role=combobox]");
    const list = root.querySelector("[role=listbox]");
    const template = root.querySelector("template[data-hv-typeahead-option]");
    if (!(input instanceof HTMLInputElement && list instanceof HTMLElement && template instanceof HTMLTemplateElement)) return () => {};
    const count = root.querySelector<HTMLElement>("[data-hv-typeahead-count]");
    let items: readonly T[] = [];
    let active = -1;
    let picked: string | null = null;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let search: AbortController | undefined;

    const draw = () => {
      const open = items.length > 0;
      list.hidden = !open;
      input.setAttribute("aria-expanded", String(open));
      if (open && active >= 0) input.setAttribute("aria-activedescendant", `${list.id}-${active}`);
      else input.removeAttribute("aria-activedescendant");
      list.replaceChildren(
        ...items.flatMap((item, i) => {
          const { label, detail } = options.describe(item);
          const option = fill(template, { label, detail }).firstElementChild;
          if (!(option instanceof HTMLElement)) return [];
          option.id = `${list.id}-${i}`;
          option.dataset["index"] = String(i);
          option.setAttribute("aria-selected", String(i === active));
          return [option];
        }),
      );
      list.querySelector<HTMLElement>('[aria-selected="true"]')?.scrollIntoView?.({ block: "nearest" });
    };
    const stop = () => {
      clearTimeout(timer);
      search?.abort();
    };
    const close = () => {
      stop();
      items = [];
      active = -1;
      if (count) count.textContent = "";
      draw();
    };
    const pick = (item: T) => {
      const text = options.value?.(item) ?? options.describe(item).label;
      picked = text;
      input.value = text;
      close();
      input.dispatchEvent(new Event("input", { bubbles: true }));
      options.onPick?.(item);
    };
    const ask = (now: boolean) => {
      stop();
      const query = input.value.trim();
      if (query.length < (options.minLength ?? 1)) return close();
      const mine = (search = new AbortController());
      const run = () =>
        new Promise<readonly T[]>((resolve) => resolve(options.suggest(query, mine.signal))).then(
          (found) => {
            if (mine.signal.aborted) return;
            items = found;
            active = -1;
            if (count) count.textContent = found.length === 0 ? "" : found.length === 1 ? "1 suggestion" : `${found.length} suggestions`;
            draw();
          },
          () => !mine.signal.aborted && close(),
        );
      if (now) void run();
      else timer = setTimeout(run, options.delay ?? TYPEAHEAD_DELAY);
    };

    const typing = listen(input, {
      input() {
        if (input.value === picked) return;
        picked = null;
        ask(false);
      },
      keydown(event) {
        if (event.isComposing || event.keyCode === 229) return;
        const n = items.length;
        if (event.key === "ArrowDown" || event.key === "ArrowUp") {
          event.preventDefault();
          if (!n) {
            if (event.key === "ArrowDown") ask(true);
            return;
          }
          active = event.key === "ArrowDown" ? (active + 1) % n : active <= 0 ? n - 1 : active - 1;
        } else if (event.key === "Enter" && n && active >= 0) {
          const item = items[active];
          if (item === undefined) return;
          event.preventDefault();
          return pick(item);
        } else if (event.key === "Escape" && n) {
          event.preventDefault();
          event.stopPropagation();
          return close();
        } else if (event.key === "Tab") return close();
        else return;
        draw();
      },
      blur: close,
    });
    const choosing = listen(list, {
      mousedown(event) {
        event.preventDefault();
      },
      click(event) {
        const option = event.target instanceof Element ? event.target.closest<HTMLElement>("[role=option]") : null;
        const item = option ? items[Number(option.dataset["index"])] : undefined;
        if (item !== undefined) pick(item);
      },
    });
    return () => {
      typing();
      choosing();
      close();
    };
  });
}
