// @vitest-environment happy-dom
import { afterEach, describe, expect, test, vi } from "vitest";
import "../../src/behaviors/view-toggle-init.js";
import viewInit from "../../src/behaviors/view-toggle-init.js?raw";
import {
  activeFilters,
  applyList,
  copyButtons,
  COPIED_MS,
  COPY_WAIT_MS,
  listControls,
  menus,
  passes,
  readList,
  searchFields,
  setListState,
  viewToggles,
  type CopyRequest,
  type FilterDef,
  type ListChange,
  type SortField,
  type ViewChange,
} from "../../src/behaviors/index.js";

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const bound: (() => void)[] = [];
const bind = (cleanup: () => void) => {
  bound.push(cleanup);
  return cleanup;
};
const heard = <T>(type: string) => {
  const events: T[] = [];
  const listener = (event: Event) => events.push((event as CustomEvent<T>).detail);
  document.addEventListener(type, listener);
  bound.push(() => document.removeEventListener(type, listener));
  return events;
};
const type = (input: HTMLInputElement, value: string) => {
  input.value = value;
  input.dispatchEvent(new Event("input", { bubbles: true }));
};

afterEach(() => {
  for (const cleanup of bound.splice(0)) cleanup();
  vi.restoreAllMocks();
  vi.useRealTimers();
  document.body.replaceChildren();
  localStorage.clear();
});

describe("searchFields", () => {
  const render = () => {
    document.body.innerHTML = `
      <form id="form">
        <div class="hv-field hv-search" data-hv-search>
          <label for="q">Search</label>
          <div class="hv-search-box">
            <input id="q" type="search">
            <button type="button" class="hv-search-clear" id="clear" hidden>Clear</button>
          </div>
        </div>
      </form>`;
  };

  test("Clear shows while the field holds text, and empties it, says so, and refocuses", () => {
    render();
    bind(searchFields());
    const inputs = heard<undefined>("input");
    type($("q"), "lex");
    expect($("clear").hidden).toBe(false);
    $("clear").click();
    expect($<HTMLInputElement>("q").value).toBe("");
    expect($("clear").hidden).toBe(true);
    expect(document.activeElement).toBe($("q"));
    expect(inputs).toHaveLength(2);
  });

  test("shows Clear for a value it starts with, and hides it for a disabled field or after a reset", async () => {
    render();
    $<HTMLInputElement>("q").value = "lex";
    bind(searchFields());
    expect($("clear").hidden).toBe(false);
    $<HTMLFormElement>("form").reset();
    await new Promise((done) => setTimeout(done));
    expect($("clear").hidden).toBe(true);
    $<HTMLInputElement>("q").disabled = true;
    type($("q"), "x");
    expect($("clear").hidden).toBe(true);
  });
});

describe("viewToggles", () => {
  const render = () => {
    document.body.innerHTML = `
      <button type="button" id="toggle" aria-label="Show jobs as a table" aria-controls="list" data-hv-view-toggle="jobs" data-view="list" data-label-list="Show jobs as a table" data-label-table="Show jobs as cards"></button>
      <ul id="list"></ul>`;
  };

  test("a press switches to a table and back, keeps the choice, and says so", () => {
    render();
    bind(viewToggles());
    const changes = heard<ViewChange>("hv-view-change");
    $("toggle").click();
    expect($("toggle").dataset["view"]).toBe("table");
    expect($("list").dataset["view"]).toBe("table");
    expect($("toggle").getAttribute("aria-label")).toBe("Show jobs as cards");
    expect($("toggle").dataset["tooltip"]).toBe("Show jobs as cards");
    expect(localStorage.getItem("hv.view.jobs")).toBe("table");
    $("toggle").click();
    expect($("list").dataset["view"]).toBe("list");
    expect($("toggle").getAttribute("aria-label")).toBe("Show jobs as a table");
    expect(changes).toEqual([
      { list: "jobs", view: "table" },
      { list: "jobs", view: "list" },
    ]);
  });

  test("its init script shows the kept view as soon as it runs, and again after a swap", () => {
    localStorage.setItem("hv.view.jobs", "table");
    render();
    const listen = vi.spyOn(document, "addEventListener");
    new Function(viewInit)();
    expect($("toggle").dataset["view"]).toBe("table");
    expect($("list").dataset["view"]).toBe("table");
    expect($("toggle").getAttribute("aria-label")).toBe("Show jobs as cards");
    expect(listen).not.toHaveBeenCalled();
    localStorage.setItem("hv.view.jobs", "list");
    render();
    $("toggle").dataset["view"] = "table";
    document.dispatchEvent(new Event("astro:after-swap"));
    expect($("toggle").dataset["view"]).toBe("list");
    expect($("list").dataset["view"]).toBe("list");
  });

  test("shows the kept view when it binds, and ignores a value it doesn't know", () => {
    localStorage.setItem("hv.view.jobs", "table");
    render();
    bind(viewToggles());
    expect($("list").dataset["view"]).toBe("table");
    expect($("toggle").getAttribute("aria-label")).toBe("Show jobs as cards");
    for (const cleanup of bound.splice(0)) cleanup();
    localStorage.setItem("hv.view.jobs", "grid");
    render();
    bind(viewToggles());
    expect($("toggle").dataset["view"]).toBe("list");
    expect($("list").dataset["view"]).toBeUndefined();
  });
});

