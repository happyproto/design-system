import { expect, test, type Page } from "@playwright/test";

const MIXED = 'Port to listen on. An unreadable value means <code>3000</code>. <code>config.toml</code>: <code>[dev] port</code>, under <code>dev</code> only. <a href="/app/">More</a>';

const cell = (page: Page, selector: string) =>
  page.evaluate((selector) => {
    const td = document.querySelector<HTMLElement>(selector);
    if (!td) return null;
    const pieces = [...td.querySelectorAll<HTMLElement>("code, a")];
    const stretched = pieces.filter((el) => {
      const style = getComputedStyle(el);
      const text = document.createRange();
      text.selectNodeContents(el);
      const padding = parseFloat(style.paddingLeft) + parseFloat(style.paddingRight);
      return style.display !== "inline" || el.getBoundingClientRect().width > text.getBoundingClientRect().width + padding + 1;
    });
    return {
      display: getComputedStyle(td).display,
      label: [getComputedStyle(td, "::before").display, getComputedStyle(td, "::before").content],
      pieces: pieces.length,
      stretched: stretched.map((el) => el.textContent),
    };
  }, selector);

for (const colorScheme of ["dark", "light"] as const) {
  test.describe(`on a phone, ${colorScheme}`, () => {
    test.use({ viewport: { width: 390, height: 844 }, colorScheme: colorScheme });

    test("a stacked table labels each cell above its value, and nothing scrolls sideways", async ({ page }) => {
      await page.addInitScript(() => localStorage.setItem("hv.view.lexicons", "table"));
      await page.goto("/shell/lexicons/");
      expect(await cell(page, ".hv-table--stack td")).toMatchObject({ display: "block", label: ["block", '"nsid" / ""'] });
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
    });

    test("a stacked cell keeps its text, code, and links in one run", async ({ page }) => {
      await page.addInitScript(() => localStorage.setItem("hv.view.lexicons", "table"));
      await page.goto("/shell/lexicons/");
      await page.evaluate((html) => {
        const td = document.querySelector('.hv-table--stack td[data-label="kind"]');
        if (td) td.innerHTML = html;
      }, MIXED);
      expect(await cell(page, '.hv-table--stack td[data-label="kind"]')).toMatchObject({ display: "block", pieces: 5, stretched: [] });
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
    });

    test("a container-stacked table stacks in a narrow column the same way", async ({ page }) => {
      await page.goto("/");
      expect(await cell(page, '.hv-table--stack-container td[data-label="what it does"]')).toMatchObject({
        display: "block",
        label: ["block", '"what it does" / ""'],
        pieces: 4,
        stretched: [],
      });
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
    });
  });
}

test("a container-stacked table stacks by its column's width, not the viewport's", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  const display = () => page.evaluate(() => getComputedStyle(document.querySelector(".hv-table--stack-container td") ?? document.body).display);
  expect(await display()).toBe("table-cell");
  await page.evaluate(() => document.querySelector<HTMLElement>(".hv-table--stack-container")?.parentElement?.style.setProperty("max-width", "30rem"));
  expect(await display()).toBe("block");
});

for (const [parent, style] of [
  ["a block", "display: block"],
  ["a flex row", "display: flex"],
  ["a column aligned to the start", "display: flex; flex-direction: column; align-items: start"],
] as const) {
  test(`a container-stacked table's wrap fills ${parent}, inside its own margins`, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");
    const widths = await page.evaluate((style) => {
      const wrap = document.querySelector<HTMLElement>(".hv-table--stack-container")?.parentElement;
      const box = document.createElement("div");
      box.style.cssText = style;
      wrap?.before(box);
      if (wrap) {
        wrap.style.marginInline = "12px";
        box.append(wrap);
      }
      return [wrap, box].map((el) => Math.round(el?.getBoundingClientRect().width ?? NaN));
    }, style);
    expect(widths[0]).toBe(widths[1]! - 24);
    expect(await page.evaluate(() => getComputedStyle(document.querySelector(".hv-table--stack-container td") ?? document.body).display)).toBe("table-cell");
  });
}
