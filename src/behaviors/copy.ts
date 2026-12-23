import { listen, once, type Cleanup } from "./lifecycle.js";

/** How long a copy button shows how the copy went. */
export const COPIED_MS = 1600;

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
  show(button, copy);
  clearTimeout(timers.get(button));
  timers.set(button, setTimeout(() => show(button, null), COPIED_MS));
}

// Safari copies only during the press, so later text goes in as a promised ClipboardItem.
async function write(clipboard: Clipboard, value: CopyRequest["value"]): Promise<void> {
  if (typeof value === "string") return clipboard.writeText(value);
  if (typeof ClipboardItem !== "function") return clipboard.writeText(await value);
  return clipboard.write([new ClipboardItem({ "text/plain": value.then((text) => new Blob([text], { type: "text/plain" })) })]);
}

/**
 * Copy buttons under `root`: a press on `[data-hv-copy]` puts its value, or
 * what an `hv-copy` listener promises instead, on the clipboard, then shows
 * its check and says so for `COPIED_MS`. Where the clipboard refuses, the
 * promise fails, or there is no clipboard, it shows that it failed and says so.
 */
export function copyButtons(root: Document | HTMLElement = document): Cleanup {
  return once(root, "copy", () =>
    listen(root, {
      click(event) {
        if (!(event.target instanceof Element)) return;
        const button = event.target.closest<HTMLElement>("[data-hv-copy]");
        const value = button?.dataset["hvCopy"];
        if (!button || value === undefined) return;
        const clipboard: Clipboard | undefined = navigator.clipboard;
        if (!clipboard) return settle(button, "failed");
        const request: CopyRequest = { value };
        button.dispatchEvent(new CustomEvent<CopyRequest>("hv-copy", { bubbles: true, detail: request }));
        write(clipboard, request.value).then(
          () => settle(button, "copied"),
          () => settle(button, "failed"),
        );
      },
    }),
  );
}