describe("list state", () => {
  type Job = { name: string; state?: string; tags?: string[]; ran?: string; records?: number };
  const jobs: Job[] = [
    { name: "b", state: "failed", tags: ["x"], ran: "2026-12-02T23:30:00", records: 5 },
    { name: "a", state: "done", tags: ["y"], ran: "2026-12-01T00:00:00", records: 50 },
    { name: "c" },
  ];
  const sorts: SortField<Job>[] = [
    { id: "name", label: "Name", get: (j) => j.name },
    { id: "records", label: "Records", get: (j) => j.records },
  ];
  const filters: FilterDef<Job>[] = [
    { kind: "choice", id: "state", label: "State", options: [], get: (j) => j.state },
    { kind: "choice", id: "tag", label: "Tag", options: [], get: (j) => j.tags },
    { kind: "dates", id: "ran", label: "Ran", get: (j) => j.ran },
    { kind: "numbers", id: "records", label: "Records", get: (j) => j.records },
  ];
  const byName = (x: Job, y: Job) => x.name.localeCompare(y.name);

  test("sorts either way, with missing values last both ways", () => {
    const names = (descending: boolean) => applyList(jobs, { sort: "records", descending, filters: {} }, sorts, filters, byName).map((j) => j.name);
    expect(names(false)).toEqual(["b", "a", "c"]);
    expect(names(true)).toEqual(["a", "b", "c"]);
  });

  test("a choice matches one value or one of many, and date ranges take whole days", () => {
    const [state, tag, ran] = filters as [FilterDef<Job>, FilterDef<Job>, FilterDef<Job>];
    expect(passes(jobs[0], state, { choice: "failed" })).toBe(true);
    expect(passes(jobs[1], tag, { choice: "y" })).toBe(true);
    expect(passes(jobs[0], ran, { from: "2026-12-02", to: "2026-12-02" })).toBe(true);
    expect(passes(jobs[1], ran, { from: "2026-12-02" })).toBe(false);
    expect(passes(jobs[2], ran, { to: "2026-12-31" })).toBe(false);
  });

  test("number ranges are inclusive, an empty end is open, and the count says how many are set", () => {
    const state = { sort: "name", descending: false, filters: { records: { min: "5", max: "" }, state: { choice: "" } } };
    expect(applyList(jobs, state, sorts, filters, byName).map((j) => j.name)).toEqual(["a", "b"]);
    expect(activeFilters(state)).toBe(1);
  });
});

