/**
 * Gates for HappyUI (src/happyui). HappyUI is gated at WCAG AA: 4.5:1 for
 * text, 3:1 for control boundaries (Trezy, Dec 10). The --hp-* palette keeps
 * its AAA gate in contrast.test.ts.
 */
import { describe, expect, test } from "bun:test";
import { converter, parse } from "culori";
import { readFileSync } from "node:fs";
import { rootScoped } from "../scripts/build-happyui";
import { declarations, extractBlock, stripComments } from "./support/css";

const read = (path: string) => readFileSync(new URL(path, import.meta.url), "utf8");
const tokens = stripComments(read("../src/happyui/tokens.css"));
const styles = stripComments(read("../src/happyui/base.css") + read("../src/happyui/components.css"));

type Theme = Record<string, string>;

/** The body of the one rule that opens a line with `indent` then `selector`. */
function block(css: string, selector: string, indent = ""): string {
  const opener = `\n${indent}${selector} {`;
  const at = css.indexOf(opener);
  if (at === -1 || css.indexOf(opener, at + 1) !== -1) {
    throw new Error(`expected exactly one \`${selector}\` rule`);
  }
  const open = at + opener.length;
  return css.slice(open, css.indexOf("}", open));
}

function declared(body: string): Theme {
  const out: Theme = {};
  for (const m of body.matchAll(/(--hv-[\w-]+)\s*:\s*([^;]+);/g)) out[m[1]!] = m[2]!.trim();
  return out;
}

const dark = declared(block(tokens, ".hv-root,\n.hv-theme-dark"));
const lightOverrides = declared(block(tokens, ':root[data-theme="light"] .hv-root'));
const lightSystem = declared(block(tokens, ':root:not([data-theme="dark"]) .hv-root', "  "));
const themes: Record<string, Theme> = { dark, light: { ...dark, ...lightOverrides } };

function resolve(theme: Theme, name: string): string {
  let value = theme[name];
  for (let hops = 0; value?.startsWith("var("); hops++) {
    if (hops > 5) throw new Error(`${name} doesn't resolve`);
    value = theme[/var\((--hv-[\w-]+)\)/.exec(value)![1]!];
  }
  if (!value) throw new Error(`${name} isn't declared`);
  return value;
}

const toRgb = converter("rgb");

function luminance(color: string): number {
  const parsed = parse(color);
  const rgb = parsed && toRgb(parsed);
  if (!rgb) throw new Error(`not a colour: ${color}`);
  const channel = (c: number) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * channel(rgb.r) + 0.7152 * channel(rgb.g) + 0.0722 * channel(rgb.b);
}

function ratio(a: string, b: string): number {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p) as [number, number];
  return (x + 0.05) / (y + 0.05);
}

const TEXT = ["--hv-fg", "--hv-muted", "--hv-accent", "--hv-success-text", "--hv-danger-text", "--hv-warning-text"];
const GROUNDS = ["--hv-bg", "--hv-surface", "--hv-raised", "--hv-well"];
const PAIRS: [string, string][] = [
  ["--hv-accent-surface-fg", "--hv-accent-surface"],
  ["--hv-accent-fg", "--hv-accent-fill"],
  ["--hv-badge-fg", "--hv-badge"],
  ["--hv-success-text", "--hv-success-surface"],
  ["--hv-warning-text", "--hv-warning-surface"],
  ["--hv-danger-text", "--hv-danger-surface"],
];
const CHART = ["--hv-chart-1", "--hv-chart-2", "--hv-chart-3", "--hv-chart-4", "--hv-chart-5", "--hv-chart-6"];
const BOUNDARIES: [string, string][] = [
  ["--hv-input-border", "--hv-bg"],
  ["--hv-input-border", "--hv-surface"],
  ["--hv-focus", "--hv-bg"],
  ["--hv-focus", "--hv-surface"],
];

