import { expect, test, type Page } from "@playwright/test";

const measure = (page: Page) =>
  page.evaluate(() => {
    const box = (selector: string) => {
      const rect = document.querySelector(selector)?.getBoundingClientRect();
      return rect ? { top: Math.round(rect.top), bottom: Math.round(rect.bottom), left: Math.round(rect.left), right: Math.round(rect.right), height: Math.round(rect.height) } : null;
    };
    const style = (selector: string) => {
      const el = document.querySelector(selector);
      if (!el) return null;
      const { fontSize, lineHeight, color, fontFamily } = getComputedStyle(el);
      return { fontSize, lineHeight, color, mono: /^"?Space Mono/.test(fontFamily) };
    };
    const title = document.querySelector(".hv-page-header-title");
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
  });

test.describe("on a wide screen", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("a list page's header: a 28px glyph, 10px before a 28px title on a 32px line, and its actions at the top right", async ({ page }) => {
    await page.goto("/shell/lexicons/");
    const m = await measure(page);
    expect(m.title).toMatchObject({ fontSize: "28px", lineHeight: "32px", height: 32, color: "rgb(47, 205, 251)", mono: false });
    expect(m.icon).toMatchObject({ height: 28, top: m.title.top! + 2 });
    expect(m.icon!.right - m.icon!.left).toBe(28);
    expect(m.textLeft! - m.icon!.right).toBe(10);
    expect(m.actions).toMatchObject({ top: m.header!.top, right: m.header!.right });
  });

  test("a detail page's header: a 40px mono title, 10px over a 30px mono subtitle, 80px in all", async ({ page }) => {
    await page.goto("/shell/lexicons/games.example.score/");
    const m = await measure(page);
    expect(m.title).toMatchObject({ fontSize: "40px", lineHeight: "40px", height: 40, color: "rgb(245, 245, 245)", mono: true });
    expect(m.subtitle).toMatchObject({ fontSize: "30px", lineHeight: "30px", height: 30, color: "rgb(164, 164, 164)", mono: true });
    expect(m.subtitle.top! - m.title.bottom!).toBe(10);
    expect(m.heading!.height).toBe(80);
    expect(m.icon).toBeNull();
    expect(m.actions).toMatchObject({ top: m.header!.top, right: m.header!.right });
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
});
