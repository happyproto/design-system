import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { beforeAll, describe, expect, test } from "vitest";
import Badge from "../../src/astro/Badge.astro";
import Button from "../../src/astro/Button.astro";
import Dialog from "../../src/astro/Dialog.astro";
import Field from "../../src/astro/Field.astro";
import IconButton from "../../src/astro/IconButton.astro";
import Input from "../../src/astro/Input.astro";
import Menu from "../../src/astro/Menu.astro";
import Pager from "../../src/astro/Pager.astro";
import PanelTabs from "../../src/astro/PanelTabs.astro";
import Segmented from "../../src/astro/Segmented.astro";
import Select from "../../src/astro/Select.astro";
import State from "../../src/astro/State.astro";
import Switch from "../../src/astro/Switch.astro";
import Tabs from "../../src/astro/Tabs.astro";
import Textarea from "../../src/astro/Textarea.astro";
import Toaster from "../../src/astro/Toaster.astro";

let container: AstroContainer;
beforeAll(async () => {
  container = await AstroContainer.create();
});

const render = (component: Parameters<AstroContainer["renderToString"]>[0], options?: Parameters<AstroContainer["renderToString"]>[1]) =>
  container.renderToString(component, options);

describe("Button", () => {
  test("is a secondary button by default, with its icon before the label", async () => {
    const html = await render(Button, { props: { icon: "check" }, slots: { default: "Save" } });
    expect(html).toMatch(/^<button type="button" class="hv-button hv-button--secondary"><span class="hv-button-body"><svg class="hv-icon"[^>]*><path d="M3 8.5l3 3 7-7"><\/path><\/svg><span>Save<\/span><\/span><\/button>$/);
  });

  test("puts the icon after the label, and takes variant, size and passed attributes", async () => {
    const html = await render(Button, {
      props: { variant: "primary", size: "sm", icon: "chevron-right", iconAt: "end", type: "submit", id: "go", class: "extra" },
      slots: { default: "Next" },
    });
    expect(html).toContain('<button id="go" type="submit" class="hv-button hv-button--primary hv-button--sm extra">');
    expect(html).toMatch(/<span>Next<\/span><svg class="hv-icon"/);
  });

  test("loading keeps the label, swaps the icon for a spinner and stays focusable", async () => {
    const html = await render(Button, { props: { loading: true, icon: "check" }, slots: { default: "Save" } });
    expect(html).toContain('<button aria-busy="true" aria-disabled="true" data-loading type="button" class="hv-button hv-button--secondary">');
    expect(html).toContain('<span class="hv-spinner" aria-hidden="true"></span><span>Save</span>');
    expect(html).not.toContain("<svg");
    expect(html).not.toContain(" disabled");
  });

  test("can't submit its form while loading", async () => {
    const html = await render(Button, { props: { loading: true, type: "submit" }, slots: { default: "Save" } });
    expect(html).toContain('data-loading type="button"');
  });

  test("is a link with an href, and a link without one when disabled", async () => {
    expect(await render(Button, { props: { href: "/docs/", size: "lg" }, slots: { default: "Docs" } })).toContain(
      '<a href="/docs/" class="hv-button hv-button--secondary hv-button--lg">',
    );
    const off = await render(Button, { props: { href: "/docs/", disabled: true }, slots: { default: "Docs" } });
    expect(off).toContain('<a aria-disabled="true" role="link" class="hv-button hv-button--secondary">');
  });
});

describe("IconButton", () => {
  test("is named by its label, which is also its tooltip", async () => {
    const html = await render(IconButton, { props: { label: "Close", icon: "close", variant: "ghost", size: "sm" } });
    expect(html).toContain('<button aria-label="Close" data-tooltip="Close" type="button" class="hv-icon-button hv-icon-button--ghost hv-icon-button--sm">');
    expect(html).toContain('<path d="M4 4l8 8M12 4l-8 8">');
  });

  test("is secondary by default and a link with an href", async () => {
    const html = await render(IconButton, { props: { label: "Open", icon: "external", href: "/x" } });
    expect(html).toContain('<a aria-label="Open" data-tooltip="Open" href="/x" class="hv-icon-button hv-icon-button--secondary">');
  });
});

test("Badge carries its tone, neutral by default", async () => {
  expect(await render(Badge, { slots: { default: "draft" } })).toBe('<span class="hv-badge hv-badge--neutral">draft</span>');
  expect(await render(Badge, { props: { tone: "warning", "data-hv-slot": "state" }, slots: { default: "late" } })).toBe(
    '<span class="hv-badge hv-badge--warning" data-hv-slot="state">late</span>',
  );
});

