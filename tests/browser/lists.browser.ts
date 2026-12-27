import { expect, test, type Page } from "@playwright/test";

const shown = (page: Page) =>
  page.evaluate(() => [...document.querySelectorAll<HTMLElement>(".lexicon-cards [data-nsid]:not([hidden])")].map((el) => el.dataset["nsid"]?.replace("games.example.", "")));

test.describe("a list's toolbar", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test.beforeEach(async ({ page }) => {
    await page.goto("/shell/lexicons/");
  });

  test("sorts by a field and a direction, and labels both", async ({ page }) => {
    expect(await shown(page)).toEqual(["achievement", "getGame", "listGames", "player", "score", "submitScore"]);
    await page.click("#lexicon-list-sort-button");
    await page.click("#lexicon-list-sort-list [value=records]");
    await page.click("[data-hv-list-direction]");
    expect((await shown(page)).slice(0, 3)).toEqual(["score", "achievement", "player"]);
    await expect(page.locator("#lexicon-list-sort-button")).toHaveText("Sort: Records");
    await expect(page.locator("[data-hv-list-direction]")).toHaveAttribute("aria-label", "Descending; switch to ascending");
  });

  test("filters by keyboard, counts what's set, and clears with focus kept in the panel", async ({ page }) => {
    await page.click("[data-hv-list-toggle]");
    await page.click("#lexicon-list-filters-kind-button");
    for (let i = 0; i < 3; i++) await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    expect(await shown(page)).toEqual(["achievement", "player", "score"]);
    await expect(page.locator("[data-hv-list-toggle]")).toHaveText("Filters (1)");
    await expect(page.locator("#lexicon-count")).toHaveText("3 lexicons");
    await page.fill("#lexicon-list-filters-records-min", "5000");
    expect(await shown(page)).toEqual(["achievement", "score"]);
    await page.click("[data-hv-list-clear] button");
    expect(await shown(page)).toHaveLength(6);
    await expect(page.locator("[data-hv-list-toggle]")).toHaveText("Filters");
    expect(await page.evaluate(() => document.querySelector("#lexicon-list-filters")?.contains(document.activeElement))).toBe(true);
  });

  test("search narrows the list, and Clear empties it and refocuses", async ({ page }) => {
    await page.fill("#lexicon-search", "score");
    expect(await shown(page)).toEqual(["score", "submitScore"]);
    await expect(page.locator(".hv-search-clear")).toBeVisible();
    await page.click(".hv-search-clear");
    await expect(page.locator("#lexicon-search")).toHaveValue("");
    await expect(page.locator("#lexicon-search")).toBeFocused();
    expect(await shown(page)).toHaveLength(6);
    await expect(page.locator(".hv-search-clear")).toBeHidden();
  });

  test("the view toggle shows a table, names what it does next, and keeps the choice", async ({ page }) => {
    await page.click("[data-hv-view-toggle]");
    await expect(page.locator(".lexicon-table")).toBeVisible();
    await expect(page.locator(".lexicon-cards")).toBeHidden();
    await expect(page.locator("[data-hv-view-toggle]")).toHaveAttribute("aria-label", "Show lexicons as cards");
    await page.reload();
    await expect(page.locator(".lexicon-table")).toBeVisible();
  });
});

test.describe("a code block", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("copies its code without a trailing newline, then says so", async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.goto("/shell/scripts/");
    await page.click("[data-hv-copy]");
    await expect(page.locator("[data-hv-copy-said]")).toHaveText("Copied");
    await expect(page.locator("[data-hv-copy]")).toHaveAttribute("data-copied", "");
    const copied = await page.evaluate(() => navigator.clipboard.readText());
    expect(copied.startsWith("local game")).toBe(true);
    expect(copied.endsWith("\n")).toBe(false);
  });

  test("copies text the page promises later instead, showing that it's waiting until then", async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.goto("/shell/scripts/");
    await page.evaluate(() =>
      document.addEventListener("hv-copy", (event) => (event.detail.value = new Promise((resolve) => setTimeout(() => resolve("# getGame"), 600)))),
    );
    const button = page.locator("[data-hv-copy]");
    await button.click();
    await expect(button).toHaveAttribute("aria-busy", "true");
    await expect(button.locator('[data-icon="pending"]')).toBeVisible();
    await expect(button.locator('[data-icon="copy"]')).toBeHidden();
    await expect(page.locator("[data-hv-copy-said]")).toHaveText("Copied");
    await expect(button).not.toHaveAttribute("aria-busy");
    await expect(button.locator('[data-icon="pending"]')).toBeHidden();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe("# getGame");
  });

  test("without the clipboard API, copies from a selection within the press, keeping its tooltip", async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.goto("/shell/scripts/");
    await page.evaluate(() => {
      Reflect.set(window, "kept", navigator.clipboard);
      Object.defineProperty(Navigator.prototype, "clipboard", { get: () => undefined, configurable: true });
    });
    await page.click("[data-hv-copy]");
    await expect(page.locator("[data-hv-copy-said]")).toHaveText("Copied");
    await expect(page.locator("[data-hv-copy]")).toBeFocused();
    await expect(page.locator(".hv-tooltip")).toBeVisible();
    const copied = await page.evaluate(() => (Reflect.get(window, "kept") as Clipboard).readText());
    expect(copied.startsWith("local game")).toBe(true);
  });

  test("keeps a hovered button's tooltip when focus leaves it", async ({ page }) => {
    await page.goto("/shell/scripts/");
    await page.hover("[data-hv-copy]");
    await expect(page.locator(".hv-tooltip")).toBeVisible();
    await page.evaluate(() => {
      document.querySelector<HTMLElement>("[data-hv-copy]")?.focus();
      const elsewhere = document.createElement("input");
      document.body.append(elsewhere);
      elsewhere.focus({ preventScroll: true });
    });
    await expect(page.locator(".hv-tooltip")).toBeVisible();
  });

  test("with nothing to copy, says it couldn't and leaves the clipboard alone", async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.goto("/shell/scripts/");
    await page.evaluate(() => navigator.clipboard.writeText("kept"));
    await page.evaluate(() => document.querySelector("[data-hv-copy]")?.setAttribute("data-hv-copy", ""));
    await page.click("[data-hv-copy]");
    await expect(page.locator("[data-hv-copy-said]")).toHaveText("Couldn't copy");
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe("kept");
  });

  test("leaves its line numbers out of a selection", async ({ page }) => {
    await page.goto("/shell/scripts/");
    const selected = await page.evaluate(() => {
      const range = document.createRange();
      const code = document.querySelector(".hv-code code");
      if (!code) return "";
      range.selectNodeContents(code);
      const selection = getSelection();
      selection?.removeAllRanges();
      selection?.addRange(range);
      return selection?.toString() ?? "";
    });
    expect(selected.startsWith("local game")).toBe(true);
  });

  test("sets its lines in Space Mono, not the browser's monospace", async ({ page }) => {
    await page.goto("/shell/scripts/");
    const family = await page.locator(".hv-code-line").first().evaluate((el) => getComputedStyle(el).fontFamily);
    expect(family).toMatch(/^"?Space Mono/);
  });

  test("a wide search fills its toolbar", async ({ page }) => {
    await page.goto("/shell/scripts/");
    const [search, toolbar] = await page.evaluate(() =>
      [".hv-search--wide", ".hv-toolbar"].map((s) => Math.round(document.querySelector(s)?.getBoundingClientRect().width ?? 0)),
    );
    expect(search).toBe(toolbar);
  });
});

