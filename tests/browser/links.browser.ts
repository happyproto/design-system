import { expect, test } from "@playwright/test";

for (const colorScheme of ["dark", "light"] as const) {
  test.describe(`in ${colorScheme}`, () => {
    test.use({ colorScheme });

    test("a link in running text is underlined, and nav, crumb, and button links aren't, even in a sentence", async ({ page }) => {
      await page.goto("/shell/lexicons/games.example.score/");
      const lines = await page.evaluate(() => {
        const main = document.querySelector("main")!;
        main.insertAdjacentHTML("beforeend", '<p id="prose">Read <a href="#">the guide</a> first, or <a class="hv-button" href="#"><span class="hv-button-body">start</span></a>.</p><p class="hv-field-helper" id="helper">See <a href="#">the docs</a>.</p>');
        const line = (selector: string) => {
          const el = document.querySelector(selector);
          return el ? getComputedStyle(el).textDecorationLine : null;
        };
        return {
          prose: line("#prose a:not(.hv-button)"),
          helper: line("#helper a"),
          nav: line("a.hv-nav-item"),
          crumb: line(".hv-breadcrumb a"),
          button: line("#prose a.hv-button"),
        };
      });
      expect(lines).toEqual({ prose: "underline", helper: "underline", nav: "none", crumb: "none", button: "none" });
    });
  });
}
