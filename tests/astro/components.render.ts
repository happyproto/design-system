import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { beforeAll, describe, expect, test } from "vitest";
import Callout from "../../src/astro/Callout.astro";
import Crumbs from "../../src/astro/Crumbs.astro";
import Icon from "../../src/astro/Icon.astro";
import Logotype from "../../src/astro/Logotype.astro";
import happyviewLogotype from "../../src/assets/happyview/logotype.svg?raw";
import PageHeader from "../../src/astro/PageHeader.astro";
import PageIntro from "../../src/astro/PageIntro.astro";
import ScrollFade from "../../src/astro/ScrollFade.astro";
import SectionIntro from "../../src/astro/SectionIntro.astro";
import SiteFooter from "../../src/astro/SiteFooter.astro";
import SiteHeader from "../../src/astro/SiteHeader.astro";
import SiteSection from "../../src/astro/SiteSection.astro";
import ThemeSwitch from "../../src/astro/ThemeSwitch.astro";
import { glyph, ICON_ATTRS, icons, icons24, type Icon24Name } from "../../src/behaviors/icons.js";

let container: AstroContainer;
beforeAll(async () => {
  container = await AstroContainer.create();
});

/** HappyProto's page glyphs, ported from its dashboard. */
const pageGlyphs = ["stack", "bars", "globe", "deploy", "card", "bell", "line"] as const satisfies readonly Icon24Name[];

const render = (component: Parameters<AstroContainer["renderToString"]>[0], options?: Parameters<AstroContainer["renderToString"]>[1]) =>
  container.renderToString(component, options);

describe("SiteHeader", () => {
  const links = [
    { key: "a", href: "/a/", label: "A" },
    { key: "b", href: "/b/", label: "B" },
  ];

  test("marks the current link and fills the brand and actions slots", async () => {
    const html = await render(SiteHeader, {
      props: { links, current: "b", tag: "docs" },
      slots: { brand: "<b>Brand</b>", actions: "<a>Go</a>" },
    });
    expect(html).toContain('<a class="hv-site-skip" href="#main">');
    expect(html).toContain('<a class="hv-site-link" href="/b/" aria-current="page">');
    expect(html).not.toContain('href="/a/" aria-current');
    expect(html).toContain('<span class="hv-site-tag">docs</span>');
    expect(html).toContain('<div class="hv-site-actions"><a>Go</a></div>');
    expect(html).toContain('<nav class="hv-site-nav" aria-label="Site">');
  });

  test("takes the skip link's text", async () => {
    const html = await render(SiteHeader, { props: { skipLabel: "Zum Inhalt" }, slots: { brand: "Brand" } });
    expect(html).toContain('<a class="hv-site-skip" href="#main">Zum Inhalt</a>');
  });

  test("wraps its links at 40rem unless told 50rem", async () => {
    expect(await render(SiteHeader, { props: { links } })).toMatch(/^<header class="hv-site-header">/);
    expect(await render(SiteHeader, { props: { links, wrapAt: "50rem" } })).toMatch(/^<header class="hv-site-header" data-wrap-at="50rem">/);
  });

  test("leaves out the nav and the actions when it has none", async () => {
    const html = await render(SiteHeader, { slots: { brand: "Brand" } });
    expect(html).not.toContain("hv-site-nav");
    expect(html).not.toContain("hv-site-actions");
  });
});

test("SiteFooter renders columns, notes and the base row", async () => {
  const html = await render(SiteFooter, {
    props: { columns: [{ label: "Docs", links: [{ href: "/x/", label: "x", note: "new", mono: true }] }] },
    slots: { default: "<p>Base</p>" },
  });
  expect(html).toContain('<p class="hv-site-footer-label">Docs</p>');
  expect(html).toContain('<span class="hv-mono">x</span>');
  expect(html).toContain('<span class="hv-site-footer-note">new</span>');
  expect(html).toContain('<div class="hv-site-footer-base"><p>Base</p></div>');
});

test("Crumbs marks only a trailing crumb without a link as the page", async () => {
  const html = await render(Crumbs, { props: { crumbs: [{ label: "home", href: "/" }, { label: "here" }] } });
  expect(html).toContain('<li><a href="/">home</a></li>');
  expect(html).toContain('<span aria-current="page">here</span>');
});

