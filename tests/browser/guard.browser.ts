import { expect, test, type Page } from "@playwright/test";

const question = (page: Page) => page.locator("dialog[data-hv-unsaved][open]");
const unsaved = (page: Page) => page.locator("[data-hv-save-bar][data-unsaved]");
const scrollY = (page: Page) => page.evaluate(() => Math.round(window.scrollY));

const dirty = async (page: Page) => {
  await page.fill('#client input[name="name"]', "Changed client");
  await expect(unsaved(page)).toHaveCount(1);
};

for (const [width, height] of [
  [1280, 800],
  [390, 844],
] as const) {
  test.describe(`at ${width}px`, () => {
    test.use({ viewport: { width, height } });

    test.beforeEach(async ({ page }) => {
      await page.goto("/app/");
      await dirty(page);
    });

    test("a link to a heading on the page, and Back and Forward over it, don't ask", async ({ page }) => {
      await page.click('a[href="#buttons"]');
      await expect(page).toHaveURL(/\/app\/#buttons$/);
      await expect(question(page)).toHaveCount(0);
      await page.goBack();
      await expect(page).toHaveURL(/\/app\/$/);
      await expect(question(page)).toHaveCount(0);
      await page.goForward();
      await expect(page).toHaveURL(/#buttons$/);
      await expect(question(page)).toHaveCount(0);
      await expect(unsaved(page)).toHaveCount(1);
      await page.click('.hv-site-nav a[href="/shell/"]');
      await expect(question(page)).toHaveCount(1);
    });

    for (const state of ["dirty", "clean"] as const) {
      test(`a disabled menu link stays put without asking, ${state}`, async ({ page }) => {
        if (state === "clean") await page.goto("/app/");
        const before = page.url();
        await page.click("#actions > button");
        await page.click('#actions a[aria-disabled="true"]', { force: true });
        await page.waitForTimeout(300);
        expect(page.url()).toBe(before);
        await expect(question(page)).toHaveCount(0);
      });
    }

    test("focusing the bar's buttons leaves the page where it was, and a field behind the bar scrolls clear", async ({ page }) => {
      const y = await page.evaluate(() => {
        const form = document.querySelector("#client");
        if (!form) return NaN;
        window.scrollTo(0, form.getBoundingClientRect().top + window.scrollY - innerHeight + 250);
        return Math.round(window.scrollY);
      });
      const gap = await page.evaluate(() => Math.round(innerHeight - (document.querySelector(".hv-save-bar")?.getBoundingClientRect().bottom ?? 0)));
      expect(gap).toBe(16);
      await page.focus("[data-hv-save]");
      expect(await scrollY(page)).toBe(y);
      await page.focus("[data-hv-discard]");
      expect(await scrollY(page)).toBe(y);
      const [field, bar] = await page.evaluate(() => {
        const input = document.querySelector<HTMLInputElement>("#collection");
        if (!input) return [NaN, NaN];
        window.scrollTo(0, input.getBoundingClientRect().top + window.scrollY - innerHeight + 20);
        input.focus();
        return [input.getBoundingClientRect().bottom, document.querySelector(".hv-save-bar")?.getBoundingClientRect().top ?? NaN].map(Math.round);
      });
      expect(field).toBeLessThanOrEqual(bar!);
    });

    test("Discard leaves focus at the bar's place, and Shift+Tab goes back into the form", async ({ page }) => {
      await page.focus("[data-hv-discard]");
      await page.keyboard.press("Enter");
      await expect(page.locator("[data-hv-save-settled]")).toBeFocused();
      await page.keyboard.press("Shift+Tab");
      expect(await page.evaluate(() => !!document.activeElement?.closest("#client") && !document.activeElement.closest(".hv-save-bar"))).toBe(true);
    });
  });
}

test("focusing the shell's sticky parts with the bar showing leaves the page where it was", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 600 });
  await page.goto("/shell/general/");
  await page.evaluate(() => {
    const block = document.createElement("div");
    block.style.height = "1600px";
    document.querySelector("#hv-main")?.append(block);
  });
  await page.fill('#general input[name="name"]', "renamed-instance");
  await expect(unsaved(page)).toHaveCount(1);
  await page.evaluate(() => window.scrollTo(0, 600));
  await page.focus(".hv-sidebar a.brand");
  expect(await scrollY(page)).toBe(600);
});

test("a bar that only shares the class leaves the page's controls alone, and a SaveBar's doesn't", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 600 });
  await page.goto("/shell/general/");
  const margin = () => page.evaluate(() => getComputedStyle(document.querySelector('#general input[name="domain"]') ?? document.body).scrollMarginBottom);
  await page.evaluate(() => {
    const bar = document.createElement("div");
    bar.className = "hv-save-bar";
    document.querySelector("#hv-main")?.append(bar);
  });
  expect(await margin()).toBe("0px");
  await page.fill('#general input[name="name"]', "renamed-instance");
  await expect(unsaved(page)).toHaveCount(1);
  expect(await margin()).not.toBe("0px");
});
