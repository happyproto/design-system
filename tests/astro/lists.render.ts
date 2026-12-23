import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { beforeAll, describe, expect, test } from "vitest";
import CodeBlock from "../../src/astro/CodeBlock.astro";
import CopyButton from "../../src/astro/CopyButton.astro";
import ListControls from "../../src/astro/ListControls.astro";
import ListFilters from "../../src/astro/ListFilters.astro";
import SearchField from "../../src/astro/SearchField.astro";
import ViewToggle from "../../src/astro/ViewToggle.astro";

let container: AstroContainer;
beforeAll(async () => {
  container = await AstroContainer.create();
});

const render = (component: Parameters<AstroContainer["renderToString"]>[0], options?: Parameters<AstroContainer["renderToString"]>[1]) =>
  container.renderToString(component, options);

describe("SearchField", () => {
  test("shows its label above the box, with Clear hidden while it's empty", async () => {
    const html = await render(SearchField, { props: { label: "Search plugins", id: "q", name: "q" } });
    expect(html).toMatch(/^<div class="hv-field hv-search" data-hv-search><label for="q" class="hv-field-label">Search plugins<\/label><div class="hv-search-box">/);
    expect(html).toContain('<input id="q" type="search" class="hv-input hv-input--search" autocomplete="off" name="q">');
    expect(html).toContain('<button aria-label="Clear search" data-tooltip="Clear search" hidden type="button" class="hv-icon-button hv-icon-button--ghost hv-icon-button--sm hv-search-clear">');
  });

  test("a wide one fills its row, a filled one shows Clear, and the label can be for screen readers only", async () => {
    const html = await render(SearchField, { props: { label: "Search", id: "q", wide: true, hideLabel: true, value: "lex", clearLabel: "Clear" } });
    expect(html).toMatch(/^<div class="hv-field hv-search hv-search--wide" data-hv-search><label for="q" class="hv-visually-hidden">Search<\/label>/);
    expect(html).toContain('value="lex"');
    expect(html).toContain('<button aria-label="Clear" data-tooltip="Clear" type="button"');
  });
});

describe("ViewToggle", () => {
  test("names what a press does, and controls the list it switches", async () => {
    const html = await render(ViewToggle, { props: { list: "lexicons", label: "lexicons", controls: "lexicon-list" } });
    expect(html).toMatch(
      /^<button type="button" class="hv-icon-button hv-icon-button--secondary" aria-label="Show lexicons as a table" aria-controls="lexicon-list" data-tooltip="Show lexicons as a table" data-hv-view-toggle="lexicons" data-view="list" data-label-list="Show lexicons as a table" data-label-table="Show lexicons as cards">/,
    );
    expect(html).toMatch(/<svg[^>]*data-icon="list"[^>]*>.*<svg[^>]*data-icon="table"/);
    expect(html).toMatch(/<\/button><script src="[^"]*view-toggle-init\.js[^"]*"><\/script>/);
  });

  test("starts as a table when told to", async () => {
    const html = await render(ViewToggle, { props: { list: "l", label: "jobs", controls: "c", value: "table", cardsLabel: "Cards" } });
    expect(html).toContain('aria-label="Cards"');
    expect(html).toContain('data-view="table"');
  });
});

describe("ListControls", () => {
  const sorts = [
    { id: "name", label: "Name" },
    { id: "updated", label: "Updated" },
  ];

  test("renders the sort menu, the direction, and Filters for the list", async () => {
    const html = await render(ListControls, { props: { id: "jobs", sorts, sort: "updated", descending: true, filters: true } });
    expect(html).toMatch(/^<div class="hv-list-controls" id="jobs" data-hv-list-controls data-label-sort="Sort"/);
    expect(html).toMatch(/<div class="hv-menu" data-hv-menu id="jobs-sort" data-hv-list-sort>/);
    expect(html).toContain("<span>Sort: Updated</span>");
    expect(html).toContain('value="updated" role="menuitemradio" aria-checked="true"');
    expect(html).toContain('aria-label="Descending; switch to ascending"');
    expect(html).toContain('data-direction="descending"');
    expect(html).toMatch(/<button aria-expanded="false" aria-controls="jobs-filters" data-hv-list-toggle type="button" class="hv-button hv-button--secondary">.*<span>Filters<\/span>/);
  });

  test("leaves out Filters unless asked, and sorts on the first field by default", async () => {
    const html = await render(ListControls, { props: { id: "l", sorts } });
    expect(html).not.toContain("data-hv-list-toggle");
    expect(html).toContain("<span>Sort: Name</span>");
    expect(html).toContain('data-direction="ascending"');
  });
});