describe("HappyUI contrast (AA)", () => {
  for (const [name, theme] of Object.entries(themes)) {
    for (const fg of TEXT) {
      for (const bg of GROUNDS) {
        test(`${name}: ${fg} on ${bg} is at least 4.5:1`, () => {
          expect(ratio(resolve(theme, fg), resolve(theme, bg))).toBeGreaterThanOrEqual(4.5);
        });
      }
    }
    for (const [fg, bg] of PAIRS) {
      test(`${name}: ${fg} on ${bg} is at least 4.5:1`, () => {
        expect(ratio(resolve(theme, fg), resolve(theme, bg))).toBeGreaterThanOrEqual(4.5);
      });
    }
    for (const [edge, bg] of BOUNDARIES) {
      test(`${name}: ${edge} against ${bg} is at least 3:1`, () => {
        expect(ratio(resolve(theme, edge), resolve(theme, bg))).toBeGreaterThanOrEqual(3);
      });
    }
    for (const series of CHART) {
      for (const bg of ["--hv-bg", "--hv-surface"]) {
        test(`${name}: ${series} against ${bg} is at least 3:1`, () => {
          expect(ratio(resolve(theme, series), resolve(theme, bg))).toBeGreaterThanOrEqual(3);
        });
      }
    }
  }
});

describe("HappyUI chart series", () => {
  const hp = stripComments(read("../src/tokens.css"));
  const hpThemes = { dark: declarations(extractBlock(hp, '[data-theme="dark"]')), light: declarations(extractBlock(hp, ":root")) };

  test("are the --hp palette's gated values, theme for theme", () => {
    for (const [name, theme] of Object.entries(themes)) {
      const own = CHART.map((series) => resolve(theme, series));
      const gated = CHART.map((_, i) => hpThemes[name as keyof typeof hpThemes][`--hp-color-chart-${i + 1}`]);
      expect(own).toEqual(gated);
    }
  });
});

describe("HappyUI tokens", () => {
  test("the light theme reads the same whether it's picked or followed from the system", () => {
    expect(lightSystem).toEqual(lightOverrides);
  });

  test(".hv-theme-dark stays out of the light theme", () => {
    expect(tokens).not.toMatch(/light[^{]*\.hv-theme-dark/);
  });

  test("every --hv-* the styles use is declared, or set by a behaviour", () => {
    const set = new Set(["--hv-save-bar-h"]);
    const used = new Set([...styles.matchAll(/var\((--hv-[\w-]+)/g)].map((m) => m[1]!));
    const missing = [...used].filter((name) => !(name in dark) && !set.has(name));
    expect(missing).toEqual([]);
  });

  test("the styles name no colour of their own", () => {
    expect(styles.match(/#[0-9a-f]{3,8}\b|\b(?:rgba?|hsla?|oklch|oklab)\(/gi)).toBeNull();
  });

  test("the large button is a 44px target", () => {
    expect(dark["--hv-control-h-lg"]).toBe("44px");
  });

});

describe("HappyUI layout rules", () => {
  test("a section intro line keeps inline content on one line and spaces its paragraphs", () => {
    expect(block(styles, ".hv-section-intro-line")).not.toContain("display");
    expect(block(styles, ".hv-section-intro-line > * + *")).toContain("margin-top: var(--hv-space-2)");
  });

  test("an open drawer locks the page's scroll", () => {
    expect(block(styles, ':where(html:has(.hv-shell[data-drawer="open"]))', "  ")).toContain("overflow: hidden");
  });
});

describe("the root-scoped bundle", () => {
  const scoped = rootScoped(read("../src/happyui/tokens.css") + read("../src/happyui/base.css"));

  test("puts every token and base rule on :root", () => {
    expect(scoped).not.toContain(".hv-root");
  });

  test("keeps the light theme's two triggers", () => {
    expect(scoped).toContain(':root[data-theme="light"] {');
    expect(scoped).toContain(':root:not([data-theme="dark"]) {');
  });
});

describe("HappyUI stacked tables", () => {
  test("stack the same way by viewport and by container", () => {
    const body = (at: string, holding: string) => {
      const open = styles.indexOf("{", styles.lastIndexOf(at, styles.indexOf(holding)));
      let depth = 0;
      for (let i = open; i < styles.length; i++) {
        if (styles[i] === "{") depth++;
        else if (styles[i] === "}" && --depth === 0) return styles.slice(open + 1, i);
      }
      throw new Error(`unbalanced braces after \`${at}\``);
    };
    const byViewport = body("@media (max-width: 720px)", ".hv-table--stack thead");
    const byContainer = extractBlock(styles, "@container hv-table (max-width: 40rem)");
    expect(byViewport).toContain(".hv-table--stack td[data-label]::before");
    expect(byContainer.replaceAll(".hv-table--stack-container", ".hv-table--stack")).toBe(byViewport);
  });
});