describe("listControls", () => {
  const radio = (value: string, label: string, checked: boolean) =>
    `<li role="none"><button type="button" value="${value}" role="menuitemradio" aria-checked="${checked}" class="hv-menu-item">${label}${checked ? '<span class="hv-menu-check" aria-hidden="true">✓</span>' : ""}</button></li>`;
  const render = () => {
    document.body.innerHTML = `
      <div class="hv-list-controls" id="jobs" data-hv-list-controls data-label-sort="Order" data-label-ascending="Up" data-label-descending="Down" data-label-filters="Narrow">
        <div class="hv-menu" data-hv-menu id="jobs-sort" data-hv-list-sort>
          <button type="button" id="sort-button" aria-haspopup="menu" aria-expanded="false"><span class="hv-button-body"><span>Order: Name</span></span></button>
          <ul role="menu" hidden>${radio("name", "Name", true)}${radio("updated", "Updated", false)}</ul>
        </div>
        <button type="button" id="direction" aria-label="Up" data-hv-list-direction data-direction="ascending"></button>
        <button type="button" id="toggle" class="hv-button" aria-expanded="false" aria-controls="jobs-filters" data-hv-list-toggle><span class="hv-button-body"><span>Narrow</span></span></button>
      </div>
      <section id="jobs-filters" hidden data-hv-list-filters="jobs">
        <div class="hv-menu hv-menu--fill" data-hv-menu id="state" data-filter="state">
          <button type="button" class="hv-button" aria-haspopup="menu" aria-expanded="false"><span class="hv-button-body"><span>Any</span></span></button>
          <ul role="menu" hidden>${radio("", "Any", true)}${radio("failed", "Failed", false)}</ul>
        </div>
        <input id="from" type="date" data-filter="ran" data-end="from">
        <input id="to" type="date" data-filter="ran" data-end="to">
        <div class="hv-section-actions" id="clear" data-hv-list-clear hidden><button type="button" id="clear-button">Clear filters</button></div>
      </section>`;
  };
  const pick = (menu: string, value: string) => {
    $(menu).querySelector<HTMLElement>(":scope > button")!.click();
    $(menu).querySelector<HTMLElement>(`[value="${value}"]`)!.click();
  };

  test("a sort field and a direction update their labels and say the list's new state", () => {
    render();
    bind(menus());
    bind(listControls());
    const changes = heard<ListChange>("hv-list-change");
    pick("jobs-sort", "updated");
    expect($("sort-button").textContent).toBe("Order: Updated");
    $("direction").click();
    expect($("direction").dataset["direction"]).toBe("descending");
    expect($("direction").getAttribute("aria-label")).toBe("Down");
    expect(changes).toEqual([
      { list: "jobs", state: { sort: "updated", descending: false, filters: {} } },
      { list: "jobs", state: { sort: "updated", descending: true, filters: {} } },
    ]);
  });

  test("Filters opens the panel, and each filter set shows in its count and the state", () => {
    render();
    bind(menus());
    bind(listControls());
    const changes = heard<ListChange>("hv-list-change");
    $("toggle").click();
    expect($("toggle").getAttribute("aria-expanded")).toBe("true");
    expect($("jobs-filters").hidden).toBe(false);
    pick("state", "failed");
    type($("from"), "2026-12-01");
    expect($("toggle").textContent).toBe("Narrow (2)");
    expect($("toggle").hasAttribute("data-active")).toBe(true);
    expect($("clear").hidden).toBe(false);
    expect(changes.at(-1)!.state.filters).toEqual({ state: { choice: "failed" }, ran: { from: "2026-12-01" } });
    $("toggle").click();
    expect($("jobs-filters").hidden).toBe(true);
  });

  test("Clear filters empties every filter, says so, and keeps focus in the panel", () => {
    render();
    bind(menus());
    bind(listControls());
    $("toggle").click();
    pick("state", "failed");
    type($("to"), "2026-12-05");
    const changes = heard<ListChange>("hv-list-change");
    $("clear-button").click();
    expect(changes).toEqual([{ list: "jobs", state: { sort: "name", descending: false, filters: {} } }]);
    expect($<HTMLInputElement>("to").value).toBe("");
    expect($("state").querySelector('[aria-checked="true"]')!.getAttribute("value")).toBe("");
    expect($("toggle").textContent).toBe("Narrow");
    expect($("clear").hidden).toBe(true);
    expect($("jobs-filters").contains(document.activeElement)).toBe(true);
  });

  test("setListState puts a state in without firing, and readList reads it back", () => {
    render();
    bind(listControls());
    const changes = heard<ListChange>("hv-list-change");
    const state = { sort: "updated", descending: true, filters: { state: { choice: "failed" }, ran: { to: "2026-12-05" } } };
    setListState("jobs", state);
    expect(readList("jobs")).toEqual(state);
    expect($("sort-button").textContent).toBe("Order: Updated");
    expect($("toggle").textContent).toBe("Narrow (2)");
    expect(changes).toEqual([]);
    expect(readList("missing")).toBeNull();
  });
});

