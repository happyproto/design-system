import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { beforeAll, describe, expect, test } from "vitest";
import ListInput from "../../src/astro/ListInput.astro";
import SaveBar from "../../src/astro/SaveBar.astro";
import Typeahead from "../../src/astro/Typeahead.astro";
import UnsavedGuard from "../../src/astro/UnsavedGuard.astro";

let container: AstroContainer;
beforeAll(async () => {
  container = await AstroContainer.create();
});

const render = (component: Parameters<AstroContainer["renderToString"]>[0], options?: Parameters<AstroContainer["renderToString"]>[1]) =>
  container.renderToString(component, options);

describe("SaveBar", () => {
  test("is a hidden region with Discard, Save for its form, and the question it asks before leaving", async () => {
    const html = await render(SaveBar, { props: { id: "settings-save", form: "settings" } });
    expect(html).toContain('<div id="settings-save" class="hv-save-bar-slot" data-hv-save-bar data-hv-form="settings" data-saved-text="Saved">');
    expect(html).toContain('<p class="hv-visually-hidden" role="status" aria-live="polite" data-hv-save-said></p>');
    expect(html).toContain('<div class="hv-save-bar" role="region" aria-label="Save changes" hidden>');
    expect(html).toContain('<p id="settings-save-status" class="hv-save-bar-status" data-hv-save-status>Unsaved changes</p>');
    expect(html).toMatch(/<button data-hv-discard hidden type="button" class="hv-button hv-button--secondary">.*<span>Discard<\/span>/);
    expect(html).toMatch(/<button form="settings" data-hv-save type="submit" class="hv-button hv-button--primary">.*<span>Save<\/span>/);
    expect(html).toContain('<p class="hv-visually-hidden" tabindex="-1" data-hv-save-settled></p>');
    expect(html).toMatch(/<dialog id="settings-save-discard" class="hv-dialog" aria-labelledby="settings-save-discard-title" data-hv-dialog="dialog" data-hv-static data-hv-unsaved>/);
    expect(html).toContain("Discard unsaved changes?");
    expect(html).toMatch(/<button data-hv-close="cancel" autofocus type="button"[^>]*>.*<span>Keep editing<\/span>/);
    expect(html).toMatch(/<button data-hv-close="confirm" type="button" class="hv-button hv-button--danger">.*<span>Discard<\/span>/);
  });

  test("names the paths it keeps its changes on, and whether the page keeps the draft", async () => {
    const html = await render(SaveBar, { props: { keep: ["/lexicons/x/*", "/settings"] } });
    expect(html).toMatch(/data-hv-save-bar data-hv-keep="\/lexicons\/x\/\* \/settings" data-saved-text="Saved"/);
    const drafted = await render(SaveBar, { props: { keep: ["/lexicons/x/*"], keepsDraft: true } });
    expect(drafted).toMatch(/data-hv-keep="\/lexicons\/x\/\*" data-hv-keep-draft data-saved-text="Saved"/);
  });

  test("a new one shows from the start; it takes a name, Save's words, the toast, quiet and more actions", async () => {
    const html = await render(SaveBar, {
      props: { isNew: true, quiet: true, label: "Save lexicon", saveLabel: "Publish", savedText: "Published" },
      slots: { actions: '<button type="button" class="hv-button">Review changes</button>' },
    });
    expect(html).toMatch(/data-hv-save-bar data-new data-quiet data-saved-text="Published"/);
    expect(html).toContain('<div class="hv-save-bar" role="region" aria-label="Save lexicon">');
    expect(html).toContain("Not saved yet");
    expect(html).toMatch(/<span>Discard<\/span>.*Review changes.*<span>Publish<\/span>/s);
  });
});

test("UnsavedGuard is only its script", async () => {
  const html = await render(UnsavedGuard);
  expect(html.replace(/<script[\s\S]*?<\/script>/g, "").trim()).toBe("");
});

describe("ListInput", () => {
  test("is a labelled set of numbered rows, an empty one last, and a template for more", async () => {
    const html = await render(ListInput, {
      props: { id: "uris", label: "Redirect URIs", name: "redirect_uris", itemLabel: "Redirect URI", items: ["https://a.test/cb"], placeholder: "https://", type: "url", helper: "Where sign-in returns to." },
    });
    expect(html).toContain(
      '<fieldset id="uris" class="hv-list-input" aria-describedby="uris-helper" data-hv-list-input data-name="redirect_uris" data-item-label="Redirect URI" data-placeholder="https://" data-split="newline comma space">',
    );
    expect(html).toContain('<legend class="hv-field-label">Redirect URIs</legend>');
    expect(html).toContain('<input class="hv-input" type="url" name="redirect_uris" value="https://a.test/cb" aria-label="Redirect URI 1" autocomplete="off" spellcheck="false" autocapitalize="off">');
    expect(html).toContain('<input class="hv-input" type="url" aria-label="Redirect URI 2" placeholder="https://" autocomplete="off" spellcheck="false" autocapitalize="off">');
    expect(html).toMatch(/aria-label="Remove https:\/\/a\.test\/cb"[^>]*data-hv-list-remove/);
    expect(html.match(/data-hv-list-remove hidden/g)).toHaveLength(2);
    expect(html).toContain('<p id="uris-helper" class="hv-field-helper">Where sign-in returns to.</p>');
    expect(html).toMatch(/<template data-hv-list-input-row>\s*<li class="hv-list-input-row">\s*<input class="hv-input" type="url" autocomplete="off"/);
  });

  test("an error rules it and describes it first; it can be disabled and split differently", async () => {
    const html = await render(ListInput, { props: { id: "l", label: "Hosts", name: "hosts", error: "One host is required.", helper: "Hostnames only.", disabled: true, split: ["newline"] } });
    expect(html).toContain('class="hv-list-input hv-field--invalid" aria-describedby="l-error l-helper" disabled data-hv-list-input');
    expect(html).toContain('data-split="newline"');
    expect(html).toContain('<p id="l-error" class="hv-field-error">One host is required.</p>');
  });
});

describe("Typeahead", () => {
  test("is a labelled combobox over an empty listbox, with a live count and an option template", async () => {
    const html = await render(Typeahead, { props: { id: "who", label: "Handle or DID", name: "actor", placeholder: "alice.example.com", helper: "Suggestions come as you type." } });
    expect(html).toContain('<div class="hv-field hv-typeahead" data-hv-typeahead>');
    expect(html).toContain('<label for="who" class="hv-field-label">Handle or DID</label>');
    expect(html).toContain(
      '<input aria-describedby="who-helper" class="hv-input" type="text" id="who" role="combobox" aria-expanded="false" aria-controls="who-list" aria-autocomplete="list" autocomplete="off" spellcheck="false" autocapitalize="off" name="actor" placeholder="alice.example.com">',
    );
    expect(html).toContain('<ul id="who-list" role="listbox" class="hv-typeahead-list" aria-label="Handle or DID suggestions" hidden></ul>');
    expect(html).toContain('<p class="hv-visually-hidden" role="status" aria-live="polite" data-hv-typeahead-count></p>');
    expect(html).toMatch(/<template data-hv-typeahead-option>\s*<li role="option" class="hv-typeahead-option" aria-selected="false">\s*<span class="hv-typeahead-label" data-hv-slot="label"><\/span>\s*<span class="hv-typeahead-detail" data-hv-slot="detail"><\/span>/);
    expect(html).toContain('<p id="who-helper" class="hv-field-helper">Suggestions come as you type.</p>');
  });
});