for (const colorScheme of ["dark", "light"] as const) {
  test.describe(`on a phone, ${colorScheme}`, () => {
    test.use({ viewport: { width: 390, height: 844 }, colorScheme });

    test("the toolbar's search takes its own row", async ({ page }) => {
      await page.goto("/shell/lexicons/");
      const [search, toolbar] = await page.evaluate(() =>
        [".hv-search", ".hv-toolbar"].map((s) => Math.round(document.querySelector(s)?.getBoundingClientRect().width ?? 0)),
      );
      expect(search).toBe(toolbar);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
    });
  });
}

test("the site header sizes its logotype by height", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  const height = await page.evaluate(() => Math.round(document.querySelector(".hv-site-home .hv-logotype")?.getBoundingClientRect().height ?? 0));
  expect(height).toBe(26);
});

test("the theme switch shows the stored choice as soon as it's parsed", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("hv-theme", "light"));
  await page.route("**/*.js", (route) => (route.request().url().includes("theme-switch-init") ? route.continue() : route.abort()));
  await page.goto("/");
  await expect(page.locator('[data-hv-theme-switch] input[value="light"]').first()).toBeChecked();
});

test("the view toggle shows the kept view before the page's scripts run", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.addInitScript(() => localStorage.setItem("hv.view.lexicons", "table"));
  await page.route("**/*.js", (route) => (route.request().url().includes("view-toggle-init") ? route.continue() : route.abort()));
  await page.goto("/shell/lexicons/");
  await expect(page.locator("#lexicon-view")).toHaveAttribute("data-view", "table");
  await expect(page.locator("[data-hv-view-toggle]")).toHaveAttribute("aria-label", "Show lexicons as cards");
});

test("a site's own rule still places the header's actions between 640 and 800px", async ({ page }) => {
  await page.setViewportSize({ width: 720, height: 800 });
  await page.goto("/");
  await page.addStyleTag({ content: ".hv-root .hv-site-nav + .hv-site-actions { margin-left: auto; }" });
  const gap = await page.evaluate(() => {
    const inner = document.querySelector(".hv-site-header-inner");
    const actions = document.querySelector(".hv-site-actions");
    if (!inner || !actions) return NaN;
    return Math.round(inner.getBoundingClientRect().right - parseFloat(getComputedStyle(inner).paddingRight) - actions.getBoundingClientRect().right);
  });
  expect(gap).toBe(0);
  expect(await page.evaluate(() => getComputedStyle(document.querySelector(".hv-site-actions") ?? document.body).marginLeft)).not.toBe("0px");
});

test("a stacked table reads its labels once", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => localStorage.setItem("hv.view.lexicons", "table"));
  await page.goto("/shell/lexicons/");
  const cell = page.getByRole("cell", { name: "query" }).first();
  await expect(cell).toBeVisible();
  const snapshot = await page.locator(".hv-table--stack tbody tr").first().ariaSnapshot();
  expect(snapshot).not.toContain("nsid");
});

test("the test server serves the built playground and nothing above it", async ({ request }) => {
  expect((await request.get("/")).status()).toBe(200);
  for (const path of ["/..%2f..%2fpackage.json", "/%2e%2e/%2e%2e/package.json", "/..%5c..%5cpackage.json"]) {
    expect((await request.get(path)).status()).toBe(404);
  }
});