describe("copyButtons", () => {
  test("copies its value, then shows its check and says Copied for a moment", async () => {
    vi.useFakeTimers();
    const writeText = vi.fn(() => Promise.resolve());
    vi.stubGlobal("navigator", { clipboard: { writeText } });
    document.body.innerHTML = `<span class="hv-copy"><button type="button" id="copy" data-hv-copy="did:plc:x"></button><span id="said" aria-live="polite" data-hv-copy-said data-copied-text="Copied"></span></span>`;
    bind(copyButtons());
    $("copy").click();
    await vi.advanceTimersByTimeAsync(0);
    expect(writeText).toHaveBeenCalledWith("did:plc:x");
    expect($("copy").hasAttribute("data-copied")).toBe(true);
    expect($("said").textContent).toBe("Copied");
    await vi.advanceTimersByTimeAsync(COPIED_MS);
    expect($("copy").hasAttribute("data-copied")).toBe(false);
    expect($("said").textContent).toBe("");
    vi.unstubAllGlobals();
  });

  const failing = `<span class="hv-copy"><button type="button" id="copy" data-hv-copy="x"></button><span id="said" aria-live="polite" data-hv-copy-said data-copied-text="Copied" data-failed-text="Couldn't copy"></span></span>`;

  const answer = (value: Promise<string>) =>
    document.addEventListener("hv-copy", (event) => (event.detail.value = value), { once: true });

  const selecting = (copies: boolean) => {
    const copied: (string | undefined)[] = [];
    const execCommand = vi.fn((command: string) => {
      copied.push(command === "copy" ? document.querySelector<HTMLTextAreaElement>(".hv-copy textarea")?.value : undefined);
      return copies;
    });
    Object.defineProperty(document, "execCommand", { value: execCommand, configurable: true });
    bound.push(() => Reflect.deleteProperty(document, "execCommand"));
    return copied;
  };

  test("copies from a selection when the clipboard refuses, keeping focus on the button", async () => {
    vi.useFakeTimers();
    vi.stubGlobal("navigator", { clipboard: { writeText: () => Promise.reject(new Error("denied")) } });
    const copied = selecting(true);
    document.body.innerHTML = failing;
    bind(copyButtons());
    $("copy").focus();
    $("copy").click();
    await vi.advanceTimersByTimeAsync(0);
    expect(copied).toEqual(["x"]);
    expect(document.querySelector("textarea")).toBeNull();
    expect(document.activeElement).toBe($("copy"));
    expect($("copy").hasAttribute("data-copied")).toBe(true);
    expect($("said").textContent).toBe("Copied");
    vi.unstubAllGlobals();
  });

  test("copies from a selection within the press when there is no clipboard", () => {
    vi.stubGlobal("navigator", {});
    const copied = selecting(true);
    document.body.innerHTML = failing;
    bind(copyButtons());
    $("copy").click();
    expect(copied).toEqual(["x"]);
    expect($("copy").hasAttribute("data-copied")).toBe(true);
    vi.unstubAllGlobals();
  });

  test("selects all of the text to copy, then puts the page's selection back", () => {
    vi.stubGlobal("navigator", {});
    const copied = selecting(true);
    const selected = vi.spyOn(HTMLTextAreaElement.prototype, "setSelectionRange");
    document.body.innerHTML = `${failing}<p id="text">Selected words</p>`;
    bind(copyButtons());
    const range = document.createRange();
    range.selectNodeContents($("text"));
    document.getSelection()?.addRange(range);
    $("copy").click();
    expect(copied).toEqual(["x"]);
    expect(selected).toHaveBeenCalledWith(0, 1);
    expect(document.getSelection()?.toString()).toBe("Selected words");
    vi.unstubAllGlobals();
  });

  test("without a clipboard, fails promised text rather than copy it late", async () => {
    vi.stubGlobal("navigator", {});
    const copied = selecting(true);
    document.body.innerHTML = failing;
    bind(copyButtons());
    answer(Promise.resolve("# Install"));
    $("copy").click();
    expect(copied).toEqual([]);
    expect($("copy").hasAttribute("data-failed")).toBe(true);
    vi.unstubAllGlobals();
  });

  test("shows that it failed and says so when the clipboard and the selection both refuse", async () => {
    vi.useFakeTimers();
    vi.stubGlobal("navigator", { clipboard: { writeText: () => Promise.reject(new Error("denied")) } });
    selecting(false);
    document.body.innerHTML = failing;
    bind(copyButtons());
    $("copy").click();
    await vi.advanceTimersByTimeAsync(0);
    expect($("copy").hasAttribute("data-failed")).toBe(true);
    expect($("copy").hasAttribute("data-copied")).toBe(false);
    expect($("said").textContent).toBe("Couldn't copy");
    await vi.advanceTimersByTimeAsync(COPIED_MS);
    expect($("copy").hasAttribute("data-failed")).toBe(false);
    expect($("said").textContent).toBe("");
    vi.unstubAllGlobals();
  });

  test("copies what an hv-copy listener promises, as a ClipboardItem within the press", async () => {
    vi.useFakeTimers();
    const write = vi.fn((items: { data: Record<string, Promise<Blob>> }[]) => items[0]!.data["text/plain"]!.then(() => undefined));
    vi.stubGlobal("navigator", { clipboard: { write, writeText: vi.fn() } });
    vi.stubGlobal("ClipboardItem", class { constructor(readonly data: Record<string, Promise<Blob>>) {} });
    document.body.innerHTML = failing;
    bind(copyButtons());
    answer(new Promise((resolve) => setTimeout(() => resolve("# Install"), 50)));
    $("copy").click();
    expect(write).toHaveBeenCalledOnce();
    expect($("copy").hasAttribute("data-copied")).toBe(false);
    await vi.advanceTimersByTimeAsync(50);
    expect(await write.mock.calls[0]![0][0]!.data["text/plain"]!.then((blob) => blob.text())).toBe("# Install");
    expect($("copy").hasAttribute("data-copied")).toBe(true);
    vi.unstubAllGlobals();
  });

  test("without ClipboardItem, writes the promised text once it arrives, and fails if it doesn't", async () => {
    vi.useFakeTimers();
    const writeText = vi.fn(() => Promise.resolve());
    vi.stubGlobal("navigator", { clipboard: { writeText } });
    vi.stubGlobal("ClipboardItem", undefined);
    document.body.innerHTML = failing;
    bind(copyButtons());
    answer(Promise.resolve("# Install"));
    $("copy").click();
    await vi.advanceTimersByTimeAsync(0);
    expect(writeText).toHaveBeenCalledWith("# Install");
    expect($("copy").hasAttribute("data-copied")).toBe(true);
    await vi.advanceTimersByTimeAsync(COPIED_MS);
    answer(Promise.reject(new Error("offline")));
    $("copy").click();
    await vi.advanceTimersByTimeAsync(0);
    expect(writeText).toHaveBeenCalledOnce();
    expect($("copy").hasAttribute("data-failed")).toBe(true);
    expect($("said").textContent).toBe("Couldn't copy");
    vi.unstubAllGlobals();
  });

  test("with nothing to copy, fixed or promised, it fails rather than empty the clipboard", async () => {
    vi.useFakeTimers();
    const writeText = vi.fn(() => Promise.resolve());
    vi.stubGlobal("navigator", { clipboard: { writeText } });
    vi.stubGlobal("ClipboardItem", undefined);
    document.body.innerHTML = failing.replace('data-hv-copy="x"', 'data-hv-copy=""');
    bind(copyButtons());
    $("copy").click();
    expect($("copy").hasAttribute("data-failed")).toBe(true);
    expect($("said").textContent).toBe("Couldn't copy");
    await vi.advanceTimersByTimeAsync(COPIED_MS);
    answer(Promise.resolve(""));
    $("copy").click();
    await vi.advanceTimersByTimeAsync(0);
    expect($("copy").hasAttribute("data-failed")).toBe(true);
    expect($("copy").hasAttribute("aria-busy")).toBe(false);
    expect(writeText).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
  });

  test("waiting on a promise, it's busy and ignores presses until the copy settles", async () => {
    vi.useFakeTimers();
    const writeText = vi.fn(() => Promise.resolve());
    vi.stubGlobal("navigator", { clipboard: { writeText } });
    vi.stubGlobal("ClipboardItem", undefined);
    document.body.innerHTML = failing;
    bind(copyButtons());
    let asked = 0;
    const listener = (event: CustomEvent<CopyRequest>) => {
      asked++;
      event.detail.value = new Promise((resolve) => setTimeout(() => resolve("# Install"), 2500));
    };
    document.addEventListener("hv-copy", listener);
    $("copy").click();
    expect($("copy").getAttribute("aria-busy")).toBe("true");
    $("copy").click();
    expect(asked).toBe(1);
    await vi.advanceTimersByTimeAsync(2500);
    expect($("copy").hasAttribute("aria-busy")).toBe(false);
    expect($("copy").hasAttribute("data-copied")).toBe(true);
    expect(writeText).toHaveBeenCalledOnce();
    document.removeEventListener("hv-copy", listener);
    vi.unstubAllGlobals();
  });

  test("gives up on a promise that never settles, and says it couldn't copy", async () => {
    vi.useFakeTimers();
    const write = vi.fn((items: { data: Record<string, Promise<Blob>> }[]) => items[0]!.data["text/plain"]!.then(() => undefined));
    vi.stubGlobal("navigator", { clipboard: { write, writeText: vi.fn() } });
    vi.stubGlobal("ClipboardItem", class { constructor(readonly data: Record<string, Promise<Blob>>) {} });
    document.body.innerHTML = failing;
    bind(copyButtons());
    answer(new Promise(() => {}));
    $("copy").click();
    await vi.advanceTimersByTimeAsync(COPY_WAIT_MS - 1);
    expect($("copy").getAttribute("aria-busy")).toBe("true");
    await vi.advanceTimersByTimeAsync(1);
    expect($("copy").hasAttribute("aria-busy")).toBe(false);
    expect($("copy").hasAttribute("data-failed")).toBe(true);
    expect($("said").textContent).toBe("Couldn't copy");
    vi.unstubAllGlobals();
  });

  for (const [wait, limit] of [
    ["30000", 30_000],
    ["soon", COPY_WAIT_MS],
  ] as const) {
    test(`waits ${limit}ms for promised text where its data-hv-copy-wait is "${wait}"`, async () => {
      vi.useFakeTimers();
      const write = vi.fn((items: { data: Record<string, Promise<Blob>> }[]) => items[0]!.data["text/plain"]!.then(() => undefined));
      vi.stubGlobal("navigator", { clipboard: { write, writeText: vi.fn() } });
      vi.stubGlobal("ClipboardItem", class { constructor(readonly data: Record<string, Promise<Blob>>) {} });
      document.body.innerHTML = failing;
      $("copy").dataset["hvCopyWait"] = wait;
      bind(copyButtons());
      answer(new Promise(() => {}));
      $("copy").click();
      await vi.advanceTimersByTimeAsync(limit - 1);
      expect($("copy").getAttribute("aria-busy")).toBe("true");
      await vi.advanceTimersByTimeAsync(1);
      expect($("copy").hasAttribute("data-failed")).toBe(true);
      vi.unstubAllGlobals();
    });
  }

  test("shows that it failed where there's no clipboard", () => {
    vi.stubGlobal("navigator", {});
    document.body.innerHTML = failing;
    bind(copyButtons());
    $("copy").click();
    expect($("copy").hasAttribute("data-failed")).toBe(true);
    expect($("said").textContent).toBe("Couldn't copy");
    vi.unstubAllGlobals();
  });
});