describe("Field", () => {
  test("labels the control in its slot and describes it by its error, then its helper", async () => {
    const html = await render(Field, {
      props: { label: "Retention", helper: "Default: 3", error: "Too long" },
      slots: { default: '<input class="hv-input" id="days" name="days" placeholder="a > b">' },
    });
    expect(html).toContain('<div class="hv-field hv-field--invalid">');
    expect(html).toContain('<label for="days" class="hv-field-label">Retention</label>');
    expect(html).toContain('<input aria-describedby="days-error days-helper" aria-invalid="true" class="hv-input" id="days" name="days" placeholder="a > b">');
    expect(html).toContain('<p id="days-error" class="hv-field-error">Too long</p><p id="days-helper" class="hv-field-helper">Default: 3</p>');
  });

  test("gives a control without an id one, and keeps what already describes it", async () => {
    const html = await render(Field, {
      props: { label: "Notes", helper: "One a line", hideLabel: true, layout: "inline", id: "wrap" },
      slots: { default: '<textarea class="hv-input hv-textarea" aria-describedby="hint" aria-invalid="true"></textarea>' },
    });
    const id = /<label for="([^"]+)" class="hv-visually-hidden">Notes<\/label>/.exec(html)?.[1];
    expect(id).toBeTruthy();
    expect(html).toContain('<div class="hv-field hv-field--inline" id="wrap">');
    expect(html).toContain(`<textarea id="${id}" aria-describedby="${id}-helper hint" class="hv-input hv-textarea" aria-invalid="true">`);
  });

  test("keeps every character of the control's attributes", async () => {
    const html = await render(Field, {
      props: { label: "Price" },
      slots: { default: `<input class="hv-input" id="price" value="a$$b$&c$'d"> after` },
    });
    expect(html).toContain(`<input class="hv-input" id="price" value="a$$b$&c$'d"> after`);
  });

  test("wires the thin controls", async () => {
    expect(await render(Input, { props: { name: "n", variant: "compact" } })).toBe('<input class="hv-input hv-input--compact" type="text" name="n">');
    expect(await render(Textarea, { props: { name: "t", value: "a" } })).toBe('<textarea class="hv-input hv-textarea" name="t">a</textarea>');
    const select = await render(Select, { props: { name: "s", value: "b", options: [{ value: "a", label: "A" }, { value: "b", label: "B" }] } });
    expect(select).toBe('<select class="hv-select" name="s"><option value="a">A</option><option value="b" selected>B</option></select>');
  });
});

describe("Switch", () => {
  test("is a labelled settings-row switch, described by its error then its description", async () => {
    const html = await render(Switch, {
      props: { id: "index", label: "Index records", description: "From the network", error: "Couldn't save", checked: true },
    });
    expect(html).toContain('<div class="hv-setting" id="index"><div class="hv-setting-text"><label for="index-switch" class="hv-setting-label">Index records</label>');
    expect(html).toContain('<p id="index-switch-description" class="hv-sub">From the network</p>');
    expect(html).toContain('<p id="index-switch-error" class="hv-field-error">Couldn&#39;t save</p>');
    expect(html).toContain(
      '<button id="index-switch" type="button" role="switch" class="hv-switch" aria-checked="true" aria-describedby="index-switch-error index-switch-description" aria-invalid="true" data-hv-switch><span class="hv-switch-thumb" aria-hidden="true"></span></button>',
    );
  });

  test("shows a spinner while it saves, and carries disabled and its after slot", async () => {
    const html = await render(Switch, { props: { id: "s", label: "On", loading: true, disabled: true }, slots: { after: '<a class="hv-reset-link">Reset</a>' } });
    expect(html).toContain('<div class="hv-switch-control"><span class="hv-spinner" aria-hidden="true"></span><button');
    expect(html).toContain('aria-checked="false" aria-busy="true" disabled data-hv-switch>');
    expect(html).toContain('</button><a class="hv-reset-link">Reset</a></div>');
  });
});

test("Segmented presses the current value in a named group", async () => {
  const html = await render(Segmented, {
    props: { label: "Range", value: "week", options: [{ value: "day", label: "Day" }, { value: "week", label: "Week" }] },
  });
  expect(html).toContain('<div class="hv-segmented" role="group" aria-label="Range" data-hv-segmented>');
  expect(html).toContain('<button type="button" class="hv-segment" value="day" aria-pressed="false">Day</button>');
  expect(html).toContain('<button type="button" class="hv-segment" value="week" aria-pressed="true">Week</button>');
});

