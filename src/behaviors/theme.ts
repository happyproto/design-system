import { listen, once, type Cleanup } from "./lifecycle.js";

export type ThemeChoice = "system" | "light" | "dark";
export const DEFAULT_THEME_KEY = "hv-theme";

const isChoice = (value: unknown): value is ThemeChoice =>
  value === "system" || value === "light" || value === "dark";

export function getTheme(key: string = DEFAULT_THEME_KEY): ThemeChoice {
  try {
    const stored = localStorage.getItem(key);
    return isChoice(stored) ? stored : "system";
  } catch {
    return "system";
  }
}

/** Stores the choice and paints it. System clears `data-theme`, so the CSS follows the OS. */
export function setTheme(choice: ThemeChoice, key: string = DEFAULT_THEME_KEY): void {
  try {
    if (choice === "system") localStorage.removeItem(key);
    else localStorage.setItem(key, choice);
  } catch {}
  if (choice === "system") delete document.documentElement.dataset["theme"];
  else document.documentElement.dataset["theme"] = choice;
}

const SWITCH = "[data-hv-theme-switch]";

/**
 * Checks each `[data-hv-theme-switch]` radio that matches the stored choice,
 * and stores a new one on change, keeping every switch on the page in step.
 */
export function themeSwitch(root: Document | HTMLElement = document): Cleanup {
  return once(root, "theme-switch", () => {
    const sync = () => {
      for (const group of root.querySelectorAll<HTMLElement>(SWITCH)) {
        const choice = getTheme(group.dataset["key"]);
        for (const radio of group.querySelectorAll<HTMLInputElement>('input[type="radio"]')) {
          radio.checked = radio.value === choice;
        }
      }
    };
    sync();
    return listen(root, {
      change(event) {
        const radio = event.target;
        if (!(radio instanceof HTMLInputElement) || !isChoice(radio.value)) return;
        const group = radio.closest<HTMLElement>(SWITCH);
        if (!group) return;
        setTheme(radio.value, group.dataset["key"]);
        sync();
      },
    });
  });
}
