import { expect, test, type Page } from "@playwright/test";

const heights = (page: Page, root: string, selectors: Record<string, string>) =>
  page.evaluate(
    ({ root, selectors }) => {
      const scope = document.querySelector(root)!;
      const height = (selector: string) => {
        const el = scope.querySelector(selector);
        return el ? Math.round(el.getBoundingClientRect().height) : null;
      };
      const token = (name: string) => parseFloat(getComputedStyle(document.querySelector(".hv-root")!).getPropertyValue(name));
      return {
        control: token("--hv-control-h"),
        sm: token("--hv-control-h-sm"),
        lg: token("--hv-control-h-lg"),
        measured: Object.fromEntries(Object.entries(selectors).map(([name, selector]) => [name, height(selector)])),
      };
    },
    { root, selectors },
  );

test("a button, a link button, an icon button, an input, and a select are one control tall", async ({ page }) => {
  await page.goto("/app/");
  const { control, sm, lg, measured } = await heights(page, "main", {
    button: "button.hv-button:not(.hv-button--sm, .hv-button--lg)",
    link: "a.hv-button:not(.hv-button--sm, .hv-button--lg)",
    iconButton: "button.hv-icon-button:not(.hv-icon-button--sm)",
    input: "input.hv-input",
    select: "select.hv-select",
    smallButton: "button.hv-button--sm",
    largeButton: "button.hv-button--lg",
  });
  expect(control).toBe(38);
  expect(measured).toEqual({ button: control, link: control, iconButton: control, input: control, select: control, smallButton: sm, largeButton: lg });
});

test("a toolbar's search, menus, and buttons line up at one height", async ({ page }) => {
  await page.goto("/shell/lexicons/");
  const controls = await page.locator(".hv-toolbar").first().evaluate((toolbar) =>
    [...toolbar.querySelectorAll<HTMLElement>(".hv-input, .hv-button, .hv-icon-button")]
      .filter((el) => el.getClientRects().length > 0)
      .map((el) => Math.round(el.getBoundingClientRect().height)),
  );
  expect(controls.length).toBeGreaterThan(2);
  expect(new Set(controls)).toEqual(new Set([38]));
});
