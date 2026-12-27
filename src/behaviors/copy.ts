import { listen, once, type Cleanup } from "./lifecycle.js";

/** How long a copy button shows how the copy went. */
export const COPIED_MS = 1600;

/**
 * How long a copy button waits for promised text, unless its
 * `data-hv-copy-wait` says otherwise.
 */
export const COPY_WAIT_MS = 10_000;

/**
 * The `hv-copy` event a copy button sends as it's pressed. A listener may set
 * `value` to a promise of the text, for text the page has to fetch first.
 */
export interface CopyRequest {
  value: string | Promise<string>;
}

declare global {
  interface GlobalEventHandlersEventMap {
    "hv-copy": CustomEvent<CopyRequest>;
  }
}

type Copy = "copied" | "failed";

const timers = new WeakMap<HTMLElement, ReturnType<typeof setTimeout>>();

function show(button: HTMLElement, copy: Copy | null): void {
  button.toggleAttribute("data-copied", copy === "copied");
  button.toggleAttribute("data-failed", copy === "failed");
  const said = button.parentElement?.querySelector("[data-hv-copy-said]");
  if (said) said.textContent = copy ? (said.getAttribute(`data-${copy}-text`) ?? "") : "";
}

function settle(button: HTMLElement, copy: Copy): void {
  button.removeAttribute("aria-busy");
  show(button, copy);
  clearTimeout(timers.get(button));
  timers.set(button, setTimeout(() => show(button, null), COPIED_MS));
}

const filled = (text: string): string => {
  if (text === "") throw new Error("Nothing to copy");
  return text;
};

const inTime = (text: Promise<string>, wait: number): Promise<string> =>
  new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("No text in time")), wait);
    text.then(resolve, reject).finally(() => clearTimeout(timer));
  });

// Safari copies only during the press, so later text goes in as a promised ClipboardItem.
async function write(clipboard: Clipboard, value: Promise<string>, wait: number): Promise<void> {
  const text = inTime(value, wait).then(filled);
  if (typeof ClipboardItem !== "function") return clipboard.writeText(await text);
  return clipboard.write([new ClipboardItem({ "text/plain": text.then((t) => new Blob([t], { type: "text/plain" })) })]);
}

function copySelected(button: HTMLElement, text: string): Copy {
  const focused = document.activeElement instanceof HTMLElement ? document.activeElement : button;
  const selection = document.getSelection();
  const ranges = selection ? Array.from({ length: selection.rangeCount }, (_, i) => selection.getRangeAt(i)) : [];
  const area = document.createElement("textarea");
  area.value = text;
  area.readOnly = true;
  area.className = "hv-visually-hidden";
  button.after(area);
  area.select();
  area.setSelectionRange(0, text.length);
  try {
    return document.execCommand("copy") ? "copied" : "failed";
  } catch {
    return "failed";
  } finally {
    area.remove();
    focused.focus({ preventScroll: true });
    selection?.removeAllRanges();
    for (const range of ranges) selection?.addRange(range);
  }
}

/**
 * Copy buttons under `root`: a press on `[data-hv-copy]` puts its value, or
 * what an `hv-copy` listener promises instead, on the clipboard, then shows
 * its check and says so for `COPIED_MS`. A button waiting on a promise is
 * `aria-busy` for its `data-hv-copy-wait` in milliseconds at most, or
 * `COPY_WAIT_MS`. Fixed text the clipboard refuses, or that has no clipboard
 * to go to, is copied from a selection instead. Where there's nothing to copy,
 * that fails too, or the promise fails or runs out of time, it shows that it
 * failed and says so.
 */
export function copyButtons(root: Document | HTMLElement = document): Cleanup {
  return once(root, "copy", () =>
    listen(root, {
      click(event) {
        if (!(event.target instanceof Element)) return;
        const button = event.target.closest<HTMLElement>("[data-hv-copy]");
        const value = button?.dataset["hvCopy"];
        if (!button || value === undefined || button.getAttribute("aria-busy") === "true") return;
        const clipboard: Clipboard | undefined = navigator.clipboard;
        const request: CopyRequest = { value };
        button.dispatchEvent(new CustomEvent<CopyRequest>("hv-copy", { bubbles: true, detail: request }));
        const text = request.value;
        if (text === "") return settle(button, "failed");
        if (typeof text === "string") {
          if (!clipboard) return settle(button, copySelected(button, text));
          clipboard.writeText(text).then(
            () => settle(button, "copied"),
            () => settle(button, copySelected(button, text)),
          );
          return;
        }
        if (!clipboard) return settle(button, "failed");
        button.setAttribute("aria-busy", "true");
        const wait = Number(button.dataset["hvCopyWait"]);
        write(clipboard, text, wait > 0 ? wait : COPY_WAIT_MS).then(
          () => settle(button, "copied"),
          () => settle(button, "failed"),
        );
      },
    }),
  );
}