test("Tabs are links in a nav, the current one marked and a disabled one inert", async () => {
  const html = await render(Tabs, {
    props: {
      label: "Sections",
      current: "logs",
      items: [
        { key: "overview", label: "Overview", href: "/o/" },
        { key: "logs", label: "Logs", href: "/l/" },
        { key: "soon", label: "Soon", href: "/s/", disabled: true },
      ],
    },
  });
  expect(html).toContain('<nav class="hv-tabs" aria-label="Sections"><ul>');
  expect(html).toContain('<li><a class="hv-tab" href="/o/">Overview</a></li>');
  expect(html).toContain('<li><a class="hv-tab" href="/l/" aria-current="page">Logs</a></li>');
  expect(html).toContain('<li><span class="hv-tab" role="link" aria-disabled="true">Soon</span></li>');
});

test("PanelTabs give each tab its own panel and show only the selected one", async () => {
  const html = await render(PanelTabs, {
    props: { id: "plugin", label: "Plugin", selected: "versions", tabs: [{ key: "overview", label: "Overview" }, { key: "versions", label: "Versions" }] },
    slots: { overview: "<p>o</p>", versions: "<p>v</p>" },
  });
  expect(html).toContain('<div class="hv-tabs" id="plugin" data-hv-tabs><ul role="tablist" aria-label="Plugin">');
  expect(html).toContain(
    '<li role="presentation"><button type="button" role="tab" id="plugin-overview" class="hv-tab" aria-selected="false" aria-controls="plugin-overview-panel" tabindex="-1">Overview</button></li>',
  );
  expect(html).toContain('aria-selected="true" aria-controls="plugin-versions-panel" tabindex="0">Versions</button>');
  expect(html).toContain('<div class="hv-tab-panel" role="tabpanel" id="plugin-overview-panel" aria-labelledby="plugin-overview" tabindex="0" hidden><p>o</p></div>');
  expect(html).toContain('<div class="hv-tab-panel" role="tabpanel" id="plugin-versions-panel" aria-labelledby="plugin-versions" tabindex="0"><p>v</p></div>');
});