test("Crumbs sets a mono crumb's label in hv-mono, linked or not", async () => {
  const html = await render(Crumbs, { props: { crumbs: [{ label: "lexicons", href: "/l/" }, { label: "games.example.score", href: "/l/s/", mono: true }, { label: "games.example.score", mono: true }] } });
  expect(html).toContain('<li><a href="/l/">lexicons</a></li>');
  expect(html).toContain('<a href="/l/s/" class="hv-mono">games.example.score</a>');
  expect(html).toContain('<span aria-current="page" class="hv-mono">games.example.score</span>');
});

test("PageIntro renders crumbs, a mono title and a lede", async () => {
  const html = await render(PageIntro, { props: { title: "com.example.thing", mono: true, lede: "Lede", crumbs: [{ label: "a" }] } });
  expect(html).toContain('class="hv-page-intro-title hv-page-intro-title--mono"');
  expect(html).toContain('<p class="hv-page-intro-lede">Lede</p>');
  expect(html).toContain('class="hv-crumbs"');
});

test("PageIntro passes attributes to its h1", async () => {
  const html = await render(PageIntro, { props: { title: "Install", titleProps: { id: "install", class: "extra", "data-pagefind-meta": "title" } } });
  expect(html).toContain('<h1 class="hv-page-intro-title extra" id="install" data-pagefind-meta="title">Install</h1>');
});

test("PageIntro sets its actions beside the h1, and keeps the h1 bare without them", async () => {
  const html = await render(PageIntro, { props: { title: "Install" }, slots: { actions: "<button>Copy</button>" } });
  expect(html).toMatch(/<div class="hv-page-intro-head"><h1 class="hv-page-intro-title">Install<\/h1>\s*<div class="hv-page-intro-actions"><button>Copy<\/button><\/div><\/div>/);
  const bare = await render(PageIntro, { props: { title: "Install" } });
  expect(bare).not.toContain("hv-page-intro-head");
  expect(bare).toMatch(/<header class="hv-page-intro">\s*<h1 class="hv-page-intro-title">Install<\/h1>/);
});

test("PageIntro passes attributes to its crumbs", async () => {
  const html = await render(PageIntro, { props: { title: "Install", crumbs: [{ label: "docs" }], crumbsProps: { "data-pagefind-ignore": "", class: "extra" } } });
  expect(html).toContain('<nav class="hv-crumbs extra" aria-label="Breadcrumb" data-pagefind-ignore>');
});

test("PageHeader puts a list page's glyph in its h1, and its actions beside the heading", async () => {
  const html = await render(PageHeader, { props: { title: "Lexicons", icon: { grid: 24, name: "lexicon" } }, slots: { actions: "<button>Add</button>" } });
  expect(html).toMatch(/^<header class="hv-page-header"><div class="hv-page-header-heading"><h1 class="hv-page-header-title"><svg class="hv-icon"[^>]*>.*<\/svg>Lexicons<\/h1>/);
  expect(html).toContain('<div class="hv-page-header-actions"><button>Add</button></div>');
  expect(html).not.toContain("hv-page-header-subtitle");
});

test("PageHeader draws each of HappyProto's page glyphs before its title", async () => {
  for (const name of pageGlyphs) {
    const html = await render(PageHeader, { props: { title: "Page", icon: { grid: 24, name } } });
    const heading = html.match(/<h1 class="hv-page-header-title">(.*?)<\/h1>/s)?.[1] ?? "";
    expect(heading).toMatch(/^<svg class="hv-icon"[^>]* viewBox="0 0 24 24"/);
    expect(heading).toContain(`<path d="${icons24[name]}"></path></svg>Page`);
  }
});

test("PageHeader's detail page has a mono title, a subtitle with what follows it, and what goes under them", async () => {
  const html = await render(PageHeader, {
    props: { variant: "detail", title: "Score", subtitle: "games.example.score", titleProps: { "data-slot": "title" }, hidden: true, "data-page": "lexicon" },
    slots: { subtitle: "<button>Copy</button>", default: "<p>Meta</p>" },
  });
  expect(html).toMatch(/^<header class="hv-page-header hv-page-header--detail" hidden data-page="lexicon">/);
  expect(html).toContain('<h1 data-slot="title" class="hv-page-header-title hv-page-header-title--mono">Score</h1>');
  expect(html).toMatch(/<p class="hv-page-header-subtitle">\s*games\.example\.score\s*<button>Copy<\/button>\s*<\/p>\s*<p>Meta<\/p>\s*<\/div>\s*<\/header>/);
  expect(html).not.toContain("hv-page-header-actions");
});

