import { listen, once, type Cleanup } from "./lifecycle.js";

/** How long a copy button shows its check. */
export const COPIED_MS = 1600;

const timers = new WeakMap<HTMLElement, ReturnType<typeof setTimeout>>();

function show(button: HTMLElement, copied: boolean): void {
  button.toggleAttribute("data-copied", copied);
  const said = button.parentElement?.querySelector("[data-hv-copy-said]");
  if (said) said.textContent = copied ? (said.getAttribute("data-copied-text") ?? "") : "";
}

/**
 * Copy buttons under `root`: a press on `[data-hv-copy]` puts its value on
 * the clipboard, then shows its check and says so for `COPIED_MS`.
 */
export function copyButtons(root: Document | HTMLElement = document): Cleanup {
  return once(root, "copy", () =>
    listen(root, {
      click(event) {
        if (!(event.target instanceof Element)) return;
        const button = event.target.closest<HTMLElement>("[data-hv-copy]");
        const value = button?.dataset["hvCopy"];
        if (!button || value === undefined) return;
        void navigator.clipboard?.writeText(value).then(
          () => {
            show(button, true);
            clearTimeout(timers.get(button));
            timers.set(button, setTimeout(() => show(button, false), COPIED_MS));
          },
          () => {},
        );
      },
    }),
  );
}
