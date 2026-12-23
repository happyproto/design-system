import { expect, test, type Page } from "@playwright/test";

const tall = (page: Page) =>
  page.evaluate(() => {
    const block = document.createElement("div");
    block.innerHTML = Array.from({ length: 12 }, (_, i) => `<p style="margin:0 0 240px"><button type="button" id="b${i}">Button ${i}</button></p>`).join("");
    document.querySelector("#hv-main")?.append(block);
  });
const scrollY = (page: Page) => page.evaluate(() => Math.round(window.scrollY));
const topbarBottom = (page: Page) => page.evaluate(() => Math.round(document.querySelector(".hv-topbar")?.getBoundingClientRect().bottom ?? NaN));
const top = (page: Page, selector: string) => page.evaluate((s) => Math.round(document.querySelector(s)?.getBoundingClientRect().top ?? NaN), selector);

test.describe("on a wide screen", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test.beforeEach(async ({ page }) => {
    await page.goto("/shell/lexicons/");
    await tall(page);
  });

  test("the root has no scroll padding", async ({ page }) => {
    expect(await page.evaluate(() => getComputedStyle(document.documentElement).scrollPaddingTop)).toBe("auto");
  });

  test("closing the account menu with Escape keeps the scroll", async ({ page }) => {
    await page.evaluate(() => window.scrollTo(0, 500));
    await page.click("#account-button");
    await page.keyboard.press("Escape");
    expect(await scrollY(page)).toBe(500);
  });

  test("Shift+Tab into the top bar keeps the scroll", async ({ page }) => {
    await page.evaluate(() => window.scrollTo(0, 500));
    await page.evaluate(() => document.querySelector<HTMLElement>("#account-button")?.focus({ preventScroll: true }));
    await page.keyboard.press("Shift+Tab");
    expect(await scrollY(page)).toBe(500);
  });

  test("Tab to a control under the top bar scrolls it clear", async ({ page }) => {
    await page.evaluate(() => {
      const next = document.querySelector("#b4");
      if (next) window.scrollTo(0, window.scrollY + next.getBoundingClientRect().top - 20);
      document.querySelector<HTMLElement>("#b3")?.focus({ preventScroll: true });
    });
    await page.keyboard.press("Tab");
    expect(await top(page, "#b4")).toBeGreaterThanOrEqual(await topbarBottom(page));
  });

  test("Shift+Tab to a control above the fold lands clear of the top bar", async ({ page }) => {
    await page.evaluate(() => {
      window.scrollTo(0, 800);
      document.querySelector<HTMLElement>("#b6")?.focus({ preventScroll: true });
    });
    await page.keyboard.press("Shift+Tab");
    expect(await top(page, "#b5")).toBeGreaterThanOrEqual(await topbarBottom(page));
  });

  test("a section intro line keeps text, a link, and a full stop on one row, and spaces its paragraphs", async ({ page }) => {
    const lines = await page.evaluate(() => {
      const line = document.createElement("div");
      line.className = "hv-section-intro-line";
      line.innerHTML = 'Every plan runs <a href="#">HappyView</a>.';
      const two = document.createElement("div");
      two.className = "hv-section-intro-line";
      two.innerHTML = "<p>One.</p><p>Two.</p>";
      document.querySelector("#hv-main")?.prepend(line, two);
      const range = document.createRange();
      range.selectNodeContents(line);
      const [a, b] = two.querySelectorAll("p");
      return {
        rows: new Set([...range.getClientRects()].map((r) => Math.round(r.top))).size,
        display: getComputedStyle(line).display,
        gap: a && b ? Math.round(b.getBoundingClientRect().top - a.getBoundingClientRect().bottom) : NaN,
      };
    });
    expect(lines).toEqual({ rows: 1, display: "block", gap: 8 });
  });
});

for (const width of [800, 390]) {
  test.describe(`the drawer at ${width}px`, () => {
    test.use({ viewport: { width, height: 900 } });

    test.beforeEach(async ({ page }) => {
      await page.goto("/shell/lexicons/");
      await tall(page);
      await page.evaluate(() => window.scrollTo(0, 1200));
      await page.click(".hv-menu-toggle");
      await expect(page.locator(".hv-shell")).toHaveAttribute("data-drawer", "open");
    });

    test("locks the page, fills the viewport, and keeps the skip link out of reach", async ({ page }) => {
      const open = await page.evaluate(() => ({
        overflow: getComputedStyle(document.documentElement).overflow,
        skipInert: document.querySelector<HTMLElement>(".hv-skip-link")?.inert,
        height: Math.round(document.querySelector(".hv-sidebar")?.getBoundingClientRect().height ?? 0),
      }));
      expect(open).toEqual({ overflow: "hidden", skipInert: true, height: 900 });
      await page.mouse.move(width - 10, 450);
      await page.mouse.wheel(0, 600);
      await page.waitForTimeout(200);
      expect(await scrollY(page)).toBe(1200);
    });

    test("has a close button screen readers reach", async ({ page }) => {
      const close = page.getByRole("button", { name: "Close the menu" });
      await expect(close).toBeVisible();
      expect(await close.evaluate((el) => el.closest("[inert]") === null)).toBe(true);
    });

    test("keeps Tab inside it", async ({ page }) => {
      const seen = new Set<string>();
      for (let i = 0; i < 40; i++) {
        await page.keyboard.press("Tab");
        seen.add(
          await page.evaluate(() => {
            const el = document.activeElement;
            if (!el || el === document.body) return "body";
            return el.closest(".hv-sidebar") ? "sidebar" : el.classList.contains("hv-skip-link") ? "skip" : el.closest(".hv-main-column") ? "main" : el.tagName;
          }),
        );
      }
      expect(seen.has("skip") || seen.has("main")).toBe(false);
    });

    test("closes from its button, back to the menu button, and unlocks the page where it was", async ({ page }) => {
      await page.focus(".hv-drawer-close");
      await page.keyboard.press("Enter");
      await expect(page.locator(".hv-shell")).not.toHaveAttribute("data-drawer", "open");
      await expect(page.locator(".hv-menu-toggle")).toBeFocused();
      expect(await scrollY(page)).toBe(1200);
      expect(await page.evaluate(() => getComputedStyle(document.documentElement).overflow)).toBe("visible");
    });

    test("closes with Escape without a scroll jump, and nothing scrolls sideways", async ({ page }) => {
      await page.waitForTimeout(250);
      await page.keyboard.press("Escape");
      await expect(page.locator(".hv-shell")).not.toHaveAttribute("data-drawer", "open");
      expect(await scrollY(page)).toBe(1200);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    });
  });
}

test("a stored hidden sidebar never shows on a slow first load", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.addInitScript(() => {
    localStorage.setItem("hv.sidebar.hidden", "1");
    const seen: string[] = [];
    Reflect.set(window, "seen", seen);
    new MutationObserver(() => {
      const aside = document.querySelector(".hv-sidebar");
      if (aside) seen.push(getComputedStyle(aside).display);
    }).observe(document, { childList: true, subtree: true });
  });
  await page.route("**/shell-init*", async (route) => {
    await new Promise((done) => setTimeout(done, 400));
    await route.continue();
  });
  await page.goto("/shell/lexicons/");
  const seen: unknown = await page.evaluate(() => Reflect.get(window, "seen"));
  expect(Array.isArray(seen) && seen.length > 0 && !seen.includes("flex")).toBe(true);
});
