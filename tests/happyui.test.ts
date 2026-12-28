/**
 * Gates for HappyUI (src/happyui). HappyUI is gated at WCAG AA: 4.5:1 for
 * text, 3:1 for control boundaries (Trezy, Dec 10), and its reading colours
 * at APCA Lc 60, which WCAG 2 overstates on dark grounds. The --hp-* palette
 * keeps its AAA gate in contrast.test.ts.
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
const themes: { dark: Theme; light: Theme } = { dark, light: { ...dark, ...lightOverrides } };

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

function rgbOf(color: string): { r: number; g: number; b: number } {
  const parsed = parse(color);
  const rgb = parsed && toRgb(parsed);
  if (!rgb) throw new Error(`not a colour: ${color}`);
  return rgb;
}

function luminance(color: string): number {
  const rgb = rgbOf(color);
  const channel = (c: number) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * channel(rgb.r) + 0.7152 * channel(rgb.g) + 0.0722 * channel(rgb.b);
}

function ratio(a: string, b: string): number {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p) as [number, number];
  return (x + 0.05) / (y + 0.05);
}

/** APCA 0.0.98G-4g lightness contrast, as a magnitude. */
function apca(text: string, ground: string): number {
  const screen = (color: string) => {
    const { r, g, b } = rgbOf(color);
    const y = 0.2126729 * r ** 2.4 + 0.7151522 * g ** 2.4 + 0.072175 * b ** 2.4;
    return y > 0.022 ? y : y + (0.022 - y) ** 1.414;
  };
  const [t, g] = [screen(text), screen(ground)];
  const contrast = Math.abs(g > t ? (g ** 0.56 - t ** 0.57) * 1.14 : (g ** 0.65 - t ** 0.62) * 1.14);
  return contrast < 0.1 ? 0 : (contrast - 0.027) * 100;
}

