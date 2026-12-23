import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { beforeAll, describe, expect, test } from "vitest";
import AccountMenu from "../../src/astro/AccountMenu.astro";
import AppShell from "../../src/astro/AppShell.astro";
import Crumbs from "../../src/astro/Crumbs.astro";
import NavGroup from "../../src/astro/NavGroup.astro";
import NavItem from "../../src/astro/NavItem.astro";
import Sidebar from "../../src/astro/Sidebar.astro";
import { currentHref, type SidebarGroup } from "../../src/astro/nav.js";
import { glyph } from "../../src/behaviors/icons.js";

let container: AstroContainer;
beforeAll(async () => {
  container = await AstroContainer.create();
});

const render = (component: Parameters<AstroContainer["renderToString"]>[0], options?: Parameters<AstroContainer["renderToString"]>[1]) =>
  container.renderToString(component, options);

const groups: SidebarGroup[] = [
  { name: "overview", label: "Overview", headless: true, items: [{ label: "Overview", icon: "gauge", href: "/" }] },
  {
    name: "data",
    label: "Data",
    collapsible: true,
    items: [
      { label: "Lexicons", icon: "lexicon", href: "/lexicons" },
      { label: "Scripts", icon: "code", href: "/scripts" },
      { label: "Linked Repos", icon: "chain" },
    ],
  },
  { name: "help", label: "Help", items: [{ label: "Status", icon: "external", href: "https://status.example", external: true }] },
];

describe("AppShell", () => {
  test("keeps the dashboard's frame and puts each slot in its place", async () => {
    const html = await render(AppShell, {
      slots: {
        switcher: "<b>switcher</b>",
        context: "<b>context</b>",
        sidebar: "<nav>nav</nav>",
        brand: "<b>brand</b>",
        crumbs: "<b>crumbs</b>",
        end: "<b>end</b>",
        banner: "<p>banner</p>",
        overlay: "<b>overlay</b>",
        default: "<p>page</p>",
      },
    });
    expect(html).toMatch(/^<div class="hv-root hv-shell" data-hv-shell data-key="hv.sidebar.hidden">/);
    expect(html).toMatch(/<a class="hv-skip-link" href="#hv-main">Skip to content<\/a><script src="[^"]*shell-init\.js[^"]*"><\/script><aside /);
    expect(html).toMatch(
      /<aside id="hv-sidebar" class="hv-sidebar" aria-label="Sidebar"><div class="hv-sidebar-head"><b>switcher<\/b><button type="button" class="hv-icon-button hv-icon-button--ghost hv-drawer-close" aria-label="Close the menu" data-hv-shell-close><svg [^>]*viewBox="0 0 24 24"[^>]*><path [^>]*><\/path><\/svg><\/button><\/div><div class="hv-sidebar-context"><b>context<\/b><\/div><nav>nav<\/nav><div class="hv-sidebar-foot"><b>brand<\/b><\/div><\/aside><div class="hv-scrim" aria-hidden="true" data-hv-shell-close><\/div>/,
    );
    expect(html).toContain(
      '<button type="button" class="hv-icon-button hv-icon-button--ghost hv-menu-toggle" aria-label="Hide the sidebar" aria-expanded="true" aria-controls="hv-sidebar" data-hv-shell-toggle data-label-menu="Menu" data-label-hide="Hide the sidebar" data-label-show="Show the sidebar">',
    );
    expect(html).toContain('<div class="hv-breadcrumb-slot"><b>crumbs</b></div><div class="hv-topbar-end"><b>end</b></div></header>');
    expect(html).toContain('<main id="hv-main" class="hv-main" tabindex="-1"><div class="hv-banner-slot"><p>banner</p></div><p>page</p></main></div><b>overlay</b></div>');
  });

  test("takes its storage key, and leaves out the context row and the banner when they're empty", async () => {
    const html = await render(AppShell, { props: { storageKey: "hp.sidebar", class: "app", id: "shell" }, slots: { default: "x" } });
    expect(html).toMatch(/^<div class="hv-root hv-shell app" data-hv-shell data-key="hp.sidebar" id="shell">/);
    expect(html).not.toContain("hv-sidebar-context");
    expect(html).not.toContain("hv-banner-slot");
  });

  test("takes its labels", async () => {
    const html = await render(AppShell, {
      props: { skipLabel: "Skip", menuLabel: "Nav", hideSidebarLabel: "Hide", showSidebarLabel: "Show", closeLabel: "Close" },
      slots: { default: "x" },
    });
    expect(html).toContain('<a class="hv-skip-link" href="#hv-main">Skip</a>');
    expect(html).toContain('aria-label="Close" data-hv-shell-close>');
    expect(html).toContain('aria-label="Hide" aria-expanded="true" aria-controls="hv-sidebar" data-hv-shell-toggle data-label-menu="Nav" data-label-hide="Hide" data-label-show="Show">');
  });
});