test("PageHeader at level 3 is a sheet's: an h3 with the sheet class, a subtitle, actions, and hidden", async () => {
  const html = await render(PageHeader, {
    props: { level: 3, title: "Backfill", subtitle: "job_1", hidden: true },
    slots: { subtitle: "<button>Copy</button>", actions: "<button>Cancel</button>" },
  });
  expect(html).toMatch(/^<header class="hv-page-header hv-page-header--sheet" hidden><div class="hv-page-header-heading"><h3 class="hv-page-header-title">Backfill<\/h3>/);
  expect(html).toMatch(/<p class="hv-page-header-subtitle">\s*job_1\s*<button>Copy<\/button>\s*<\/p>/);
  expect(html).toContain('<div class="hv-page-header-actions"><button>Cancel</button></div>');
  expect(html).not.toContain("hv-page-header--detail");
});

test("PageHeader's mono is a detail page's default, and either way can be set", async () => {
  const words = await render(PageHeader, { props: { variant: "detail", title: "Score", mono: false } });
  expect(words).toContain('<h1 class="hv-page-header-title">Score</h1>');
  const nsid = await render(PageHeader, { props: { title: "games.example.score", mono: true } });
  expect(nsid).toContain('<h1 class="hv-page-header-title hv-page-header-title--mono">games.example.score</h1>');
});

test("SectionIntro renders an h3 with the sub class at level 3", async () => {
  const html = await render(SectionIntro, { props: { id: "s", title: "Sub", level: 3 }, slots: { default: "Line" } });
  expect(html).toContain('<h3 id="s" class="hv-section-intro-title hv-section-intro-title--sub">');
  expect(html).toContain('<div class="hv-section-intro-line">Line</div>');
});

test("SectionIntro keeps a line of text, a link, and a full stop together", async () => {
  const html = await render(SectionIntro, { props: { id: "s", title: "Pricing" }, slots: { default: 'Every plan runs <a href="/x">HappyView</a>.' } });
  expect(html).toContain('<div class="hv-section-intro-line">Every plan runs <a href="/x">HappyView</a>.</div>');
});

test("SectionIntro takes an eyebrow, paragraphs, and classes for itself and its line", async () => {
  const html = await render(SectionIntro, {
    props: { id: "s", title: "Data", eyebrow: "data", class: "lead", lineClass: "wide" },
    slots: { default: "<p>One.</p><p>Two.</p>" },
  });
  expect(html).toMatch(/^<header class="hv-section-intro lead"><p class="hv-section-intro-eyebrow">data<\/p><h2 id="s"/);
  expect(html).toContain('<div class="hv-section-intro-line wide"><p>One.</p><p>Two.</p></div>');
});

test("SiteSection splits 4/8 for true and 5/7 when asked", async () => {
  expect(await render(SiteSection, { props: { split: true } })).toContain('class="hv-site-section hv-site-section--split"');
  expect(await render(SiteSection, { props: { split: "5/7" } })).toContain('class="hv-site-section hv-site-section--split hv-site-section--split-5-7"');
  expect(await render(SiteSection)).toContain('class="hv-site-section"');
});

test("Callout carries its tone and its title as its name", async () => {
  const html = await render(Callout, { props: { title: "Careful", tone: "caution" }, slots: { default: "<p>Body</p>" } });
  expect(html).toContain('<aside class="hv-callout" data-tone="caution" aria-label="Careful">');
});

test("an untitled Callout is named by its tone", async () => {
  const html = await render(Callout, { props: { tone: "tip" }, slots: { default: "<p>Body</p>" } });
  expect(html).toBe('<aside class="hv-callout" data-tone="tip" aria-label="Tip"><div class="hv-callout-body"><p>Body</p></div></aside>');
});

test("Icon is a hidden 16px stroke glyph", async () => {
  const html = await render(Icon, { props: { name: "check" } });
  expect(html).toContain('class="hv-icon"');
  expect(html).toContain('viewBox="0 0 16 16"');
  expect(html).toContain('aria-hidden="true"');
  expect(html).toContain('<path d="M3 8.5l3 3 7-7">');
});

