import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { beforeAll, describe, expect, test } from "vitest";
import TopBar from "../../src/astro/TopBar.astro";
import init from "../../src/behaviors/top-bar-init.js?raw";
import { ACCOUNT_LABELS, SIGNED_IN_COOKIE } from "../../src/behaviors/top-bar.js";

let container: AstroContainer;
beforeAll(async () => {
  container = await AstroContainer.create();
});

const render = (props: Record<string, unknown> = {}, slots?: Record<string, string>) =>
  container.renderToString(TopBar, { props, slots });

const links = (html: string, nav: string) => {
  const block = new RegExp(`<nav class="${nav}"[^>]*>([\\s\\S]*?)</nav>`).exec(html)?.[1] ?? "";
  return [...block.matchAll(/<a class="hv-site-link" href="([^"]*)"( aria-current="page")?>\s*([^<]*?)\s*<\/a>/g)].map(([, href, current, label]) => ({
    href,
    label,
    current: Boolean(current),
  }));
};

describe("TopBar", () => {
  test("links to happyproto.at's pages, the dashboard, and sign-up by default", async () => {
    const html = await render();
    expect(links(html, "hv-top-bar-nav")).toEqual([
      { href: "https://happyproto.at/pricing/", label: "Pricing", current: false },
      { href: "https://happyproto.at/docs/", label: "Docs", current: false },
      { href: "https://happyproto.at/blog/", label: "Blog", current: false },
      { href: "https://happyproto.at/faq/", label: "FAQ", current: false },
    ]);
    expect(html).toContain('<a class="hv-site-home" href="https://happyproto.at/">');
    expect(html).toContain('<a class="hv-button hv-top-bar-account" href="https://dashboard.happyproto.at/"><span class="hv-button-body" data-hv-account>Log in</span></a>');
    expect(html).toContain('<a class="hv-button hv-button--primary hv-top-bar-join" href="https://dashboard.happyproto.at/" aria-label="Start free trial: go to sign up">');
    expect(html).toContain('<nav class="hv-top-bar-nav" aria-label="HappyProto">');
    expect(html).toContain('role="img" aria-label="HappyProto"');
  });

  test("on happyproto.at itself, links stay relative and a page can drop one and light another", async () => {
    const html = await render({ origin: "", links: ["pricing", "docs", "faq"], current: "docs", join: "#join" });
    expect(links(html, "hv-top-bar-nav")).toEqual([
      { href: "/pricing/", label: "Pricing", current: false },
      { href: "/docs/", label: "Docs", current: true },
      { href: "/faq/", label: "FAQ", current: false },
    ]);
    expect(html).toContain('<a class="hv-site-home" href="/">');
    expect(html).toContain('href="#join" aria-label="Start free trial: go to sign up"');
  });

  test("the menu button controls the panel and starts closed", async () => {
    const html = await render();
    const id = /<div class="hv-top-bar-panel" id="([^"]+)">/.exec(html)?.[1];
    expect(id).toMatch(/^hv-top-bar-menu-/);
    expect(html).toContain(`<button class="hv-top-bar-toggle" type="button" aria-label="Menu" aria-expanded="false" aria-controls="${id}" data-hv-top-bar-toggle>`);
    expect(html).toContain('<header class="hv-site-header hv-top-bar" data-hv-top-bar>');
  });

  test("shows the theme switch unless told not to", async () => {
    expect(await render()).toContain('data-key="hv-theme"');
    expect(await render({ themeKey: "site-theme" })).toContain('data-key="site-theme"');
    expect(await render({ theme: false })).not.toContain("hv-theme-switch");
  });

  test("adds a section row with its own label, current link, and actions", async () => {
    const section = {
      label: "Conformance",
      current: "spec",
      links: [
        { key: "results", href: "/", label: "Results" },
        { key: "spec", href: "/spec/", label: "Spec coverage" },
      ],
    };
    const html = await render({ tag: "conformance", home: "/", section }, { "section-actions": "<a>GitHub</a>" });
    expect(html).toContain('<span class="hv-site-tag">conformance</span>');
    expect(html).toContain('<nav class="hv-top-bar-section-nav" aria-label="Conformance">');
    expect(links(html, "hv-top-bar-section-nav")).toEqual([
      { href: "/", label: "Results", current: false },
      { href: "/spec/", label: "Spec coverage", current: true },
    ]);
    expect(html).toContain('<div class="hv-top-bar-section-actions"><a>GitHub</a></div>');
  });

  test("leaves the section row out without a section", async () => {
    expect(await render({}, { "section-actions": "<a>GitHub</a>" })).not.toContain("hv-top-bar-section");
  });

  test("the pre-paint script reads the same cookie and labels as the behavior", () => {
    expect(init).toContain(`"${SIGNED_IN_COOKIE}=1"`);
    expect(init).toContain(`"${ACCOUNT_LABELS.dashboard}"`);
    expect(init).toContain(`"${ACCOUNT_LABELS.logIn}"`);
  });
});
