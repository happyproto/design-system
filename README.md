# @happyview/design-system

Design tokens and shared components for HappyProto, gated on WCAG AAA and
colour-vision separation.

**[Browse the Storybook →](https://happyproto.github.io/design-system/)**

Tokens — colours, type, spacing, radii, shadows, motion and a semantic z-index
scale — and one stylesheet of the components happyproto.at and the dashboard
both draw: buttons, links, tags, fields, the label, the logotype, the
technical-drawing frame and the honeycomb backdrop. Plain CSS, no framework.
The stories exist to prove the language works on
real surfaces — a twelve-column matrix at AAA contrast in dark mode is where a
design language either holds or doesn't.

## Install

```bash
npm install @happyview/design-system
```

## Use

Import the stylesheet once, at the root of your app:

```ts
import "@happyview/design-system/tokens.css";
```

That defines every token as a CSS custom property. Reference them directly:

```css
.panel {
  background: var(--hp-color-surface);
  color: var(--hp-color-fg);
  border: 1px solid var(--hp-color-border);
  border-radius: var(--hp-radius-lg);
  padding: var(--hp-space-6);
  box-shadow: var(--hp-shadow-ambient);
}
```

The same values are also available to JavaScript, for tooling that needs them
without a DOM — a chart library that wants concrete colour strings, say:

```ts
import { tokens } from "@happyview/design-system";

tokens.color.accent; // "oklch(0.432 0.076 223.1)"
```

### The brand mark, the chassis and motion

- **`--hp-color-brand-mark`** is the logotype's cyan (`#2fcdfb`). It is 1.87:1
  on white, so it is for marks only: a hex glyph, a tick, a decorative
  outline, `aria-hidden` and never the only carrier of meaning. Never text,
  and never a fill that carries text. A test pins it to the logotype files.
- **The chassis.** `--hp-frame-rail` (1px) and `--hp-frame-cross` (11px) size
  the frame's rails and "+" marks. `--hp-pattern-hatch` and `--hp-pattern-hex`
  are **masks**, not paint: put a token colour on a pseudo-element and mask
  it, so the colour stays a token and follows the theme.

  ```css
  .changing::before {
    content: "";
    position: absolute;
    inset: 0;
    background: var(--hp-color-border-strong);
    mask-image: var(--hp-pattern-hatch);
  }
  .field::before {
    /* … */
    mask-image: var(--hp-pattern-hex);
    mask-size: var(--hp-pattern-hex-size)
      calc(var(--hp-pattern-hex-size) * var(--hp-pattern-hex-ratio));
  }
  ```

  Never put a pattern behind text. Strips, gutters and empty fields only.
  Unprefixed `mask-image` needs Safari 15.4+, Chrome 120+ or Firefox 53+;
  below that the masked pseudo-element paints solid, so give it a
  `@supports (mask-image: none)` guard where an older browser matters.
- **Motion.** Durations `fast` (120ms, hovers), `base` (200ms, state changes),
  `slow` (400ms, reveals) and `flourish` (600ms, a one-off moment); `ease` for
  arrivals, `ease-in-out` for things that leave and return; `stagger` (40ms)
  between items revealed in sequence. **The Once Rule:** nothing animates
  forever. A decorative motion plays once per trigger, only a loading
  indicator may loop, and every transition or animation has a
  `prefers-reduced-motion: reduce` alternative.

`tokens` carries the **light** theme. `tokens.css` is the source of truth for
theming, and a test asserts every value in the JS mirror matches the `:root`
block, so the two cannot drift.

### Components

`components.css` goes after the tokens:

```ts
import "@happyview/design-system/tokens.css";
import "@happyview/design-system/components.css";
```

| Class | What it is |
| --- | --- |
| `hp-button` | Secondary button; add `hp-button-primary` (the one filled button on a screen), `hp-button-danger`, `hp-button-quiet` or `hp-button-small` |
| `hp-link` | A link in the accent, underlined |
| `hp-tag` | A chip in the mono; `data-tone` is `brand`, `alt`, `accent`, `success`, `danger` or `soon` |
| `hp-label` | A small label in the sans and the muted ink |
| `hp-field` | An input, or a box holding one with `hp-field-affix` parts beside it |
| `hp-logotype` | The logotype; pair `hp-logotype-on-light` and `hp-logotype-on-dark` and it follows the theme |
| `hp-frame` / `hp-rule` | A column with rails, and a hairline across it with a `+` at each rail; `hp-rule-bleed` runs it past the rails |
| `hp-honeycomb` | The honeycomb backdrop behind a block |
| `hp-window` | The product's panel: `hp-window-bar` holding an `hp-window-title` and `hp-window-meta`, then `hp-window-body`; `data-tone="danger"` rings it in the danger ink. Lifted in dark, as on the site |
| `hp-state` | A status in the mono after a 1em mark; `data-state` is `live`, `done`, `running`, `pending`, `failed` or `idle` |
| `hp-figure` | A measurement in the sans at medium weight, tabular; `data-size="lg"` for the one a panel is about, `hp-figure-unit` for its unit |
| `hp-term` | A terminal session: `hp-term-bar` (an `hp-term-title` and an `hp-term-copy` button), then `hp-term-body` holding `hp-term-line`s: `hp-term-cmd` (after a `$` that is never copied), `hp-term-comment`, `hp-term-out`, or a `data-state` of `done`, `warning` or `failed`; `hp-term-result` for what came back. Follows the theme |
| `hp-tree` | A project's files: `hp-tree-row`s in nested lists, `data-kind="dir"` on a folder's (a `<summary>` to open and close it), `data-type` of `script`, `config` or `data` on a file's; `hp-tree-fold`, `hp-tree-dim`, `hp-tree-note`; `aria-current` on the file the text is about |
| `hp-editor` | A file open on the page: `hp-editor-pane` with `hp-editor-tabs`, an `hp-editor-tab` (same `data-type`), `hp-editor-path` and `hp-editor-body`; an `hp-tree` before the pane puts the project beside it |
| `hp-callout` | A note set apart from the text, with `hp-callout-title`; `data-kind` is `tip`, `caution` or `danger`, or none for a note. Each kind has its own drawn mark |
| `hp-table` | A reference table in an `hp-table-scroll`: the first column fits its content, the rest share the room, and under 40rem it stacks, each cell naming its column from `data-label` |

The logotype files are exported too, so a bundler can resolve them:

```ts
import onLight from "@happyview/design-system/logotype.dark.svg";
import onDark from "@happyview/design-system/logotype.light.svg";
```

Give **both** images the name, `alt="HappyProto"`. Only one is displayed at a
time (the other is `display: none`, so out of the accessibility tree), and an
empty `alt` on either leaves the logotype, and any link around it, unnamed in
that theme.

`logotype.svg` draws the wordmark in `currentColor` instead, for the
`Logotype` component (see Astro components), so one file follows the theme.

HappyView's favicon, the face, is exported as `happyview/favicon.ico` (16, 32
and 48px) and `happyview/favicon.png` (32px).