const TEXT = ["--hv-fg", "--hv-fg-secondary", "--hv-muted", "--hv-accent", "--hv-success-text", "--hv-danger-text", "--hv-warning-text"];
const READING = ["--hv-fg", "--hv-fg-secondary", "--hv-muted", "--hv-accent"];
const GROUNDS = ["--hv-bg", "--hv-surface", "--hv-raised", "--hv-well", "--hv-chrome"];
const PAIRS: [string, string][] = [
  ["--hv-accent-surface-fg", "--hv-accent-surface"],
  ["--hv-accent-fg", "--hv-accent-fill"],
  ["--hv-primary-fg", "--hv-primary"],
  ["--hv-primary-hover-fg", "--hv-primary-hover"],
  ["--hv-badge-fg", "--hv-badge"],
  ["--hv-badge-accent-fg", "--hv-badge-accent"],
  ["--hv-success-text", "--hv-success-surface"],
  ["--hv-warning-text", "--hv-warning-surface"],
  ["--hv-danger-text", "--hv-danger-surface"],
];
const CHART = ["--hv-chart-1", "--hv-chart-2", "--hv-chart-3", "--hv-chart-4", "--hv-chart-5", "--hv-chart-6"];
const BOUNDARIES: [string, string][] = [
  ["--hv-input-border", "--hv-bg"],
  ["--hv-input-border", "--hv-surface"],
  ["--hv-input-border", "--hv-raised"],
  ["--hv-focus", "--hv-bg"],
  ["--hv-focus", "--hv-surface"],
  ["--hv-primary", "--hv-bg"],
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

describe("HappyUI badge tones", () => {
  const FILLS = ["--hv-badge", "--hv-badge-accent", "--hv-success-surface", "--hv-warning-surface", "--hv-danger-surface"];
  for (const [name, theme] of Object.entries(themes)) {
    for (const fill of FILLS) {
      test(`${name}: ${fill} is a tint, under 1.3:1 against --hv-surface`, () => {
        expect(ratio(resolve(theme, fill), resolve(theme, "--hv-surface"))).toBeLessThan(1.3);
      });
    }
  }
});

describe("HappyUI contrast (APCA)", () => {
  for (const [name, theme] of Object.entries(themes)) {
    for (const fg of READING) {
      for (const bg of GROUNDS) {
        test(`${name}: ${fg} on ${bg} is at least Lc 60`, () => {
          expect(apca(resolve(theme, fg), resolve(theme, bg))).toBeGreaterThanOrEqual(60);
        });
      }
    }
  }

  test("light: a link is 3:1 from the text around it, so it reads as a link without an underline", () => {
    expect(ratio(resolve(themes.light, "--hv-accent"), resolve(themes.light, "--hv-fg"))).toBeGreaterThanOrEqual(3);
  });
});

/** The px each length in a font or font-size value comes to, em and % against HappyUI's 14px body. */
const UNIT_PX = new Map([["px", 1], ["rem", 16], ["em", 14], ["%", 0.14]]);

function fontPx(value: string): number[] {
  return [...value.replace(/\/\s*[^\s,]+/g, "").matchAll(/(\d*\.?\d+)(px|rem|em|%)/g)].map((m) => Number(m[1]) * (UNIT_PX.get(m[2] ?? "") ?? 0));
}

/** Each rule's selectors and its declarations, innermost rules only. */
function rules(css: string): { selectors: string[]; body: string }[] {
  return [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({
    selectors: (m[1] ?? "").split(",").map((part) => part.trim().replace(/\s+/g, " ")),
    body: m[2] ?? "",
  }));
}

const SIZE = /(?:^|[;\s])font(?:-size)?\s*:\s*([^;]+)/g;
const MONO = /(?:^|[;\s])font(?:-family)?\s*:[^;]*(?:var\(--hv-font-mono\)|Space Mono)/;
const tooSmall = (css: string) => rules(css).filter(({ body }) => [...body.matchAll(SIZE)].some((m) => fontPx(m[1] ?? "").some((px) => px < 12)));
const monoSelectors = (css: string) => rules(css).filter(({ body }) => MONO.test(body)).flatMap(({ selectors }) => selectors);

describe("HappyUI type", () => {
  test("no size token is under 12px", () => {
    const sizes = Object.entries(dark).filter(([name]) => name.startsWith("--hv-text-"));
    expect(sizes.filter(([, value]) => fontPx(value).some((px) => px < 12))).toEqual([]);
  });

  test("no rule sets text under 12px", () => {
    expect(tooSmall(styles)).toEqual([]);
  });

  test("the size check reads px, rem, em, and the font shorthand", () => {
    for (const body of ["font-size: 11px;", "font-size: 0.7rem;", "font-size: 0.8em;", "font: 400 10px/1.2 var(--hv-font-sans);"]) {
      expect(tooSmall(`.x {${body}}`)).toHaveLength(1);
    }
    expect(tooSmall(".x { font: inherit; font-size: clamp(22px, 4vw, 30px); line-height: 1.2; }")).toEqual([]);
  });

  test("Space Mono sets data and code, not words", () => {
    expect(monoSelectors(styles).sort()).toEqual(
      [
        ".hv-root .hv-mono",
        ".hv-row-open",
        ".hv-identity-did",
        ".hv-gate-status code",
        ".hv-site-tag",
        ".hv-page-intro-title--mono",
        ".hv-page-header-title--mono",
        ".hv-page-header-subtitle",
        ".hv-section-intro-eyebrow",
        ".hv-typeahead-detail",
        ".hv-code pre",
        ".hv-code code",
      ].sort(),
    );
  });

  test("the mono check reads the font shorthand and the family's own name", () => {
    expect(monoSelectors(".a { font: 400 12px/1.2 var(--hv-font-mono); } .b { font-family: \"Space Mono\", monospace; } .c { font: inherit; }")).toEqual([".a", ".b"]);
  });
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