describe("icons on their own grid", () => {
  test("a 16-unit glyph keeps ICON_ATTRS", async () => {
    expect(glyph("check")).toEqual({ attrs: { ...ICON_ATTRS }, d: icons.check });
  });

  test("a 24-unit glyph carries its viewBox and stroke, and a solid one fills", async () => {
    const line = await render(Icon, { props: { grid: 24, name: "menu" } });
    expect(line).toBe(
      '<svg class="hv-icon" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M4 7h16M4 12h16M4 17h16"></path></svg>',
    );
    expect(await render(Icon, { props: { grid: 24, name: "more" } })).toContain('stroke-width="3"');
    const solid = await render(Icon, { props: { grid: 24, name: "caret" } });
    expect(solid).toContain('fill="currentColor" stroke="none"');
    expect(await render(Icon, { props: { grid: 24, name: "bolt" } })).toContain('fill="currentColor" stroke="none"');
  });

  test("HappyProto's page glyphs draw on the 24 grid at its 1.75 stroke", async () => {
    for (const name of pageGlyphs) {
      const html = await render(Icon, { props: { grid: 24, name } });
      expect(html).toContain('viewBox="0 0 24 24"');
      expect(html).toContain('fill="none" stroke="currentColor" stroke-width="1.75"');
      expect(html).toContain(`<path d="${icons24[name]}">`);
    }
  });

  test("a name in both sets draws the set it comes from", async () => {
    expect(await render(Icon, { props: { name: "menu" } })).toContain(`viewBox="0 0 16 16"`);
    expect(await render(Icon, { props: { name: "menu" } })).toContain(`<path d="${icons.menu}">`);
    expect(await render(Icon, { props: { grid: 24, name: "menu" } })).toContain(`<path d="${icons24.menu}">`);
  });

  test("the Figma file's grid and monitor keep its 2.25 stroke", async () => {
    for (const name of ["grid", "monitor"] as const) {
      const html = await render(Icon, { props: { grid: 24, name } });
      expect(html).toContain('viewBox="0 0 24 24"');
      expect(html).toContain('stroke-width="2.25"');
      expect(html).toContain(`<path d="${icons24[name].d}">`);
    }
  });

  test("names are kebab-case with no grid suffix", () => {
    for (const name of [...Object.keys(icons), ...Object.keys(icons24)]) expect(name).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
    for (const name of Object.keys(icons24)) expect(name).not.toMatch(/-24$/);
  });
});

test("Logotype draws its mark inline, named by alt", async () => {
  const svg = '<svg viewBox="0 0 10 10"><path fill="currentColor" d="M0 0h10v10z"/></svg>';
  const html = await render(Logotype, { props: { svg, alt: 'A "B" & <C>', class: "wide" } });
  expect(html).toBe('<svg class="hv-logotype wide" role="img" aria-label="A &#34;B&#34; &#38; &#60;C>" viewBox="0 0 10 10"><path fill="currentColor" d="M0 0h10v10z"/></svg>');
  expect(await render(Logotype, { props: { svg, alt: "" } })).toContain('<svg class="hv-logotype" aria-hidden="true" viewBox');
});

test("Logotype draws HappyView's logotype in currentColor, named HappyView", async () => {
  const html = await render(Logotype, { props: { svg: happyviewLogotype, alt: "HappyView" } });
  expect(html).toMatch(/^<svg class="hv-logotype" role="img" aria-label="HappyView" xmlns="http:\/\/www\.w3\.org\/2000\/svg" width="[\d.]+" height="[\d.]+" viewBox="0 0 [\d.]+ [\d.]+">/);
  expect(html).not.toMatch(/fill="(?!currentColor")/);
});

test("ThemeSwitch offers System, Light and Dark under its storage key, as its own radio group", async () => {
  const html = await render(ThemeSwitch, { props: { storageKey: "hp-theme" } });
  expect(html).toContain('data-hv-theme-switch data-key="hp-theme"');
  const names = [...html.matchAll(/name="(hp-theme-[^"]+)" value="(\w+)"/g)];
  expect(names.map(([, , value]) => value)).toEqual(["system", "light", "dark"]);
  expect(new Set(names.map(([, name]) => name)).size).toBe(1);
  const other = await render(ThemeSwitch, { props: { storageKey: "hp-theme" } });
  expect(other).not.toContain(`name="${names[0]![1]}"`);
  expect(html).toMatch(/<\/fieldset><script src="[^"]*theme-switch-init\.js[^"]*"><\/script>/);
});

test("ScrollFade is a focusable named region when it has a label", async () => {
  const html = await render(ScrollFade, { props: { label: "Results" }, slots: { default: "<table></table>" } });
  expect(html).toContain('data-hv-scroll-fade role="region" aria-label="Results" tabindex="0"');
});