HappyView's logotype, the arched wordmark, is outlined, so it needs no font.
`happyview/logotype.svg` draws it in `currentColor`, for the `Logotype`
component, and `happyview/logotype.dark.svg` and `happyview/logotype.light.svg`
draw it in black and in white, for images:

```astro
---
import Logotype from "@happyview/design-system/astro/Logotype.astro";
import logotype from "@happyview/design-system/happyview/logotype.svg?raw";
---

<Logotype svg={logotype} alt="HappyView" />
```

Class names are public API on the same terms as token names (below). A test
fails the build if `components.css` writes a literal colour or names a token
that does not exist.

## HappyUI

HappyUI is the dashboard's design language, built to the HappyUI Figma file:
`--hv-*` tokens, Space Grotesk and Space Mono, and `hv-*` components. The
dashboard, happyproto.at and the PDS theme all draw it.

```ts
import "@happyview/design-system/happyui.css";
```

That loads the fonts, the tokens, the base and the components. Each is also
exported alone, as `happyui/fonts.css`, `happyui/tokens.css`,
`happyui/base.css` and `happyui/components.css`. Put `hv-root` on the element
HappyUI should style, usually `<body>`. HappyUI is dark by default and follows
the same `prefers-color-scheme` and `data-theme` rules as the tokens above.
`hv-theme-dark` holds the dark tokens on an element in either theme.
Inside `hv-root` or `hv-site`, `hidden` hides an element whatever display its
class sets; `hidden="until-found"` is left to the browser.

A site that imports the parts on their own imports `happyui/fonts.css` once,
in the layout every page shares. Its faces are then in the first stylesheet,
and text doesn't reflow when a later one declares them.

The parts are unlayered, so they beat layered styles such as Starlight's. To
put one under a site's own layers, import it into a layer:

```css
@layer happyui.base, site;
@import "@happyview/design-system/happyui/base.css" layer(happyui.base);
```

For a page with no bundler, `happyui/dist/happyui.css` is one file with the
tokens on `:root` instead of `.hv-root`, beside a `fonts/` folder holding the
Latin and Latin Extended woff2 files it names. Copy both from a pinned version.
`happyui/dist/tokens.css` is the tokens alone on `:root`, for a page that
styles its own elements with them.