describe("ListFilters", () => {
  test("a choice is a menu set to Any; dates and numbers are two labelled ends", async () => {
    const html = await render(ListFilters, {
      props: {
        id: "jobs",
        filters: [
          { kind: "choice", id: "state", label: "State", options: [{ value: "failed", label: "Failed" }] },
          { kind: "dates", id: "ran", label: "Ran" },
          { kind: "numbers", id: "records", label: "Records" },
        ],
      },
    });
    expect(html).toMatch(/^<section id="jobs-filters" class="hv-filter-panel" aria-labelledby="jobs-filters-title" hidden data-hv-list-filters="jobs">/);
    expect(html).toMatch(/<div class="hv-menu hv-menu--fill" data-hv-menu id="jobs-filters-state" data-filter="state">/);
    expect(html).toContain('<legend class="hv-field-label">Ran</legend>');
    expect(html).toContain('<label for="jobs-filters-ran-from" class="hv-field-label">From</label>');
    expect(html).toContain('<input id="jobs-filters-ran-to" class="hv-input" type="date" data-filter="ran" data-end="to">');
    expect(html).toContain('<input id="jobs-filters-records-min" class="hv-input" type="number" min="0" inputmode="numeric" data-filter="records" data-end="min">');
    expect(html).toMatch(/<div class="hv-section-actions" data-hv-list-clear hidden>/);
  });
});

describe("CodeBlock", () => {
  test("numbers its lines, marks the ones it's told to, and escapes the code", async () => {
    const html = await render(CodeBlock, { props: { label: "lexicon.json", code: '{\n  "a": "<b>"\n}\n', marks: { 2: "error" } } });
    const id = /<span id="(code-[^"]+)">lexicon.json<\/span>/.exec(html)?.[1];
    expect(html).toMatch(/^<figure class="hv-code"><figcaption class="hv-code-head"><span id="code-[^"]+">lexicon.json<\/span><\/figcaption>/);
    expect(html).toContain(
      `<pre tabindex="0" aria-labelledby="${id}"><code><span class="hv-code-line"><span class="hv-code-gutter" aria-hidden="true">1</span>{</span><span class="hv-code-line" data-mark="error"><span class="hv-code-gutter" aria-hidden="true">2</span>  &quot;a&quot;: &quot;&lt;b&gt;&quot;</span><span class="hv-code-line"><span class="hv-code-gutter" aria-hidden="true">3</span>}</span></code></pre>`,
    );
  });

  test("puts a copy button for the whole text in its head", async () => {
    const html = await render(CodeBlock, { props: { label: "lua", code: "a()\nb()\n", copyLabel: "Copy the Lua line" } });
    expect(html).toContain('aria-label="Copy the Lua line"');
    expect(html).toContain('data-hv-copy="a()\nb()"');
  });
});

test("CopyButton carries its value, its name, and a live region for Copied", async () => {
  const html = await render(CopyButton, { props: { value: "did:plc:x", label: "Copy the DID" } });
  expect(html).toMatch(/^<span class="hv-copy"><button type="button" class="hv-icon-button hv-icon-button--ghost hv-icon-button--sm" aria-label="Copy the DID" data-tooltip="Copy the DID" data-hv-copy="did:plc:x">/);
  expect(html).toContain(`<span class="hv-visually-hidden" aria-live="polite" data-hv-copy-said data-copied-text="Copied" data-failed-text="Couldn't copy"></span>`);
  expect(html).toMatch(/<svg[^>]*data-icon="failed"/);
});

test("CopyButton tells its behaviour how long to wait for text", async () => {
  const html = await render(CopyButton, { props: { label: "Copy the install", wait: 30_000 } });
  expect(html).toContain(' data-hv-copy data-hv-copy-wait="30000">');
});
