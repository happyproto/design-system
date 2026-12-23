import type { Icon24Name } from "../behaviors/icons.ts";

/** A page here, another site in a new tab (`external`), or with no `href`, a page not built yet. */
export type SidebarLink = { label: string; icon: Icon24Name } & (
  | { href: string; external?: boolean }
  | { href?: undefined; external?: never }
);

/** Collapsible, or plain with a label that is for screen readers only when `headless`. */
export type NavGroupKind = { collapsible: true; headless?: false } | { collapsible?: false; headless?: boolean };

/** `name` keys its collapsed state in storage. */
export type SidebarGroup = { name: string; label: string; items: SidebarLink[] } & NavGroupKind;

/** The href `path` sits on or under; the longest wins, so a page's sub-pages keep its item lit. */
export function currentHref(groups: SidebarGroup[], path: string): string | undefined {
  let best: string | undefined;
  for (const { items } of groups) {
    for (const { href, external } of items) {
      if (href === undefined || external) continue;
      const under = path === href || (href !== "/" && path.startsWith(href.endsWith("/") ? href : `${href}/`));
      if (under && (best === undefined || href.length > best.length)) best = href;
    }
  }
  return best;
}
