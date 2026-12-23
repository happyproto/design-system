import { listen, once, type Cleanup } from "./lifecycle.js";

/** How long a copy button shows how the copy went. */
export const COPIED_MS = 1600;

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

/**
 * Copy buttons under `root`: a press on `[data-hv-copy]` puts its value on
 * the clipboard, then shows its check and says so for `COPIED_MS`. Where the
 * clipboard refuses or there is none, it shows that it failed and says so.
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
        clipboard.writeText(value).then(
          () => settle(button, "copied"),
          () => settle(button, "failed"),
        );
      },
    }),
  );
}
