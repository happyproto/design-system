import { expect, test } from "@playwright/test";

const height = (el: Element) => Math.round(el.getBoundingClientRect().height);

test.describe("on a wide screen", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("one 57px row with every link and button, and no menu button", async ({ page }) => {
    await page.goto("/top-bar/");
    const bar = page.locator("[data-hv-top-bar]");
    expect(await bar.evaluate(height)).toBe(57);
    await expect(page.locator("[data-hv-top-bar-toggle]")).toBeHidden();
    await expect(bar.getByRole("link", { name: "Docs" })).toHaveAttribute("aria-current", "page");
    for (const name of ["Pricing", "Blog", "FAQ", "Log in", "Start free trial: go to sign up"]) await expect(bar.getByRole("link", { name })).toBeVisible();
  });

  test("a section adds a 44px row, and the page's top bar height counts it", async ({ page }) => {
    await page.goto("/top-bar/section/");
    const bar = page.locator("[data-hv-top-bar]");
    expect(await bar.evaluate(height)).toBe(102);
    expect(await bar.locator(".hv-top-bar-section-inner").evaluate(height)).toBe(44);
    expect(await page.evaluate(() => getComputedStyle(document.body).getPropertyValue("--hv-topbar-h").trim())).toBe("102px");
    await expect(page.getByRole("navigation", { name: "Conformance" }).getByRole("link", { name: "Results" })).toHaveAttribute("aria-current", "page");
  });

  test("the account link says Dashboard before any script of the page's own runs", async ({ page, context }) => {
    await context.addCookies([{ name: "hp_signed_in", value: "1", url: "http://127.0.0.1:5291" }]);
    await page.goto("/top-bar/");
    await expect(page.locator("[data-hv-top-bar]").getByRole("link", { name: "Dashboard" })).toBeVisible();
  });
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("the links fold into a menu that opens and closes from the keyboard", async ({ page, browserName }) => {
    await page.goto("/top-bar/section/");
    const toggle = page.getByRole("button", { name: "Menu" });
    const pricing = page.getByRole("link", { name: "Pricing" });
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    await expect(pricing).toBeHidden();
    await toggle.focus();
    await page.keyboard.press("Enter");
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
    await expect(pricing).toBeVisible();
    if (browserName === "webkit") await pricing.focus();
    else await page.keyboard.press("Tab");
    await expect(pricing).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(pricing).toBeHidden();
    await expect(toggle).toBeFocused();
  });

  test("every target in the bar and the open menu is at least 44px tall", async ({ page }) => {
    await page.goto("/top-bar/section/");
    await page.getByRole("button", { name: "Menu" }).click();
    const short = await page.evaluate(() =>
      [...document.querySelectorAll<HTMLElement>("[data-hv-top-bar] :is(a, button)")]
        .filter((el) => el.checkVisibility() && !el.matches(".hv-button, .hv-site-skip"))
        .filter((el) => el.getBoundingClientRect().height < 44)
        .map((el) => el.textContent?.trim() || el.getAttribute("aria-label")),
    );
    expect(short).toEqual([]);
  });

  test("following a link or widening the window closes the menu", async ({ page }) => {
    await page.goto("/top-bar/section/");
    const toggle = page.getByRole("button", { name: "Menu" });
    await toggle.click();
    await page.setViewportSize({ width: 1024, height: 844 });
    await expect(toggle).toBeHidden();
    await page.evaluate(() => new Promise(requestAnimationFrame));
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    await toggle.click();
    await page.evaluate(() => document.addEventListener("click", (event) => event.preventDefault()));
    await page.getByRole("link", { name: "Pricing" }).click();
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
  });
});

test.describe("at 320px", () => {
  test.use({ viewport: { width: 320, height: 640 } });

  for (const path of ["/top-bar/", "/top-bar/section/"]) {
    test(`${path} doesn't scroll sideways, open or closed`, async ({ page }) => {
      await page.goto(path);
      const wide = () => page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
      expect(await wide()).toBe(false);
      expect(await page.locator("[data-hv-top-bar] .hv-site-header-inner").evaluate(height)).toBe(56);
      await page.getByRole("button", { name: "Menu" }).click();
      expect(await wide()).toBe(false);
    });
  }
});

for (const width of [700, 839, 840, 960]) {
  test.describe(`at ${width}px`, () => {
    test.use({ viewport: { width, height: 640 } });

    test("the bar with a section fits on one row without scrolling sideways", async ({ page }) => {
      await page.goto("/top-bar/section/");
      expect(await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)).toBe(false);
      await expect(page.getByRole("button", { name: "Menu" })).toBeVisible({ visible: width < 840 });
    });
  });
}

for (const width of [390, 320]) {
  test.describe(`a section at ${width}px`, () => {
    test.use({ viewport: { width, height: 844 } });

    test("its links stay visible and uncovered with the menu open or closed", async ({ page }) => {
      await page.goto("/top-bar/section/");
      const uncovered = () =>
        page.evaluate(() =>
          [...document.querySelectorAll<HTMLElement>(".hv-top-bar-section-nav a")].map((link) => {
            const box = link.getBoundingClientRect();
            const hit = document.elementFromPoint(box.left + Math.min(box.width / 2, 20), box.top + box.height / 2);
            return hit === link || link.contains(hit);
          }),
        );
      expect(await uncovered()).toEqual([true, true, true]);
      await page.getByRole("button", { name: "Menu" }).click();
      expect(await uncovered()).toEqual([true, true, true]);
    });
  });
}
