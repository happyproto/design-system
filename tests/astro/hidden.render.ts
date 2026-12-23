// @vitest-environment happy-dom
import { readFileSync } from "node:fs";
import { expect, test } from "vitest";

const css = ["base.css", "components.css"]
  .map((file) => readFileSync(`src/happyui/${file}`, "utf8"))
  .join("\n");

const displayed = [
  ...new Set(
    [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
      .filter(([, , body]) => /(?:^|[;\s])display:(?!\s*none)/.test(body!))
      .flatMap(([, selector]) => [...selector!.matchAll(/\.(hv-[\w-]+)/g)].map((m) => m[1]!)),
  ),
];

test("finds the classes that set a display", () => {
  expect(displayed).toContain("hv-site-section");
  expect(displayed.length).toBeGreaterThan(50);
});

test.each(displayed)("a hidden .%s isn't displayed", (name) => {
  document.body.innerHTML = `<style>${css}</style><div class="hv-root"><div class="${name}" hidden></div></div>`;
  expect(getComputedStyle(document.querySelector(`.${name}`)!).display).toBe("none");
});

test("hidden=until-found is left to the browser", () => {
  document.body.innerHTML = `<style>${css}</style><div class="hv-site"><section class="hv-site-section" hidden="until-found"></section></div>`;
  expect(getComputedStyle(document.querySelector("section")!).display).toBe("grid");
});