| Class | What it is |
| --- | --- |
| `hv-button` | A button holding an `hv-button-body`, secondary by default (or `hv-button--secondary`); `--primary`, `--danger`, `--ghost`, `--sm` and `--lg` (44px, off-Figma, for the site's hero actions) |
| `hv-icon-button` | A button that is an icon alone, secondary by default (or `hv-icon-button--secondary`); `--ghost`, `--danger`, `--well` and `--sm` |
| `hv-well-button` | A recessed button holding an `hv-well-label`, for a picker |
| `hv-field` | A label (`hv-field-label`), an `hv-input`, `hv-select` or `hv-textarea`, and `hv-field-helper` or `hv-field-error`; `hv-field--invalid` rules its control in red |
| `hv-check` | A checkbox and its label |
| `hv-setting` / `hv-switch` | A settings row (`hv-setting-text`, `hv-setting-label`) and its switch, in an `hv-switch-control` |
| `hv-badge` | A pill, neutral by default (or `hv-badge--neutral`); `--accent`, `--success`, `--warning` and `--danger` |
| `hv-segmented` | Pressed-or-not `hv-segment` buttons in a row |
| `hv-tabs` | Tabs (`hv-tab`) over a rule, as links or as a tablist with `hv-tab-panel`s |
| `hv-pager` | Previous and Next around an `hv-pager-status` |
| `hv-menu` | A button and its `hv-menu-list` of `hv-menu-item`s; `hv-menu--fill` fills a field. An item's `hv-menu-check` holds a glyph or a 12px icon. |
| `hv-dialog` | A `<dialog>` that slides in from the end edge: `hv-sheet-head`, `hv-sheet-body` and `hv-dialog-actions`; `--wide` |
| `hv-toasts` | The stack of `hv-toast`s in the corner |
| `hv-tooltip` | The one tooltip the `tooltips` behaviour moves around |
| `hv-notice` | A one-line note; `--danger` |
| `hv-row` / `hv-card` | A ruled row or card: `hv-row-main`, `hv-row-head`, `hv-row-title`, `hv-row-foot`, and `hv-row-link` or `hv-row-button` to open it |
| `hv-facts` / `hv-stats` | Labelled values (`hv-fact`) and stat tiles (`hv-stat`) |
| `hv-table` | A grid table in an `hv-table-wrap`, with lowercase headers as Figma has them; `hv-table--keep-case` keeps them as written. `hv-table--stack` makes each row a card at 720px and below, each cell labelled above its value by its `data-label`, and `hv-table--stack-container` does the same once its `hv-table-wrap` is 40rem or narrower (the wrap fills its parent inside its own margins, so give it a parent with a definite width, not an `auto` grid column); give its elements their `role`s (`table`, `rowgroup`, `row`, `columnheader`, and `cell`), which some browsers drop once a table isn't laid out as one. |
| `hv-checklist` | Checks that pass or say what's wrong: `hv-checklist-ok`, `-warn` or `-failed` |
| `hv-timeline` | Steps down a rail: `hv-timeline-step` with `data-status` of `done`, `running` or `failed` |
| `hv-gate` | A page before the app: `hv-gate-column`, `-logo`, `-title`, `-purpose`, `-form`, `-label`, `-field` with an `-affix`, `-status`, `-consent` and `-note` |
| `hv-state` | Empty, error and loading states, and the `hv-skeleton` |
| `hv-logotype` | The logotype; pair `hv-logotype-on-light` and `hv-logotype-on-dark` |
| `hv-shell` | The app frame: `hv-skip-link`, the `hv-sidebar`, an `hv-scrim`, and an `hv-main-column` holding the `hv-topbar` and `hv-main`. `data-sidebar="hidden"` hides the sidebar on a wide screen; `data-drawer="open"` opens it as a drawer up to 960px. |
| `hv-sidebar` | `hv-sidebar-head`, `hv-sidebar-context`, `hv-sidebar-nav`, and `hv-sidebar-foot` |
| `hv-nav-group` | A sidebar group: an `hv-nav-group-heading` holding an `hv-nav-group-toggle` or an `hv-nav-group-label`, then an `hv-nav-list` of `hv-nav-item`s (`hv-nav-soon`, `hv-nav-trailing`); `hv-nav-list--top` comes before the groups |
| `hv-topbar` | The app's top bar: `hv-menu-toggle`, `hv-breadcrumb-slot` holding an `hv-breadcrumb`, and `hv-topbar-end` |
| `hv-save-bar` | A bar that sticks to the foot of the screen while its form has changes: `hv-save-bar-status` and `hv-save-bar-actions`, in an `hv-save-bar-slot`. While a `SaveBar` shows, a control focused in `hv-main` or `hv-site-main` scrolls clear of it; another bar with the class doesn't do this. |
| `hv-list-input` | A fieldset of `hv-list-input-row`s in an `hv-list-input-rows` list, each an `hv-input` and its remove button |
| `hv-typeahead` | An `hv-field` whose `hv-typeahead-box` holds the input and an `hv-typeahead-list` of `hv-typeahead-option`s, each an `hv-typeahead-label` and an optional `hv-typeahead-detail` |
| `hv-search` | An `hv-field` whose `hv-search-box` holds a search input and its `hv-search-clear`; 215px, or its row with `hv-search--wide` |
| `hv-toolbar` | Controls above a list, lined up along their bottoms, with an `hv-toolbar-end` and an `hv-count`. At 720px and below its search takes the row and its fields fill the next. |
| `hv-filter-panel` | A list's filters under its toolbar: an `hv-filter-grid` of fields and `hv-range`s (`hv-range-row`, `hv-range-end`), then `hv-section-actions` |
| `hv-code` | A code block: an `hv-code-head`, then `hv-code-line`s with an `hv-code-gutter`; `data-mark` of `error` or `warning` |

Space Grotesk sets the words and Space Mono sets data: identifiers, versions,
hashes, URLs, and code. Mark data in your own markup with `hv-mono`, which
beats a component's own font. Components that only ever hold data, such as
`hv-identity-did` and `hv-code`, set mono themselves.

| Token | Use |
| --- | --- |
| `--hv-fg`, `--hv-fg-secondary`, `--hv-muted` | Text, from most to least prominent: values and headings, then nav and secondary actions, then labels and hints |
| `--hv-primary`, `--hv-primary-fg`, `--hv-primary-hover`, `--hv-primary-hover-fg` | The primary button: cyan on dark, deep teal on light |
| `--hv-edge`, `--hv-shadow-card` | A card's 1px inside edge, and its lift in the light theme |
| `--hv-weight-regular`, `--hv-weight-medium`, `--hv-weight-semibold`, `--hv-weight-bold` | 400 for reading, 500 for labels and controls, 600 for titles, and 700 for stat figures |
| `--hv-leading-tight`, `--hv-leading-snug`, `--hv-leading-normal` | Line heights for titles, short runs, and paragraphs |

HappyUI is gated at **WCAG AA**: text at 4.5:1 on every ground in both themes,
and control edges and the focus ring at 3:1 (`tests/happyui.test.ts`). Since
WCAG 2 overstates contrast on dark grounds, its reading colours (`--hv-fg`,
`--hv-fg-secondary`, `--hv-muted`, and `--hv-accent`) are also held to **APCA
Lc 60** on every ground. That is a floor, not APCA conformance: APCA asks for
about Lc 75 and up at 12px to 14px. Links in running text, such as a
paragraph, helper text, a callout, or a notice, are underlined, and in the
light theme a link is 3:1 from the text around it. No text is under 12px, and
only the components above set Space Mono. The `--hp-*` tokens keep their AAA
gate.

`--hv-chart-1` to `--hv-chart-6` colour chart series. They are the `--hp-*`
palette's chart colours, theme for theme, so its separation and colour-vision
gates hold for them, and each clears 3:1 on `--hv-bg` and `--hv-surface`,
where charts sit.

## Astro components

HappyUI also ships as Astro components, for the HappyView dashboard, the
HappyProto dashboard, happyproto.at, the docs and the conformance site. They
need Astro 7 or later, and they assume HappyUI's stylesheet is already on the
page with `hv-root` on `<body>`. Nothing in them is specific to one product:
logos, links and names come in through props and slots.

```astro
---
import "@happyview/design-system/happyui.css";
import { ClientRouter } from "astro:transitions";
import SiteHeader from "@happyview/design-system/astro/SiteHeader.astro";
import Logotype from "@happyview/design-system/astro/Logotype.astro";
import logotype from "@happyview/design-system/logotype.svg?raw";
import ThemeScript from "@happyview/design-system/astro/ThemeScript.astro";
---

<html lang="en">
  <head>
    <ThemeScript />
    <ClientRouter />
  </head>
  <body class="hv-root hv-site">
    <SiteHeader links={links} current="docs" tag="docs">
      <Logotype slot="brand" svg={logotype} alt="HappyProto" />
    </SiteHeader>
    <main id="main" class="hv-site-main" tabindex="-1"><slot /></main>
  </body>
</html>
```

| Component | What it renders |
| --- | --- |
| `SiteHeader` | The sticky site bar: a skip link (`skipLabel`), a `brand` slot, an optional tag, nav links with `aria-current`, and an `actions` slot. Below 640px, or 800px with `wrapAt="50rem"`, the links wrap to a scrolling row. A logotype in the brand slot is 26px tall, 22px once the links wrap. Its height, border included, is `--hv-topbar-h`. |
| `TopBar` | HappyProto's own site bar, the same on every HappyProto site: the logotype, Pricing, Docs, Blog, and FAQ, the account link, and Start free trial. Links go to `origin` (default `https://happyproto.at`; happyproto.at passes `""`). `links` picks which pages show, `current` lights one, `join` and `dashboard` move the buttons, and `tag` names the site beside the logotype. A `ThemeSwitch` sits before the buttons unless `theme={false}`. `section` adds a second row with the site's own links (`label`, `links`, `current`) and a `section-actions` slot, and makes `--hv-topbar-h` 102px. The account link says Dashboard while the `hp_signed_in` cookie is `1`, before first paint. Below 840px the links and buttons fold into a menu; without JavaScript they stay a scrolling row. |
| `SiteFooter` | Labelled columns of links (each with an optional `note`, or `mono`), then the default slot as the base row |
| `SiteSection` | A ruled band of a page; `split` puts the heading beside the content from 1120px, `4/8` (or `true`) or `5/7` |
| `PageIntro` | `Crumbs` (`crumbsProps` for their attributes, such as `data-pagefind-ignore`), the page's `h1` (`mono` for identifiers, `titleProps` for its attributes) with an `actions` slot beside it, and a lede, padded by `--hv-page-intro-padding` |
| `SectionIntro` | A section's `h2` (or `h3` with `level={3}`) with an optional icon and `eyebrow`, and a line from the default slot, which can hold paragraphs. `class` and `lineClass` pass through. |
| `Crumbs` | A breadcrumb `nav` with `//` between crumbs (each a `label`, an optional `href`, and `mono` for data such as an NSID); a trailing crumb without a link is the current page. `variant="bar"` is the app top bar's `hv-breadcrumb`, whose last crumb is always the page. Other attributes go on the `nav`. |
| `Callout` | A note beside the content, with an optional `title`; `tone` is `note`, `tip`, `caution` or `danger`, and names an untitled one |
| `Icon` | A 16px glyph from `behaviors/icons.ts`. `name` picks from `icons`, drawn on a 16-unit grid at a 1.3 stroke. With `grid={24}` it picks from `icons24`, the dashboard's set, drawn on a 24-unit grid at 1.75, plus `grid` and `monitor` as the Figma file draws them, at 2.25. Components that take an `icon` take either: a name from `icons`, or `{ grid: 24, name }`. |
| `Logotype` | A product's mark, drawn inline from its SVG markup (`svg`, as an `?raw` import gives it) and named by `alt`. What it draws in `currentColor` follows the theme. An empty `alt` hides it from assistive tech, for when a link or heading around it already has the name. |
| `ScrollFade` | A horizontal scroller whose edges fade while there's more to see; give it a `label` to make it a focusable region |
| `ThemeScript` | The script that paints a stored theme before first paint; goes in `<head>` |
| `ThemeSwitch` | System, Light and Dark. Its init script checks the stored choice as soon as the switch is parsed, and after each swap. |
| `Button` | An `hv-button`; a link with `href`. `variant`, `size`, `icon` (at `start` or `end`), `loading` and `disabled` |
| `IconButton` | An `hv-icon-button`, named by its required `label`, which is also its tooltip |
| `Badge` | An `hv-badge`; `tone` |
| `Field` | A label, the control in its slot, and `helper` or `error`. It gives the control an id if it has none, and sets `aria-describedby` and `aria-invalid` on it. |
| `Input`, `Select`, `Textarea` | The controls, with HappyUI's classes |
| `Switch` | A settings row with a `role="switch"` button; `checked`, `description`, `error`, `loading`, `disabled`, and an `after` slot |
| `Segmented` | A labelled group of `aria-pressed` buttons |
| `PageHeader` | An app page's `h1` and an `actions` slot at the top right. A list page's title and its `icon` (an `IconRef`) are in the accent; `variant="detail"` sets a large mono `title` over a mono `subtitle`, such as an NSID, with a `subtitle` slot after it for a copy button. `mono` sets the title in Space Mono, for a title that's data: on by default for a detail page, and off for the others. `level={3}` is the page in a sheet, under the sheet's own `h2`: an `h3`, with a smaller title and a mono subtitle, such as an ID, centered on its actions. The default slot goes under the heading. `titleProps` passes attributes to the heading, and the rest go to the `header`, `hidden` included. Under 720px the actions go under the heading. See [the markup contract](#the-markup-contract) for its markup. |
| `Tabs` | Links between pages, the current one marked `aria-current` |
| `PanelTabs` | ARIA tabs, each with its own panel from the slot named by its `key` |
| `State` | `loading`, `skeleton`, `empty`, `error` or `refused` (an error or refusal is an alert), with an `action` slot |
| `Pager` | Previous and Next: links with `href`, otherwise buttons marked `data-hv-page` |
| `Dialog` | A native `<dialog>`: `variant="dialog"` asks a question with Cancel and `confirm`; `variant="sheet"` holds content and an `actions` slot. `dismiss` is `any`, `escape` or `none`. A dialog's body describes it, unless `description="none"`, for a form that would otherwise be read out whole. |
| `Menu` | A menu button (`appearance` is `button`, `primary`, `well` or `icon`) and its items, with links, radio items, details and separators. A disabled link item has no `href`. |
| `Toaster` | Where `toast()` shows its notes and failures, and the live regions that read them out |
| `AppShell` | The dashboard's frame. Slots: `switcher` and `context` at the head of the sidebar, `sidebar` for its nav, `brand` at its foot, `crumbs` and `end` in the top bar, `banner` above the page, the page itself, and `overlay` for pieces outside the main column, such as the `Toaster`. `storageKey` (default `hv.sidebar.hidden`) keeps a wide screen's choice to hide the sidebar. Up to 960px the sidebar is a drawer with its own close button. `skipLabel`, `menuLabel`, `hideSidebarLabel`, `showSidebarLabel`, and `closeLabel` name the skip link and the buttons. |
| `Sidebar` | The sidebar's nav: `top` links, then `groups`, then its slot. `current` is the page's path; the group item it sits on or under is marked `aria-current`. `storageKey` (default `hv-nav-collapsed`) keeps the collapsed groups. Its icons come from `icons24`. `soonLabel` and `newTabLabel` pass to its items. |
| `NavGroup` | A group of `NavItem`s, named by `name`: `collapsible`, plain, or `headless` (its label for screen readers only) |
| `NavItem` | A sidebar link with an icon: `current`, `external` (a new tab, said so with `newTabLabel`), or without `href`, a page not built yet (marked with `soonLabel`) |
| `AccountMenu` | The top bar's `Menu` for who is signed in: `identity` and its `items` |
| `SaveBar` | Discard and Save for a form, shown while it has changes, and the "Discard unsaved changes?" dialog the guard asks with. Inside a form, or naming one with `form`, it counts the form's changes itself. `isNew` shows it from the start; an `actions` slot goes before Save. `keep` lists the paths, `base` included, the page keeps the form's changes on, and `keepsDraft` says the page carries the draft across a `ClientRouter` swap itself (see [Forms](#forms)). |
| `UnsavedGuard` | The script that holds Back and Forward over unsaved changes. With `ClientRouter`, it goes in `<head>` before `<ClientRouter />`. |
| `ListInput` | An editable list of strings, one `name`d input a row, with an empty row last to type the next into. `items`, `itemLabel`, `placeholder`, `type`, `split`, `helper` and `error`. |
| `Typeahead` | A labelled combobox; the `typeahead()` behaviour fills its list from the page's own `suggest` |
| `SearchField` | A search box with its own Clear button. Its `label` shows above it unless `hideLabel`; `wide` fills its row. |
| `ViewToggle` | One button that shows a list as cards or a table. `list` keys the choice, `controls` names the element that gets `data-view`, and its name says what a press does. Its init script shows the kept view before first paint, and after each swap. |
| `ListControls` | A list's sort field, its direction, and Filters, for `id`: `sorts`, `sort`, `descending`, and `filters`. The labels are props. |
| `ListFilters` | The panel Filters opens, for the same `id`: a menu for each `choice` filter, and two ends for each `dates` or `numbers` range, then Clear filters |
| `CodeBlock` | Read-only code with numbered lines under a head naming it, which also names the scrolling code. `marks` marks lines by number; `copyLabel` adds a copy button. |
| `CopyButton` | An icon button that copies its `value`, then shows a check and says Copied (`copiedText`). For text the page has to fetch, leave `value` out and answer its `hv-copy` event; it shows a spinner while it waits, for `wait` milliseconds at most (10 seconds unless set). Where the clipboard refuses its `value` or there is none, it copies from a selection instead. With nothing to copy, with text that comes later than that, or where that fails too, it shows a warning and says Couldn't copy (`failedText`). |

The frame classes go on the page itself: `hv-site` on `<body>` makes a
full-height column, `hv-site-main` is the content between the header and the
footer, and both follow `--hv-site-width` and `--hv-site-gutter`.
`hv-display` and `hv-display-accent` set a hero title.

### The markup contract

Each component's classes, `data-hv-*` hooks and ARIA are its public API, just
as token names are. A script that renders markup in the browser writes the
same markup, so it looks and behaves the same as the component would:

- **Primitives** are a few classes. A script sets them directly, such as
  `hv-button` with an `hv-button-body` inside it, or `hv-badge hv-badge--warning`.
- **Composites** are rendered once on the page by the component, inside a
  `<template>`, and cloned with `fill()`. It fills each `data-hv-slot` element:
  a string sets its text, a node replaces its children, `true` keeps it as it
  is, and `false` or `null` removes it.

  ```astro
  <template id="row"><li class="hv-row"><span data-hv-slot="name"></span><Badge data-hv-slot="state" /></li></template>
  ```

  ```ts
  import { fill } from "@happyview/design-system/behaviors";
  list.append(fill(row, { name: item.name, state: item.state }));
  ```

  A component with a behaviour, such as `CopyButton`, brings the script that
  binds it inside its markup. Cloned from a `<template>`, that script doesn't
  run in Firefox after a `ClientRouter` navigation, so bind the behaviour on the
  page as well: `onPage(copyButtons)`.

- **Icons** come from `icon(name)` or `icon({ grid: 24, name })`, which build
  the same `<svg>` the `Icon` component renders.
- **A page header** built in the browser, such as a sheet's once its item
  loads, writes the markup `PageHeader` renders. Its heading is an `h1`, or an
  `h3` in a sheet; a list page adds no modifier, a detail page adds
  `hv-page-header--detail`, and a sheet's adds `hv-page-header--sheet`. The
  subtitle, the actions, and anything under the heading are each optional.

  ```html
  <header class="hv-page-header hv-page-header--sheet" hidden>
    <div class="hv-page-header-heading">
      <h3 class="hv-page-header-title">Backfill app.bsky.feed.post</h3>
      <p class="hv-page-header-subtitle">job_01HZX4<span class="hv-copy">…</span></p>
      <!-- anything under the heading goes here, last in the heading -->
    </div>
    <div class="hv-page-header-actions">…</div>
  </header>
  ```

- **A top bar** outside Astro, such as the PDS's, writes the markup `TopBar`
  renders, with the links from `TOP_BAR_LINKS`, and calls `topBars()`.

There are no per-component render functions: they would hold a second copy of
each component's markup, and the two would drift.

Renaming or removing a class, a `data-hv-*` hook, a prop or an export is a
breaking change and ships as `feat!:` (see Releases). Adding one is a `feat:`.
Today's `hv-*` classes keep working: the components only add to them.

### Behaviour

Interactive components carry their behaviour as plain TypeScript in
`@happyview/design-system/behaviors`. Each component's own `<script>` only
registers it; a page that renders the markup itself calls the same functions.
The export is the TypeScript source, which Astro and Vite compile, so a page
ships one copy whether it imports the behaviours itself or only through the
components, and a git dependency needs no build step.

| Function | What it does |
| --- | --- |
| `onPage(setup)` | Runs `setup` once the page has parsed and after each `ClientRouter` navigation, and the cleanup it returns before the next swap. The same function registered twice runs once. A setup or cleanup that throws is reported, and the rest still run. |
| `onVisible(selector, setup, options?)` | Runs `setup(element)` for each match the first time it comes into view, on every page as `onPage` does, and its cleanups before the next swap. `options` go to the `IntersectionObserver`. |
| `tabs(root?)` | ARIA tabs for every `[data-hv-tabs]`: click, arrow keys, Home and End. Fires `hv-tab-change`. `selectTab(tab)` selects one from code. |
| `scrollFade(root?)` | Sets `data-start` and `data-end` on `[data-hv-scroll-fade]` while there's more to scroll: sideways, or down when its value is `block` |
| `themeSwitch(root?)` | Keeps `[data-hv-theme-switch]` radios in step with the stored theme |
| `topBars(root?)` | Opens and closes each `[data-hv-top-bar]`'s menu from its `[data-hv-top-bar-toggle]`; Escape (focus goes back to the toggle), a press outside, following a link, or widening past 840px closes it. Fires `hv-top-bar-menu` with `{ open }`. Labels `[data-hv-account]` from the signed-in cookie, as `labelAccounts()` does. `TOP_BAR_LINKS` holds the bar's pages. |
| `getTheme(key?)`, `setTheme(choice, key?)` | Read and change the stored theme: `system`, `light` or `dark` |
| `switches(root?)` | Flips a `[data-hv-switch]` on click unless it's disabled or busy. Fires `hv-switch-change` with `{ checked }`. |
| `segmented(root?)` | Presses the clicked button in a `[data-hv-segmented]` group. Fires `hv-segment-change` with `{ value }`. |
| `dialogs(root?)` | `[data-hv-open="<id>"]` opens a dialog, managed or hand-written, and a link that does so doesn't navigate, even under `ClientRouter`; `[data-hv-close]` closes it with its value as `returnValue`; a press on the backdrop closes it unless it has `data-hv-static`. Focus goes back to the opener. Fires `hv-dialog-close` with `{ returnValue }`. `openDialog(dialog)` opens one from code. `Dialog` binds it; a page with only hand-written dialogs calls `onPage(dialogs)` itself, or a `data-hv-open` link just navigates. |
| `menus(root?)` | Opens a `[data-hv-menu]` from its button or the arrow keys; arrows, Home and End move, Escape and Tab close, and a press outside closes. Choosing checks a radio item. Fires `hv-menu-select` with `{ value, label }`. |
| `toast(text, tone?)` | Shows a `done` note or an `error` in the `Toaster` and returns a function that takes it away. The same text twice is one toast; past three, notes go before failures. Notes leave after `TOAST_MS`, not counting time the pointer or focus spends in the toaster; failures stay until dismissed. |
| `toaster(root?)` | Renders the toasts, fills the live regions a frame later, dismisses on Escape, and sits inside an open dialog above its footer. A dismiss from the keyboard moves focus to the next toast; one from the pointer leaves focus where it was. |
| `tooltips(root?)` | Shows `[data-tooltip]` on hover and keyboard focus. It stays while the pointer is over the control or the tooltip, and goes `TOOLTIP_HIDE_MS` after it leaves both; Escape hides it. |
| `appShell(root?)` | The `[data-hv-shell-toggle]` button hides and shows the sidebar on a wide screen, stores the choice under the shell's `data-key`, and fires `hv-sidebar-change` with `{ hidden }`. Up to `DRAWER_QUERY` it opens a drawer: focus moves in, the main column and the skip link go inert, the page stops scrolling, and Escape, a press on `[data-hv-shell-close]`, or a wider screen closes it. Focus goes back to the toggle without scrolling. Fires `hv-drawer-change` with `{ open }`. |
| `navGroups(root?)` | A `[data-hv-nav-group]` button collapses its list and stores the collapsed names under its `[data-hv-nav]`'s `data-key`. Fires `hv-nav-group-change` with `{ name, expanded }`. |
| `saveBars(root?)` | Shows each `[data-hv-save-bar]` while its form differs from its saved values, says "Unsaved changes" once, and resets the form on Discard, leaving focus at the bar's place in the page. Without a form, Save fires `hv-save` and Discard fires `hv-discard`. Sets `--hv-save-bar-h` on the root while a bar shows, so toasts sit above it. A control in `hv-main` or `hv-site-main` focused under the bar scrolls clear of it, whether WebKit left it there or code focused it with `focus({ preventScroll: true })`. One focused during a press, by a label or by a widget's script, moves only if the bar hides all of it; one in a dialog stays where it is. |
| `setSaveState(target, state)` | Tells a bar, or its form, where its changes stand: `clean`, `dirty` (with a `problem` that holds Save back, describes it, and is announced), `saving`, `saved` or `failed` (with its `error`). `clean` and `saved` make the form's values the saved ones and fire `hv-saved` on it. Leaving `saving` toasts how it went, unless the bar is `quiet`. |
| `unsavedGuard()`, `guardHistory()` | Ask before unsaved changes are left: a link out, a `ClientRouter` navigation, and the browser's own prompt on close or reload; `guardHistory` holds Back and Forward. A form saving itself leaves without asking. Both last as long as the document. |
| `setKeep(target, paths)` | Sets the `KeptPath`s a bar, or its form, keeps its changes on, as `data-hv-keep`, with spaces encoded; an empty list clears them. |
| `confirmDiscard(doc?, to?)`, `unsavedBars()` | `confirmDiscard` asks "Discard unsaved changes?" and resolves `true` once they're discarded, or straight away when there are none; call it before navigating from code. Given where the move goes, `to`, it leaves out the bars that keep their changes there. `unsavedBars` lists the bars holding changes. |
| `listInputs(root?)` | Typing in the last row opens another, × removes a row, Backspace in an empty row goes to the one above, and a pasted list becomes rows. The list fires `input` when rows come or go, and a form reset puts its saved rows back. `listItems(list)` reads it; `splitItems(text, separators?)` splits a paste. |
| `typeahead(root, options)` | Asks `suggest(query, signal)` as the field is typed in, after `delay` (`TYPEAHEAD_DELAY`) and from `minLength` characters, and lists the answer through `describe(item)`. Arrows move, Enter or a click picks, Escape closes. A pick fills the field with `value(item)` (its label by default), fires `input` and calls `onPick(item)`. |
| `searchFields(root?)` | A search field's Clear shows while it holds text; a press empties it, fires `input`, and refocuses it. |
| `viewToggles(root?)` | A `[data-hv-view-toggle]` press switches its list between `list` and `table`, keeps the choice under `viewKey(list)` (`hv.view.<list>`), sets `data-view` on the element it controls, and fires `hv-view-change` with `{ list, view }`. |
| `listControls(root?)` | Each change to a list's sort, direction, or filters updates their labels and fires `hv-list-change` on the controls with `{ list, state }`. `readList(id)` reads the state; `setListState(id, state)` puts one in without firing. |
| `applyList(items, state, sorts, filters, tieBreak)` | The items that pass every filter, sorted, with missing values last; `passes()` and `activeFilters()` are its parts. |
| `copyButtons(root?)` | A `[data-hv-copy]` press copies its value, then shows `data-copied`, or `data-failed` if the copy fails, for `COPIED_MS`. It first sends a bubbling `hv-copy` event; a listener that sets `event.detail.value` to a `Promise<string>` has that copied instead, with the button `aria-busy` until it settles. It waits `data-hv-copy-wait` milliseconds at most, or `COPY_WAIT_MS` (10 seconds), and a slower source fails at that limit. An empty value, fixed or promised, fails rather than emptying the clipboard. A fixed value the clipboard refuses, or that has no clipboard to go to, is copied from a selection instead. |
| `pickMenuItem(menu, value)` | Checks a menu's radio item by value, as a choice from its list would. |
| `fill(template, values)`, `icon(ref)`, `glyph(ref)` | Browser rendering, above. `glyph()` gives an icon's `<svg>` attributes and path; `iconProps(ref)` gives the `Icon` props for an `IconRef`. |

The components work with or without Astro's `ClientRouter`. A behaviour
delegates its events from `root` (the document by default) and keys on
`data-hv-*` attributes, so markup rendered later works without another call.
Each returns a cleanup function, and binding one twice to the same root is a
no-op, even through two different wrapper functions or two copies of the
module. Nothing outlives its page: listeners, observers and timers go on
`astro:before-swap`. The unsaved-changes guard is the exception: it stays for
the life of the document, so it keeps hearing `popstate` before the router.

A setup registered on one page runs on every page after it, so a setup for one
page's markup should return early when that markup isn't there.

### Forms

A `SaveBar` inside a form counts its changes, `ListInput` rows included, and
holds every way off the page while they're unsaved. The page saves the form on
`submit` and says how it went; the bar does the rest. A `Typeahead` asks the
page for its suggestions, so lookups like handle search stay in the app.

```astro
<form id="client">
  <ListInput label="Redirect URIs" itemLabel="Redirect URI" name="redirect_uris" items={uris} type="url" />
  <Typeahead id="owner" label="Owner" name="owner" />
  <SaveBar />
</form>

<script>
  import { onPage, setSaveState, typeahead } from "@happyview/design-system/behaviors";

  onPage(() => {
    const form = document.querySelector<HTMLFormElement>("#client");
    const owner = document.querySelector<HTMLInputElement>("#owner");
    if (!form || !owner) return;
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      setSaveState(form, { status: "saving" });
      const response = await fetch("/api/client", { method: "POST", body: new FormData(form) });
      setSaveState(form, response.ok ? { status: "saved" } : { status: "failed", error: "The client wasn't saved." });
    });
    return typeahead(owner, {
      suggest: (query, signal) => searchAccounts(query, signal),
      describe: (account) => ({ label: account.handle, detail: account.displayName }),
    });
  });
</script>
```

With `ClientRouter`, put `UnsavedGuard` in `<head>` before `<ClientRouter />`
so Back and Forward ask too.

A form that spans several paths, such as one tab each, names them in the bar's
`keep`: a path, or one ending `/*` for it and every path below. Links, Back and
Forward, and `ClientRouter` moves to those paths don't ask, and the changes stay.
A `ClientRouter` swap, Back and Forward included, renders the page anew. So it
honors `keep` only for a bar and form inside a `transition:persist` element, or
a bar with `keepsDraft` (`data-hv-keep-draft`), where the page carries the draft
across the swap itself. Otherwise it asks. Keep only paths that render the same
form, because `transition:persist` and `keepsDraft` both trust that, and the
guard can't check it. A full page load still asks too.
Where two bars hold changes, a move asks about, and discards, only the ones that
don't keep its path.

Each path is the whole pathname, Astro's `base` included. The entries are split
on whitespace, so a path with a space in it is written with `%20`. For paths only
known in script, `setKeep(bar, paths)` sets them; the guard reads them at each
move.

```astro
<form id="lexicon" transition:persist="lexicon-form">
  <!-- The fields every tab shows or hides -->
  <SaveBar keep={[`/lexicons/${id}/*`]} />
</form>
```

### Working on a linked checkout

With the package linked (`bun link`) rather than installed, its files sit
outside the app, and Vite's dev server refuses them, fonts included, until the
checkout is allowed. Paths are from the app's root, and the list replaces the
default, so it names the app too:

```js
export default defineConfig({
  vite: { server: { fs: { allow: [".", "../../design-system"] } } },
});
```

### Content Security Policy

Every component script is a module that Vite emits as its own file, and the
theme and shell scripts are external classic scripts. Astro inlines a
processed script smaller than `vite.build.assetsInlineLimit`, so an app served
with `script-src 'self'` sets that limit to `0`:

```js
export default defineConfig({ vite: { build: { assetsInlineLimit: 0 } } });
```

The logotype files colour their paths with `fill` attributes, not `style`, so
`style-src` doesn't apply to them.

### The app shell

`AppShell` loads `behaviors/shell-init.js`, an external classic script like the
theme's, before the sidebar, and `Sidebar` loads it again after its nav. Each
run applies what has been parsed so far: the stored hidden sidebar, then the
collapsed groups. It runs again on each `astro:after-swap`, so neither shows
open first. A page that renders the shell's markup itself loads the script in
the same two places.

### Theme

`ThemeScript` paints the stored choice before first paint and again after each
`ClientRouter` swap. `ThemeSwitch` stores it. Both take a `storageKey` (default
`hv-theme`), so an app can keep the key it already uses. With nothing stored,
`data-theme` stays off and HappyUI follows the operating system.

### For the dashboard

The dashboard's plan (HAP-803) asked nine questions. In short:

1. **Browser rendering**: the markup contract, with `<template>` and `fill()`
   for composites. No render functions.
2. **Behaviour**: modules a page attaches to its own markup, delegated from a
   root, as well as inside each component's `<script>`.
3. **The interim**: today's `hv-*` classes keep working; a rename or removal
   is a major version.
4. **Scope and order**: this release has the site pieces, the theme, the
   dashboard's primitives (button, field, switch, segmented, tabs, state,
   pager, dialog and sheet, menu, toast, and tooltip), the app shell (frame,
   sidebar, nav groups, top bar, crumbs, and account menu), and the
   dashboard's icons, all with their current class names, then the save bar,
   its unsaved-changes guard, the list input, the typeahead, the search field,
   toolbar, list controls, view toggle, code block, and chart tokens. Pieces
   only one product needs stay in that product, in the shell's slots.
5. **CSP**: external modules; set `assetsInlineLimit` to `0`.
6. **Theme**: yes, `ThemeScript` and `ThemeSwitch`.
7. **Charts**: they stay in each app for now; their colours become tokens.
8. **Testing**: Vitest, with Astro's container API for components and
   happy-dom for behaviours (`tests/astro`), and Playwright on the built
   playground for focus, scroll, and layout (`tests/browser`), in Chromium,
   with the unsaved-changes and stacked-table checks in WebKit too.
9. **Releases**: every `feat:` or `fix:` merged to `main` publishes a version.

## Theming

Both themes are first class and independently gated. The system follows the
operating system by default; an explicit `data-theme` overrides it:

```html
<html>                      <!-- follows prefers-color-scheme -->
<html data-theme="dark">    <!-- forces dark -->
<html data-theme="light">   <!-- forces light -->
```

The dark values are written twice — once under the media query, once under the
attribute — because plain CSS with no build step has no way to share them. A
test asserts the two blocks are identical, so they cannot drift apart and hand
one palette to a system-dark user and a different one to someone who clicked a
toggle.

## Token names are a public API

Renaming a token is a **major** version. Adding one is a minor version, and
changing a *value* is a patch unless it changes meaning.

The full surface is pinned in `tests/tokens.test.ts` as an explicit list, so a
token cannot be added, removed or renamed by accident — the suite fails until
the change is made on purpose.

## What is enforced

`bun test` fails the build if any of this regresses. It is not advisory.

- Body and muted text at **7:1** against *every* ground — `bg`, `surface` and
  `surface-raised`, not just the page background. `surface-raised` is where
  card text actually lives and is the stricter ground in both themes.
- Semantic and brand colours at 7:1, each paired with a foreground solved
  alongside it.
- Chart series at **3:1** against every ground, and pairwise separated on four
  independent axes: luminance (survives greyscale), OKLab ΔE, total hue span,
  and **simulated ΔE under deuteranopia, protanopia and tritanopia**.
- Every colour inside the sRGB gamut, asserted rather than assumed — luminance
  is computed on clamped channels, so without this an unrenderable colour is
  silently rescued by the clamp and passes.
- The brand mark equals the logotype's cyan, in both themes.
- In `components.css`: no animation loops (the Once Rule), and every
  transition or animation is switched off under `prefers-reduced-motion:
  reduce`.

The colour-vision gate exists because a palette that passed every other check
still collapsed to ΔE 0.06 for a red-green colour-blind viewer. Lightness
spread turns out to *be* the protection, because simulation collapses hue —
which is also why chart vibrancy has a ceiling here, and it is an accessibility
limit rather than a matter of taste.

See [`docs/color-constraints.md`](docs/color-constraints.md) for the exact
bars, the room left inside them, and the two things arithmetic has already
settled about the palette.

## Releases

Automated with [semantic-release](https://semantic-release.gitbook.io/) on
every merge to `main`. Do not bump the version by hand and do not push tags —
semantic-release owns both, and a hand-pushed tag races it for control of the
version.

Commits must follow [Conventional Commits](https://www.conventionalcommits.org/):

| Prefix | Bump | Use for |
| --- | --- | --- |
| `fix:` | patch | a token value corrected, a gate tightened |
| `feat:` | minor | a token added — additive, so never breaking |
| `feat!:` or a `BREAKING CHANGE:` footer | major | a token **renamed or removed** |

That table is the versioning rule from above, mechanised: token names are the
public API, so renaming one is the thing that has to be a major.

Publishing authenticates by OIDC trusted publishing — there is no `NPM_TOKEN`
— which also means provenance attestations are generated automatically. The
trusted publisher on npmjs.com is registered against this repository *and this
workflow filename*, so renaming `.github/workflows/publish.yml` breaks
releases until the publisher is updated to match.

## Development

```bash
bun install
bun test          # the gates
bun run test:astro # the Astro components and behaviours
bun run build-playground && bun run test:browser # focus, scroll, and layout in Chromium
bun run playground # http://localhost:5292, every component
bun run typecheck
bun run storybook # http://localhost:6006
bun run build     # emits dist/
```

## License

MIT
