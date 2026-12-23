import { expect, test, type Page } from "@playwright/test";

const measure = (page: Page, root = "") =>
  page.evaluate((root) => {
    const box = (selector: string) => {
      const rect = document.querySelector(`${root} ${selector}`)?.getBoundingClientRect();
      return rect ? { top: Math.round(rect.top), bottom: Math.round(rect.bottom), left: Math.round(rect.left), right: Math.round(rect.right), height: Math.round(rect.height) } : null;
    };
    const style = (selector: string) => {
      const el = document.querySelector(`${root} ${selector}`);
      if (!el) return null;
      const { fontSize, fontWeight, lineHeight, color, fontFamily } = getComputedStyle(el);
      return { fontSize, fontWeight, lineHeight, color, mono: /^"?Space Mono/.test(fontFamily) };
    };
    const title = document.querySelector(`${root} .hv-page-header-title`);
    const text = [...(title?.childNodes ?? [])].find((node) => node.nodeType === Node.TEXT_NODE);
    const range = document.createRange();
    if (text) range.selectNodeContents(text);
    return {
      header: box(".hv-page-header"),
      heading: box(".hv-page-header-heading"),
      title: { ...box(".hv-page-header-title"), ...style(".hv-page-header-title") },
      textLeft: text ? Math.round(range.getBoundingClientRect().left) : null,
      icon: box(".hv-page-header-title .hv-icon"),
      subtitle: { ...box(".hv-page-header-subtitle"), ...style(".hv-page-header-subtitle") },
      actions: box(".hv-page-header-actions"),
      accent: getComputedStyle(document.body).getPropertyValue("--hv-accent").trim(),
    };
  }, root);

const openJob = async (page: Page) => {
  await page.goto("/app/");
  await page.click('[data-hv-open="job"]');
  const header = page.locator("#job .hv-page-header");
  await expect(header).toBeHidden();
  await header.evaluate((el) => el.removeAttribute("hidden"));
  await expect(header).toBeVisible();
};

test.describe("on a wide screen", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("a list page's header: a 28px glyph, 10px before a 28px semibold title on a 32px line, and its actions at the top right", async ({ page }) => {
    await page.goto("/shell/lexicons/");
    const m = await measure(page);
    expect(m.title).toMatchObject({ fontSize: "28px", fontWeight: "600", lineHeight: "32px", height: 32, color: "rgb(97, 216, 255)", mono: false });
    expect(m.icon).toMatchObject({ height: 28, top: m.title.top! + 2 });
    expect(m.icon!.right - m.icon!.left).toBe(28);
    expect(m.textLeft! - m.icon!.right).toBe(10);
    expect(m.actions).toMatchObject({ top: m.header!.top, right: m.header!.right });
  });

  test("a detail page's header with a title in words: a 40px semibold title, 10px over a 30px mono subtitle, 80px in all", async ({ page }) => {
    await page.goto("/shell/lexicons/games.example.score/");
    const m = await measure(page);
    expect(m.title).toMatchObject({ fontSize: "40px", fontWeight: "600", lineHeight: "40px", height: 40, color: "rgb(244, 245, 246)", mono: false });
    expect(m.subtitle).toMatchObject({ fontSize: "30px", fontWeight: "400", lineHeight: "30px", height: 30, color: "rgb(188, 190, 192)", mono: true });
    expect(m.subtitle.top! - m.title.bottom!).toBe(10);
    expect(m.heading!.height).toBe(80);
    expect(m.icon).toBeNull();
    expect(m.actions).toMatchObject({ top: m.header!.top, right: m.header!.right });
  });
  test("a sheet's page header: a 16px semibold h3 over a 14px mono subtitle, both on 20px lines, centered on its actions", async ({ page }) => {
    await openJob(page);
    expect(await page.locator("#job .hv-page-header-title").evaluate((el) => el.tagName)).toBe("H3");
    const m = await measure(page, "#job");
    expect(m.title).toMatchObject({ fontSize: "16px", fontWeight: "600", lineHeight: "20px", height: 20, color: "rgb(244, 245, 246)", mono: false });
    expect(m.subtitle).toMatchObject({ fontSize: "14px", fontWeight: "400", lineHeight: "20px", color: "rgb(188, 190, 192)", mono: true });
    expect(m.subtitle.top! - m.title.bottom!).toBe(10);
    expect(Math.abs(m.actions!.top + m.actions!.bottom - (m.heading!.top + m.heading!.bottom))).toBeLessThanOrEqual(1);
    expect(m.actions!.right).toBe(m.header!.right);
  });
});

test.describe("on a narrow screen", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("the actions go under the heading, and a detail page's title steps down", async ({ page }) => {
    await page.goto("/shell/lexicons/games.example.score/");
    const m = await measure(page);
    expect(m.actions!.top).toBeGreaterThan(m.heading!.bottom);
    expect(m.title).toMatchObject({ fontSize: "30px", lineHeight: "30px" });
    expect(m.subtitle).toMatchObject({ fontSize: "16px", lineHeight: "20px" });
  });

  test("a sheet's actions go under its heading, at the start, and its subtitle stays small", async ({ page }) => {
    await openJob(page);
    const m = await measure(page, "#job");
    expect(m.actions!.top).toBeGreaterThan(m.heading!.bottom);
    expect(m.actions!.left).toBe(m.header!.left);
    expect(m.heading!.left).toBe(m.header!.left);
    expect(m.subtitle).toMatchObject({ fontSize: "14px", lineHeight: "20px" });
  });
});
