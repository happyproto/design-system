import { all, listen, once, type Cleanup } from "./lifecycle.js";

export interface DialogClose {
  returnValue: string;
}

declare global {
  interface GlobalEventHandlersEventMap {
    "hv-dialog-close": CustomEvent<DialogClose>;
  }
}

const DIALOG = "dialog[data-hv-dialog]";
const FIELD = ".hv-sheet-body :is(input:not([type=hidden]), select, textarea):not([disabled])";
const OPENER = Symbol.for("happyui:dialog-opener");

type Remembered = HTMLDialogElement & { [OPENER]?: HTMLElement | null };

const busy = (dialog: HTMLDialogElement) => dialog.getAttribute("aria-busy") === "true";
const locked = (dialog: HTMLDialogElement) => busy(dialog) || dialog.getAttribute("closedby") === "none";
const managed = (target: EventTarget | null): target is HTMLDialogElement =>
  target instanceof HTMLDialogElement && target.matches(DIALOG);

/**
 * Opens `dialog` as a modal and remembers `opener`, so focus goes back to it
 * on close. A confirm dialog starts on its first field unless something in
 * it has `autofocus`.
 */
export function openDialog(dialog: HTMLDialogElement, opener: Element | null = document.activeElement): void {
  if (dialog.open) return;
  (dialog as Remembered)[OPENER] = opener instanceof HTMLElement ? opener : null;
  dialog.returnValue = "";
  dialog.setAttribute("data-opening", "");
  dialog.showModal();
  requestAnimationFrame(() => dialog.removeAttribute("data-opening"));
  if (dialog.dataset["hvDialog"] === "dialog" && !dialog.querySelector("[autofocus]")) {
    dialog.querySelector<HTMLElement>(FIELD)?.focus();
  }
}

/**
 * Modal dialogs under `root`: `[data-hv-open="<id>"]` opens one,
 * `[data-hv-close]` closes its dialog with the attribute's value as the
 * `returnValue`, and a click on the backdrop closes a `[data-hv-dialog]`
 * without `data-hv-static`. `aria-busy` holds a dialog open, and
 * `closedby="none"` stops Escape. On close, focus goes back to the opener
 * and the dialog fires a bubbling `hv-dialog-close` with `{ returnValue }`.
 */
export function dialogs(root: Document | HTMLElement = document): Cleanup {
  return once(root, "dialog", () => {
    let pressedOutside = false;
    const outside = (dialog: HTMLDialogElement, event: MouseEvent) => {
      const box = dialog.getBoundingClientRect();
      return event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom;
    };
    const bubbling = listen(root, {
      pointerdown(event) {
        pressedOutside = managed(event.target) && outside(event.target, event);
      },
      click(event) {
        const target = event.target as Element;
        const opener = target.closest<HTMLElement>("[data-hv-open]");
        const closer = target.closest<HTMLElement>("[data-hv-close]");
        if (opener) {
          const dialog = (root.ownerDocument ?? (root as Document)).getElementById(opener.dataset["hvOpen"] ?? "");
          if (!(dialog instanceof HTMLDialogElement)) return;
          event.preventDefault();
          openDialog(dialog, opener);
        } else if (closer) {
          const dialog = closer.closest("dialog");
          if (!dialog?.open || busy(dialog) || closer.getAttribute("aria-disabled") === "true") return;
          event.preventDefault();
          dialog.close(closer.dataset["hvClose"] ?? "");
        } else if (managed(target) && pressedOutside && outside(target, event)) {
          if (!target.hasAttribute("data-hv-static") && !locked(target)) target.close();
        }
        pressedOutside = false;
      },
      keydown(event) {
        if (event.key !== "Escape") return;
        const dialog = (event.target as Element).closest("dialog");
        if (managed(dialog) && locked(dialog)) event.preventDefault();
      },
    });
    const capturing = listen(
      root,
      {
        // A link that opens a dialog doesn't navigate, even for a router that listens before this.
        click(event) {
          const link = event.target instanceof Element ? event.target.closest<HTMLElement>("a[data-hv-open], area[data-hv-open]") : null;
          if (link && link.ownerDocument.getElementById(link.dataset["hvOpen"] ?? "") instanceof HTMLDialogElement) event.preventDefault();
        },
        cancel(event) {
          if (managed(event.target) && locked(event.target)) event.preventDefault();
        },
        close(event) {
          const dialog = event.target;
          if (!(dialog instanceof HTMLDialogElement) || !(managed(dialog) || OPENER in dialog)) return;
          const opener = (dialog as Remembered)[OPENER];
          delete (dialog as Remembered)[OPENER];
          if (opener?.isConnected) opener.focus();
          dialog.dispatchEvent(
            new CustomEvent<DialogClose>("hv-dialog-close", { bubbles: true, detail: { returnValue: dialog.returnValue } }),
          );
        },
      },
      { capture: true },
    );
    return all(bubbling, capturing);
  });
}