describe("Sidebar", () => {
  test("marks the item the path sits under, and keeps its collapsed groups under its key", async () => {
    const html = await render(Sidebar, { props: { groups, current: "/lexicons/games.example.getGame", storageKey: "hp-nav" } });
    expect(html).toMatch(/^<nav class="hv-sidebar-nav" aria-label="Sections" data-hv-nav data-key="hp-nav" data-hv-scroll-fade="block">/);
    expect(html).toMatch(/<a class="hv-nav-item" href="\/lexicons" aria-current="page">/);
    expect(html.match(/aria-current/g)).toHaveLength(1);
    expect(html).not.toContain("hv-nav-list--top");
    expect(html).toMatch(/<\/nav><script src="[^"]*shell-init\.js[^"]*"><\/script>/);
  });

  test("passes its labels to its items", async () => {
    const html = await render(Sidebar, { props: { groups, soonLabel: "Later", newTabLabel: "(new tab)" } });
    expect(html).toContain('<span class="hv-nav-soon">Later</span>');
    expect(html).toContain('<span class="hv-visually-hidden">(new tab)</span>');
  });

  test("puts its top links first, never current", async () => {
    const html = await render(Sidebar, {
      props: { groups, current: "/docs", top: [{ label: "Docs", icon: "book", href: "/docs" }] },
    });
    expect(html).toMatch(/^<nav[^>]*><ul class="hv-nav-list hv-nav-list--top"><li><a class="hv-nav-item" href="\/docs">/);
    expect(html).not.toContain("aria-current");
  });

  test("currentHref takes the longest match and never matches the root by prefix", () => {
    const nested: SidebarGroup[] = [
      { name: "a", label: "A", items: [{ label: "Root", icon: "gauge", href: "/" }, { label: "API", icon: "plug", href: "/api" }, { label: "Keys", icon: "key", href: "/api/keys/" }] },
    ];
    expect(currentHref(nested, "/api/keys/new")).toBe("/api/keys/");
    expect(currentHref(nested, "/api")).toBe("/api");
    expect(currentHref(nested, "/apis")).toBeUndefined();
    expect(currentHref(nested, "/elsewhere")).toBeUndefined();
    expect(currentHref(nested, "/")).toBe("/");
  });
});

describe("NavGroup", () => {
  test("a collapsible group is a button that controls its list", async () => {
    const html = await render(NavGroup, { props: { name: "data", label: "Data", collapsible: true }, slots: { default: "<li>x</li>" } });
    expect(html).toMatch(
      /^<div class="hv-nav-group"><div class="hv-nav-group-heading" id="hv-nav-data-label"><button type="button" class="hv-nav-group-toggle" aria-expanded="true" aria-controls="hv-nav-data" data-hv-nav-group="data"><span>Data<\/span><svg class="hv-icon hv-nav-group-chevron" viewBox="0 0 24 24"/,
    );
    expect(html).toContain('<ul id="hv-nav-data" class="hv-nav-list" aria-labelledby="hv-nav-data-label"><li>x</li></ul></div>');
  });

  test("a plain group has a label, and a headless one keeps it for screen readers", async () => {
    expect(await render(NavGroup, { props: { name: "help", label: "Help" } })).toContain(
      '<div id="hv-nav-help-label" class="hv-nav-group-heading hv-nav-group-label">Help</div>',
    );
    expect(await render(NavGroup, { props: { name: "overview", label: "Overview", headless: true } })).toContain(
      '<div id="hv-nav-overview-label" class="hv-visually-hidden">Overview</div>',
    );
  });
});

describe("NavItem", () => {
  test("is a link with its icon, current when it says so", async () => {
    const html = await render(NavItem, { props: { label: "Jobs", icon: "play", href: "/jobs", current: true } });
    expect(html).toMatch(/^<li><a class="hv-nav-item" href="\/jobs" aria-current="page"><svg class="hv-icon" viewBox="0 0 24 24"[^>]*><path d="M7 5l12 7-12 7z"><\/path><\/svg><span>Jobs<\/span><\/a><\/li>$/);
  });

  test("an external link opens a new tab and says so", async () => {
    const html = await render(NavItem, { props: { label: "Status", icon: "chart", href: "https://status.example", external: true, current: true } });
    expect(html).toContain('<a class="hv-nav-item" href="https://status.example" target="_blank" rel="noreferrer">');
    expect(html).toContain('<svg class="hv-icon hv-nav-trailing"');
    expect(html).toContain('<span class="hv-visually-hidden">(opens in a new tab)</span>');
    expect(html).not.toContain("aria-current");
  });

  test("without an href it's a page not built yet", async () => {
    const html = await render(NavItem, { props: { label: "Linked Repos", icon: "chain", class: "later" } });
    expect(html).toMatch(/^<li class="later"><span class="hv-nav-item" aria-disabled="true"><svg[^>]*>.*<\/svg><span>Linked Repos<\/span><span class="hv-nav-soon">Soon<\/span><\/span><\/li>$/);
  });
});

test("AccountMenu is a well Menu named by who is signed in", async () => {
  const html = await render(AccountMenu, {
    props: { id: "account", identity: "alice.example.com", items: [{ label: "Account settings", href: "/account" }, { separator: true }, { label: "Sign out", value: "sign-out" }] },
  });
  expect(html).toMatch(/^<div class="hv-menu" data-hv-menu id="account"><button type="button" id="account-button" class="hv-well-button" aria-haspopup="menu"/);
  expect(html).toContain(`<path d="${glyph({ grid: 24, name: "user" }).d}">`);
  expect(html).toContain('<span class="hv-well-label">alice.example.com</span>');
  expect(html).toContain('<a href="/account" role="menuitem" class="hv-menu-item">Account settings</a>');
  expect(html).toContain('<button type="button" value="sign-out" role="menuitem" class="hv-menu-item">Sign out</button>');
});

test("Crumbs in the bar are the dashboard's trail, its last crumb the page even with a link", async () => {
  const html = await render(Crumbs, { props: { variant: "bar", crumbs: [{ label: "Lexicons", href: "/lexicons" }, { label: "games.example.getGame", href: "/lexicons/x" }] } });
  expect(html).toBe(
    '<nav class="hv-breadcrumb" aria-label="Breadcrumb"><ol><li><a href="/lexicons">Lexicons</a></li><li><span aria-current="page">games.example.getGame</span></li></ol></nav>',
  );
});