describe("State", () => {
  test("loading announces itself beside a spinner", async () => {
    expect(await render(State, { props: { kind: "loading", label: "Loading lexicons" } })).toBe(
      '<div class="hv-state hv-state--loading" role="status"><span class="hv-spinner" aria-hidden="true"></span><p>Loading lexicons</p></div>',
    );
  });

  test("skeleton rows hold the shape and say what's loading", async () => {
    const html = await render(State, { props: { kind: "skeleton", label: "Loading jobs", rows: 2 } });
    expect(html).toBe(
      '<div class="hv-skeleton" role="status"><span class="hv-visually-hidden">Loading jobs</span><div class="hv-skeleton-row" aria-hidden="true"></div><div class="hv-skeleton-row" aria-hidden="true"></div></div>',
    );
  });

  test("empty has a title, a body and an action", async () => {
    const html = await render(State, { props: { kind: "empty", title: "No lexicons yet", level: 3 }, slots: { default: "<p>Add one.</p>", action: "<a>Add</a>" } });
    expect(html).toBe(
      '<div class="hv-state hv-state--empty"><h3 class="hv-state-title">No lexicons yet</h3><div class="hv-state-body"><p>Add one.</p></div><div class="hv-state-action"><a>Add</a></div></div>',
    );
  });

  test("an error and a refusal are alerts with their own icons", async () => {
    const error = await render(State, { props: { kind: "error", title: "Couldn't load jobs", message: "The instance is down." } });
    expect(error).toMatch(/^<div class="hv-state hv-state--error" role="alert"><svg class="hv-icon"[^>]*><path d="M8 2l6.5/);
    expect(error).toContain('<h2 class="hv-state-title">Couldn&#39;t load jobs</h2><div class="hv-state-body"><p>The instance is down.</p></div></div>');
    const refused = await render(State, { props: { kind: "refused", title: "Owners only" } });
    expect(refused).toMatch(/^<div class="hv-state hv-state--refused" role="alert"><svg class="hv-icon"[^>]*><path d="M4.5 7h7/);
    expect(refused).not.toContain("hv-state-body");
  });
});

describe("Pager", () => {
  test("is buttons marked data-hv-page without hrefs, with where you are", async () => {
    const html = await render(Pager, { props: { label: "Records", start: 1, end: 25, total: 1300, disabled: ["prev"] } });
    expect(html).toMatch(/^<nav class="hv-pager" aria-label="Records"><button data-hv-page="prev" type="button" disabled class="hv-button hv-button--secondary">/);
    expect(html).toContain('<span class="hv-pager-status">1–25 of 1,300</span>');
    expect(html).toContain('<button data-hv-page="next" type="button" class="hv-button hv-button--secondary">');
    expect(html).toMatch(/<span>Next<\/span><svg class="hv-icon"[^>]*><path d="M6 4l4 4-4 4">/);
  });

  test("is links with hrefs; a side without one is off", async () => {
    const html = await render(Pager, { props: { label: "Records", start: 26, end: 50, href: { prev: "?page=1" } } });
    expect(html).toContain('<a rel="prev" href="?page=1" class="hv-button hv-button--secondary">');
    expect(html).toContain('<span class="hv-pager-status">26–50</span>');
    expect(html).toContain('<a aria-disabled="true" role="link" rel="next" class="hv-button hv-button--secondary">');
  });
});

describe("Dialog", () => {
  test("a danger dialog asks its question, is described by its body and opens on Cancel", async () => {
    const html = await render(Dialog, { props: { id: "remove", title: "Remove this service?", confirm: "Remove service", tone: "danger" }, slots: { default: "<p>It stops at once.</p>" } });
    expect(html).toContain('<dialog id="remove" class="hv-dialog" aria-labelledby="remove-title" aria-describedby="remove-body" data-hv-dialog="dialog" data-hv-static>');
    expect(html).toContain('<div class="hv-sheet-head"><h2 id="remove-title" class="hv-dialog-title">Remove this service?</h2><button aria-label="Close" data-tooltip="Close" data-hv-close');
    expect(html).toContain('<div class="hv-sheet-body"><div id="remove-body" class="hv-dialog-body"><p>It stops at once.</p></div></div>');
    expect(html).toContain('<div class="hv-dialog-actions"><button data-hv-close="cancel" autofocus type="button" class="hv-button hv-button--secondary">');
    expect(html).toContain('<button data-hv-close="confirm" type="button" class="hv-button hv-button--danger"><span class="hv-button-body"><span>Remove service</span>');
  });

  test("a form dialog can leave its body out of its description", async () => {
    const html = await render(Dialog, { props: { id: "add", title: "Add a key", confirm: "Add key", description: "none" }, slots: { default: "<label>Name <input></label>" } });
    expect(html).toContain('<dialog id="add" class="hv-dialog" aria-labelledby="add-title" data-hv-dialog="dialog" data-hv-static>');
    expect(html).toContain('<div id="add-body" class="hv-dialog-body"><label>Name <input></label></div>');
  });

  test("a dialog that can't be dismissed has no Close and stops Escape", async () => {
    const html = await render(Dialog, { props: { id: "key", title: "Your new key", confirm: "Done", cancel: false, dismiss: "none", size: "wide" } });
    expect(html).toContain('<dialog id="key" class="hv-dialog hv-dialog--wide" aria-labelledby="key-title" data-hv-dialog="dialog" data-hv-static closedby="none">');
    expect(html).not.toContain('aria-label="Close"');
    expect(html).not.toContain("Cancel");
    expect(html).toContain('<button data-hv-close="confirm" type="button" class="hv-button hv-button--primary">');
  });

  test("a sheet has titles, a body, its own actions and a backdrop that closes it", async () => {
    const html = await render(Dialog, {
      props: { id: "record", title: "at://did/app.bsky.feed.post/1", subtitle: "app.bsky.feed.post", variant: "sheet" },
      slots: { default: "<p>Record</p>", actions: "<button>Save</button>" },
    });
    expect(html).toContain('<dialog id="record" class="hv-dialog" aria-labelledby="record-title" data-hv-dialog="sheet">');
    expect(html).toContain('<div class="hv-sheet-titles"><h2 id="record-title" class="hv-dialog-title">at://did/app.bsky.feed.post/1</h2><p class="hv-sub">app.bsky.feed.post</p></div>');
    expect(html).toContain('<div class="hv-sheet-body"><p>Record</p></div><div class="hv-dialog-actions"><button>Save</button></div></dialog>');
  });

  test("a sheet without actions has no footer", async () => {
    expect(await render(Dialog, { props: { id: "s", title: "S", variant: "sheet" }, slots: { default: "x" } })).not.toContain("hv-dialog-actions");
  });
});

describe("Menu", () => {
  const items = [
    { label: "Edit", value: "edit", icon: "code" as const },
    { separator: true as const },
    { label: "Delete", value: "delete", tone: "danger" as const, detail: "Can't be undone", disabled: true },
  ];

  test("is a split menu button over a hidden menu", async () => {
    const html = await render(Menu, { props: { id: "actions", label: "Actions", items } });
    expect(html).toContain('<div class="hv-menu" data-hv-menu id="actions"><button type="button" id="actions-button" class="hv-button" aria-haspopup="menu" aria-expanded="false" aria-controls="actions-list">');
    expect(html).toContain('<span class="hv-button-body"><span>Actions</span></span><span class="hv-button-split" aria-hidden="true"><svg class="hv-icon"');
    expect(html).toContain('<ul id="actions-list" role="menu" aria-labelledby="actions-button" class="hv-menu-list" hidden>');
    expect(html).toMatch(/<li role="none"><button type="button" value="edit" role="menuitem" class="hv-menu-item"><svg class="hv-icon"[^>]*><path[^>]*><\/path><\/svg>Edit<\/button><\/li>/);
    expect(html).toContain('<li role="separator" class="hv-menu-separator"></li>');
    expect(html).toContain(
      '<button type="button" value="delete" role="menuitem" aria-disabled="true" class="hv-menu-item hv-menu-item--danger"><span class="hv-menu-item-text"><span>Delete</span><span class="hv-menu-detail">Can&#39;t be undone</span></span></button>',
    );
  });

  test("a field menu checks its choice and is named by its label", async () => {
    const html = await render(Menu, {
      props: {
        id: "trigger",
        label: "record.index",
        fill: true,
        labelledby: "trigger-label",
        items: [
          { label: "record.index", value: "record.index", checked: true },
          { label: "record.delete", value: "record.delete", checked: false },
        ],
      },
    });
    expect(html).toContain('<div class="hv-menu hv-menu--fill" data-hv-menu id="trigger">');
    expect(html).toContain('aria-labelledby="trigger-label trigger-button"');
    expect(html).toContain('role="menuitemradio" aria-checked="true" class="hv-menu-item">record.index<span class="hv-menu-check" aria-hidden="true">✓</span></button>');
    expect(html).toContain('role="menuitemradio" aria-checked="false" class="hv-menu-item">record.delete</button>');
  });

  test("an icon menu is named by its label and shows it as a tooltip; a well menu has a chevron", async () => {
    const icon = await render(Menu, { props: { id: "m", label: "More", appearance: "icon", items: [{ label: "A", href: "/a" }] } });
    expect(icon).toContain('class="hv-icon-button" aria-label="More" data-tooltip="More" aria-haspopup="menu"');
    expect(icon).toContain('<a href="/a" role="menuitem" class="hv-menu-item">A</a>');
    const off = await render(Menu, { props: { id: "o", label: "More", items: [{ label: "B", href: "/b", disabled: true }] } });
    expect(off).toContain('<a tabindex="-1" role="menuitem" aria-disabled="true" class="hv-menu-item">B</a>');
    const well = await render(Menu, { props: { id: "w", label: "Project", appearance: "well", items } });
    expect(well).toMatch(/class="hv-well-button"[^>]*><span class="hv-well-label">Project<\/span><svg class="hv-icon"[^>]*><path d="M4 6l4 4 4-4">/);
    const primary = await render(Menu, { props: { id: "p", label: "Add", appearance: "primary", items } });
    expect(primary).toContain('class="hv-button hv-button--primary"');
  });
});

test("Toaster is a named region with a toast template and two empty live regions", async () => {
  const html = await render(Toaster);
  expect(html).toMatch(/^<section class="hv-toasts" aria-label="Notifications" data-hv-toaster><template><div class="hv-toast">/);
  expect(html).toMatch(/<svg class="hv-icon"[^>]*data-hv-slot="done"><path d="M3 8.5l3 3 7-7">/);
  expect(html).toMatch(/<svg class="hv-icon"[^>]*data-hv-slot="error"><path d="M8 2l6.5/);
  expect(html).toContain('<p class="hv-toast-text" data-hv-slot="text"></p>');
  expect(html).toContain('class="hv-icon-button hv-icon-button--ghost hv-icon-button--sm" aria-label="Dismiss" data-tooltip="Dismiss" data-hv-toast-dismiss>');
  expect(/<template>(.*)<\/template>/s.exec(html)![1]).not.toContain("<script");
  expect(html).toContain('<p class="hv-visually-hidden" role="status" aria-live="polite"></p><p class="hv-visually-hidden" role="alert" aria-live="assertive"></p></section>');
});
