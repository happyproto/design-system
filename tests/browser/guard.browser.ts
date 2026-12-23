import { expect, test, type Page } from "@playwright/test";

const question = (page: Page) => page.locator("dialog[data-hv-unsaved][open]");
const unsaved = (page: Page) => page.locator("[data-hv-save-bar][data-unsaved]");
const scrollY = (page: Page) => page.evaluate(() => Math.round(window.scrollY));
const frames = (page: Page) =>
  page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(done)))));
const fieldAndBar = (page: Page) =>
  page.evaluate(() =>
    ["#collection", ".hv-save-bar"].map((s, i) => {
      const box = document.querySelector(s)?.getBoundingClientRect();
      return Math.round((i ? box?.top : box?.bottom) ?? NaN);
    }),
  );
const behindTheBar = (page: Page) =>
  page.evaluate(() => {
    const input = document.querySelector("#collection");
    if (input) window.scrollTo(0, input.getBoundingClientRect().top + window.scrollY - innerHeight + 20);
  });

const dirty = async (page: Page) => {
  await page.fill('#client input[name="name"]', "Changed client");
  await expect(unsaved(page)).toHaveCount(1);
};

for (const [width, height] of [
  [1280, 800],
  [390, 844],
] as const) {
  test.describe(`at ${width}px`, () => {
    test.use({ viewport: { width, height } });

    test.beforeEach(async ({ page }) => {
      await page.goto("/app/");
      await dirty(page);
    });

    test("a link to a heading on the page, and Back and Forward over it, don't ask", async ({ page }) => {
      await page.click('a[href="#buttons"]');
      await expect(page).toHaveURL(/\/app\/#buttons$/);
      await expect(question(page)).toHaveCount(0);
      await page.goBack();
      await expect(page).toHaveURL(/\/app\/$/);
      await expect(question(page)).toHaveCount(0);
      await page.goForward();
      await expect(page).toHaveURL(/#buttons$/);
      await expect(question(page)).toHaveCount(0);
      await expect(unsaved(page)).toHaveCount(1);
      await page.click('.hv-site-nav a[href="/shell/"]');
      await expect(question(page)).toHaveCount(1);
    });

    for (const state of ["dirty", "clean"] as const) {
      test(`a disabled menu link stays put without asking, ${state}`, async ({ page }) => {
        if (state === "clean") await page.goto("/app/");
        const before = page.url();
        await page.click("#actions > button");
        await page.click('#actions a[aria-disabled="true"]', { force: true });
        await page.waitForTimeout(300);
        expect(page.url()).toBe(before);
        await expect(question(page)).toHaveCount(0);
      });
    }

    test("focusing the bar's buttons leaves the page where it was, and a field behind the bar scrolls clear", async ({ page }) => {
      const y = await page.evaluate(() => {
        const form = document.querySelector("#client");
        if (!form) return NaN;
        window.scrollTo(0, form.getBoundingClientRect().top + window.scrollY - innerHeight + 250);
        return Math.round(window.scrollY);
      });
      const gap = await page.evaluate(() => Math.round(innerHeight - (document.querySelector(".hv-save-bar")?.getBoundingClientRect().bottom ?? 0)));
      expect(gap).toBe(16);
      await page.focus("[data-hv-save]");
      expect(await scrollY(page)).toBe(y);
      await page.focus("[data-hv-discard]");
      expect(await scrollY(page)).toBe(y);
      await behindTheBar(page);
      await page.focus("#collection");
      await frames(page);
      const [field, bar] = await fieldAndBar(page);
      expect(field).toBeLessThanOrEqual(bar!);
    });

    test("Tab to a field behind the bar scrolls it clear, and only WebKit needs the help", async ({ page, browserName }) => {
      await page.focus('#client input[aria-label="Redirect URI 2"]');
      await behindTheBar(page);
      await page.evaluate(() => {
        const scroll = Element.prototype.scrollIntoView;
        Reflect.set(window, "scrolls", 0);
        Element.prototype.scrollIntoView = function (this: Element, ...args: Parameters<Element["scrollIntoView"]>) {
          if (this.id === "collection") Reflect.set(window, "scrolls", Number(Reflect.get(window, "scrolls")) + 1);
          return scroll.apply(this, args);
        };
      });
      await page.keyboard.press("Tab");
      await expect(page.locator("#collection")).toBeFocused();
      await frames(page);
      const [field, bar] = await fieldAndBar(page);
      expect(field).toBeLessThanOrEqual(bar!);
      expect(await page.evaluate(() => Reflect.get(window, "scrolls"))).toBe(browserName === "webkit" ? 1 : 0);
    });

    test("Discard leaves focus at the bar's place, and Shift+Tab goes back into the form", async ({ page }) => {
      await page.focus("[data-hv-discard]");
      await page.keyboard.press("Enter");
      await expect(page.locator("[data-hv-save-settled]")).toBeFocused();
      await page.keyboard.press("Shift+Tab");
      expect(await page.evaluate(() => !!document.activeElement?.closest("#client") && !document.activeElement.closest(".hv-save-bar"))).toBe(true);
    });
  });
}

test("focusing the shell's sticky parts with the bar showing leaves the page where it was", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 600 });
  await page.goto("/shell/general/");
  await page.evaluate(() => {
    const block = document.createElement("div");
    block.style.height = "1600px";
    document.querySelector("#hv-main")?.append(block);
  });
  await page.fill('#general input[name="name"]', "renamed-instance");
  await expect(unsaved(page)).toHaveCount(1);
  await page.evaluate(() => window.scrollTo(0, 600));
  await page.focus(".hv-sidebar a.brand");
  expect(await scrollY(page)).toBe(600);
});

test("a bar that only shares the class leaves the page's controls alone, and a SaveBar's doesn't", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 600 });
  await page.goto("/shell/general/");
  const margin = () => page.evaluate(() => getComputedStyle(document.querySelector('#general input[name="domain"]') ?? document.body).scrollMarginBottom);
  await page.evaluate(() => {
    const bar = document.createElement("div");
    bar.className = "hv-save-bar";
    document.querySelector("#hv-main")?.append(bar);
  });
  expect(await margin()).toBe("0px");
  await page.fill('#general input[name="name"]', "renamed-instance");
  await expect(unsaved(page)).toHaveCount(1);
  expect(await margin()).not.toBe("0px");
});

test.describe("on the app page, after a client-side visit", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await page.evaluate(() => {
      Reflect.set(window, "loaded", new Promise((done) => document.addEventListener("astro:page-load", done, { once: true })));
    });
    await page.click('.hv-site-nav a[href="/app/"]');
    await page.evaluate(() => Reflect.get(window, "loaded"));
    await page.waitForFunction(() => [":dialog", ":save-bar", ":unsaved-guard"].every((key) => Reflect.get(document, Symbol.for(`happyui${key}`))));
    await expect(page).toHaveURL(/\/app\/$/);
    await dirty(page);
  });

  test("Back to another page asks; Keep editing stays with the changes, and Discard goes back", async ({ page }) => {
    await page.evaluate(() => history.back());
    await expect(question(page)).toHaveCount(1);
    await page.click('dialog[data-hv-unsaved] [data-hv-close="cancel"]');
    await expect(question(page)).toHaveCount(0);
    await expect(page).toHaveURL(/\/app\/$/);
    await expect(page.locator('#client input[name="name"]')).toHaveValue("Changed client");
    await expect(unsaved(page)).toHaveCount(1);
    await page.evaluate(() => history.back());
    await expect(question(page)).toHaveCount(1);
    await page.click('dialog[data-hv-unsaved] [data-hv-close="confirm"]');
    await expect(page).toHaveURL(/127\.0\.0\.1:5291\/$/);
    await expect(question(page)).toHaveCount(0);
  });

  test("Back twice over the question, then Discard, goes back one page", async ({ page }) => {
    const start = await page.evaluate(() => {
      const go = history.go.bind(history);
      const moves: number[] = [];
      Reflect.set(window, "moves", moves);
      history.go = (delta?: number) => {
        moves.push(delta ?? 0);
        go(delta);
      };
      return Number(history.state?.index);
    });
    const undone = (count: number) =>
      page.waitForFunction(([count, start]) => Reflect.get(window, "moves").length === count && history.state?.index === start, [count, start] as const);
    await page.evaluate(() => history.back());
    await undone(1);
    await expect(question(page)).toHaveCount(1);
    await page.evaluate(() => history.back());
    await undone(2);
    await expect(question(page)).toHaveCount(1);
    await page.click('dialog[data-hv-unsaved] [data-hv-close="confirm"]');
    await expect(page).toHaveURL(/127\.0\.0\.1:5291\/$/);
    await page.waitForTimeout(500);
    expect(page.url()).toMatch(/127\.0\.0\.1:5291\/$/);
    expect(await page.evaluate(() => Reflect.get(window, "moves"))).toEqual([1, 1, -1]);
  });

  test("a link that opens a dialog doesn't ask", async ({ page }) => {
    const before = page.url();
    await page.click('a[data-hv-open="record"]');
    await expect(page.locator("dialog#record[open]")).toHaveCount(1);
    await expect(question(page)).toHaveCount(0);
    expect(page.url()).toBe(before);
  });

  test("a problem holds Save back, says why, and clears once it's fixed", async ({ page }) => {
    const name = page.locator('#client input[name="name"]');
    const save = page.locator("#client [data-hv-save]");
    const status = page.locator("#client [data-hv-save-status]");
    await name.fill("");
    await expect(status).toHaveText("Name the client to save it.");
    await expect(save).toHaveAttribute("aria-disabled", "true");
    expect(await save.getAttribute("aria-describedby")).toBe(await status.getAttribute("id"));
    await expect(page.locator("#client [data-hv-save-said]")).toHaveText("Name the client to save it.");
    await save.click({ force: true });
    await page.waitForTimeout(700);
    await expect(save).not.toHaveAttribute("aria-busy", "true");
    await expect(unsaved(page)).toHaveCount(1);
    await expect(page.locator(".hv-toast")).toHaveCount(0);
    await name.fill("Renamed client");
    await expect(save).not.toHaveAttribute("aria-disabled", "true");
    await expect(status).toHaveText("Unsaved changes");
  });
});

test.describe("on a form whose bar keeps its changes on the form's own tabs", () => {
  const name = (page: Page) => page.locator('#kept input[name="name"]');
  const on = async (page: Page, path: string, tab: string) => {
    await expect(page).toHaveURL(new RegExp(`${path.replaceAll("/", "\\/")}$`));
    await expect(page.locator(`a.hv-tab[aria-current="page"]`)).toHaveText(tab);
  };
  const stillChanged = async (page: Page) => {
    await expect(question(page)).toHaveCount(0);
    await expect(name(page)).toHaveValue("Changed client");
    await expect(unsaved(page)).toHaveCount(1);
    await expect(page.locator("#kept .hv-save-bar")).toBeVisible();
  };
  const change = async (page: Page) => {
    await page.waitForFunction(() => [":save-bar", ":unsaved-guard", ":unsaved-history"].every((key) => Reflect.get(document, Symbol.for(`happyui${key}`))));
    await name(page).fill("Changed client");
    await expect(unsaved(page)).toHaveCount(1);
  };

  test("a tab the bar keeps neither asks nor discards, by a link, Back, or Forward", async ({ page }) => {
    await page.goto("/app/kept/");
    await change(page);
    await page.click('a.hv-tab[href="/app/kept/access/"]');
    await on(page, "/app/kept/access/", "Access");
    await stillChanged(page);
    await page.evaluate(() => history.back());
    await on(page, "/app/kept/", "Details");
    await stillChanged(page);
    await page.evaluate(() => history.forward());
    await on(page, "/app/kept/access/", "Access");
    await stillChanged(page);
  });

  test("a ClientRouter move from code to a kept tab doesn't ask, and one elsewhere does", async ({ page }) => {
    await page.goto("/app/kept/");
    await change(page);
    await page.evaluate(() => void Reflect.get(window, "navigate")("/app/kept/access/"));
    await on(page, "/app/kept/access/", "Access");
    await stillChanged(page);
    await page.evaluate(() => void Reflect.get(window, "navigate")("/app/"));
    await expect(question(page)).toHaveCount(1);
    await page.click('dialog[data-hv-unsaved] [data-hv-close="cancel"]');
    await on(page, "/app/kept/access/", "Access");
    await stillChanged(page);
  });

  test("a link off the kept paths still asks, and so does Forward off them", async ({ page }) => {
    await page.goto("/app/kept/");
    await page.click("#out");
    await expect(page).toHaveURL(/\/app\/$/);
    await page.evaluate(() => history.back());
    await on(page, "/app/kept/", "Details");
    await change(page);
    await page.click("#out");
    await expect(question(page)).toHaveCount(1);
    await page.click('dialog[data-hv-unsaved] [data-hv-close="cancel"]');
    await on(page, "/app/kept/", "Details");
    await stillChanged(page);
    await page.evaluate(() => history.forward());
    await expect(question(page)).toHaveCount(1);
    await page.click('dialog[data-hv-unsaved] [data-hv-close="confirm"]');
    await expect(page).toHaveURL(/\/app\/$/);
  });
});

test("without transition:persist, a tab the bar keeps still asks, by Back and by a link", async ({ page }) => {
  const name = page.locator('#unkept input[name="name"]');
  await page.goto("/app/unkept/");
  await page.click('a.hv-tab[href="/app/unkept/access/"]');
  await expect(page.locator('a.hv-tab[aria-current="page"]')).toHaveText("Access");
  await page.waitForFunction(() => [":save-bar", ":unsaved-guard", ":unsaved-history"].every((key) => Reflect.get(document, Symbol.for(`happyui${key}`))));
  await name.fill("Changed client");
  await expect(unsaved(page)).toHaveCount(1);
  await page.evaluate(() => history.back());
  await expect(question(page)).toHaveCount(1);
  await page.click('dialog[data-hv-unsaved] [data-hv-close="cancel"]');
  await expect(page).toHaveURL(/\/app\/unkept\/access\/$/);
  await expect(name).toHaveValue("Changed client");
  await page.click('a.hv-tab[href="/app/unkept/"]');
  await expect(question(page)).toHaveCount(1);
  await page.click('dialog[data-hv-unsaved] [data-hv-close="confirm"]');
  await expect(page.locator('a.hv-tab[aria-current="page"]')).toHaveText("Details");
  await expect(name).toHaveValue("Example client");
  await expect(unsaved(page)).toHaveCount(0);
});

test("without transition:persist, a bar whose page keeps the draft moves between kept tabs without asking", async ({ page }) => {
  const name = page.locator('#drafted input[name="name"]');
  const tab = page.locator('a.hv-tab[aria-current="page"]');
  await page.goto("/app/drafted/");
  await page.waitForFunction(() => [":save-bar", ":unsaved-guard", ":unsaved-history"].every((key) => Reflect.get(document, Symbol.for(`happyui${key}`))));
  await name.fill("Changed client");
  await expect(unsaved(page)).toHaveCount(1);
  await page.click('a.hv-tab[href="/app/drafted/access/"]');
  await expect(tab).toHaveText("Access");
  await expect(name).toHaveValue("Changed client");
  await expect(unsaved(page)).toHaveCount(1);
  await page.evaluate(() => history.back());
  await expect(tab).toHaveText("Details");
  await expect(name).toHaveValue("Changed client");
  await expect(unsaved(page)).toHaveCount(1);
  await expect(question(page)).toHaveCount(0);
  await page.click("#out");
  await expect(question(page)).toHaveCount(1);
});

test.describe("with the bar showing", () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test.beforeEach(async ({ page }) => {
    await page.goto("/app/");
    await dirty(page);
  });

  test("pressing a tall field the bar covers leaves the page, and the spot pressed, where they were", async ({ page }) => {
    const [y, x, pressAt] = await page.evaluate(() => {
      const area = document.createElement("textarea");
      area.id = "tall";
      area.setAttribute("aria-label", "Notes");
      area.style.cssText = "display: block; width: 100%; height: 648px";
      document.querySelector("#client [data-hv-save-bar]")?.before(area);
      window.scrollTo(0, area.getBoundingClientRect().top + window.scrollY - 100);
      const box = area.getBoundingClientRect();
      const bar = document.querySelector(".hv-save-bar")?.getBoundingClientRect().top ?? 0;
      return [Math.round(window.scrollY), Math.round(box.left + box.width / 2), box.bottom > bar ? Math.round(bar - 20) : NaN];
    });
    for (const _ of [1, 2]) {
      await page.mouse.click(x!, pressAt!);
      await expect(page.locator("#tall")).toBeFocused();
      await frames(page);
      expect(await scrollY(page)).toBe(y);
      await page.evaluate(() => document.querySelector<HTMLElement>("#tall")?.blur());
    }
  });

  test("pressing the label of a field behind the bar still scrolls the field clear, and only WebKit needs the help", async ({ page, browserName }) => {
    await page.evaluate(() => {
      // So the press doesn't focus the main before the field.
      document.querySelector("#main")?.removeAttribute("tabindex");
      document.querySelector("#client [data-hv-save-bar]")?.insertAdjacentHTML("beforebegin", '<label for="far">Far</label><div style="height: 240px"></div><input id="far">');
      const input = document.querySelector("#far");
      if (input) window.scrollTo(0, input.getBoundingClientRect().bottom + window.scrollY - innerHeight + 20);
      const scroll = Element.prototype.scrollIntoView;
      Reflect.set(window, "scrolls", 0);
      Element.prototype.scrollIntoView = function (this: Element, ...args: Parameters<Element["scrollIntoView"]>) {
        if (this.id === "far") Reflect.set(window, "scrolls", Number(Reflect.get(window, "scrolls")) + 1);
        return scroll.apply(this, args);
      };
    });
    await page.click('label[for="far"]');
    await expect(page.locator("#far")).toBeFocused();
    await frames(page);
    const [field, bar] = await page.evaluate(() =>
      ["#far", ".hv-save-bar"].map((s, i) => {
        const box = document.querySelector(s)?.getBoundingClientRect();
        return Math.round((i ? box?.top : box?.bottom) ?? NaN);
      }),
    );
    expect(field).toBeLessThanOrEqual(bar!);
    expect(await page.evaluate(() => Reflect.get(window, "scrolls"))).toBe(browserName === "webkit" ? 1 : 0);
  });

  for (const [press, button, attrs] of [
    ["a click a handler stops", "left", ""],
    ["a right-click", "right", ""],
    ["a right-click whose menu takes the release", "menu", ""],
    ["a drag released outside the window", "outside", ""],
    ["a middle-click", "middle", ""],
    ["a press on a disabled button", "left", " disabled"],
    ["a press on a button in a disabled fieldset", "left", "fieldset"],
  ] as const) {
    test(`${press} leaves no press behind, so a field focused later behind the bar still scrolls clear`, async ({ page }) => {
      const [x, y] = await page.evaluate((attrs) => {
        document
          .querySelector("#client [data-hv-save-bar]")
          ?.insertAdjacentHTML(
            "beforebegin",
            attrs === "fieldset"
              ? '<fieldset disabled><button type="button" id="row">Row</button></fieldset><div style="height: 240px"></div><input id="sliver" aria-label="Sliver">'
              : `<button type="button" id="row"${attrs}>Row</button><div style="height: 240px"></div><input id="sliver" aria-label="Sliver">`,
          );
        document.querySelector("#row")?.addEventListener("click", (event) => event.stopPropagation());
        const input = document.querySelector("#sliver");
        const bar = document.querySelector(".hv-save-bar")?.getBoundingClientRect().top ?? NaN;
        if (input) window.scrollTo(0, input.getBoundingClientRect().top + window.scrollY - bar + 10);
        const row = document.querySelector("#row")?.getBoundingClientRect();
        return [Math.round((row?.left ?? NaN) + 10), Math.round((row?.top ?? NaN) + 5)];
      }, attrs);
      if (button === "menu") {
        // A native menu keeps the release, so only the press and the menu reach the page.
        await page.evaluate(() => {
          const row = document.querySelector("#row");
          row?.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, button: 2, buttons: 2 }));
          row?.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, button: 2, buttons: 2 }));
        });
      } else if (button === "outside") {
        await page.evaluate(() => {
          const row = document.querySelector("#row");
          row?.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, buttons: 1 }));
          row?.dispatchEvent(new PointerEvent("pointermove", { bubbles: true, buttons: 1 }));
          document.body.dispatchEvent(new PointerEvent("pointermove", { bubbles: true, buttons: 0 }));
        });
      } else await page.mouse.click(x!, y!, { button });
      await page.evaluate(() => new Promise((done) => setTimeout(done, 50)));
      await page.evaluate(() => document.querySelector<HTMLElement>("#sliver")?.focus({ preventScroll: true }));
      await frames(page);
      const [field, bar] = await page.evaluate(() =>
        ["#sliver", ".hv-save-bar"].map((s, i) => {
          const box = document.querySelector(s)?.getBoundingClientRect();
          return Math.round((i ? box?.top : box?.bottom) ?? NaN);
        }),
      );
      expect(field).toBeLessThanOrEqual(bar!);
    });
  }

  test("pressing a tall editor in a disabled fieldset leaves the page where it was", async ({ page }) => {
    const [y, x, at] = await page.evaluate(() => {
      document
        .querySelector("#client [data-hv-save-bar]")
        ?.insertAdjacentHTML("beforebegin", '<fieldset disabled><div id="source" contenteditable="true" aria-label="Source" style="block-size: 648px"></div></fieldset>');
      const editor = document.querySelector("#source");
      if (editor) window.scrollTo(0, editor.getBoundingClientRect().top + window.scrollY - 100);
      const box = editor?.getBoundingClientRect();
      const bar = document.querySelector(".hv-save-bar")?.getBoundingClientRect().top ?? NaN;
      return [Math.round(window.scrollY), Math.round((box?.left ?? NaN) + 40), Math.round(bar - 20)];
    });
    await page.mouse.click(x!, at!);
    await expect(page.locator("#source")).toBeFocused();
    await frames(page);
    expect(await scrollY(page)).toBe(y);
  });

  test("a field in a dialog keeps its place, and gets no room for the bar", async ({ page }) => {
    await page.click('[data-hv-open="record"]');
    await behindTheBar(page);
    const [top, margin] = await page.evaluate(() => {
      const body = document.querySelector<HTMLElement>("#record .hv-sheet-body");
      body?.insertAdjacentHTML("beforeend", '<div style="height: 1200px"></div><input id="in-sheet" aria-label="Note"><div style="height: 1200px"></div>');
      const input = document.querySelector<HTMLElement>("#in-sheet");
      if (!body || !input) return [NaN, ""];
      body.scrollTop += input.getBoundingClientRect().bottom - (innerHeight - 30);
      input.focus({ preventScroll: true });
      return [Math.round(body.scrollTop), getComputedStyle(input).scrollMarginBottom];
    });
    await frames(page);
    expect(await page.evaluate(() => Math.round(document.querySelector("#record .hv-sheet-body")?.scrollTop ?? NaN))).toBe(top);
    expect(margin).toBe("0px");
  });
});

for (const main of ["focusable", "not focusable"] as const) {
  test.describe(`with the bar showing and the main ${main}`, () => {
    test.use({ viewport: { width: 1280, height: 800 } });

    test.beforeEach(async ({ page }) => {
      await page.goto("/app/");
      await dirty(page);
      if (main === "not focusable") await page.evaluate(() => document.querySelector("#main")?.removeAttribute("tabindex"));
    });

    test("pressing a tall textarea's label leaves the page where it was", async ({ page }) => {
      const [y, x, at] = await page.evaluate(() => {
        document
          .querySelector("#client [data-hv-save-bar]")
          ?.insertAdjacentHTML("beforebegin", '<div class="hv-field"><label for="notes">Notes</label><textarea id="notes" style="display: block; width: 100%; height: 648px"></textarea></div>');
        const area = document.querySelector("#notes");
        if (area) window.scrollTo(0, area.getBoundingClientRect().top + window.scrollY - 100);
        const label = document.querySelector('label[for="notes"]')?.getBoundingClientRect();
        return [Math.round(window.scrollY), Math.round((label?.left ?? NaN) + 8), Math.round((label?.top ?? NaN) + (label?.height ?? NaN) / 2)];
      });
      await page.mouse.click(x!, at!);
      await expect(page.locator("#notes")).toBeFocused();
      await frames(page);
      expect(await scrollY(page)).toBe(y);
    });

    test("a press that focuses a tall editor from script leaves the page where it was", async ({ page }) => {
      const [y, x] = await page.evaluate(() => {
        document
          .querySelector("#client [data-hv-save-bar]")
          ?.insertAdjacentHTML(
            "beforebegin",
            '<div style="display: flex"><div id="gutter" style="inline-size: 40px">1</div><div id="editor" contenteditable="true" aria-label="Source" style="flex: 1; block-size: 648px"></div></div>',
          );
        const editor = document.querySelector<HTMLElement>("#editor");
        const gutter = document.querySelector<HTMLElement>("#gutter");
        gutter?.addEventListener("mousedown", (event) => {
          event.preventDefault();
          editor?.focus();
        });
        if (editor) window.scrollTo(0, editor.getBoundingClientRect().top + window.scrollY - 100);
        return [Math.round(window.scrollY), Math.round((gutter?.getBoundingClientRect().left ?? NaN) + 20)];
      });
      await page.mouse.click(x!, 300);
      await expect(page.locator("#editor")).toBeFocused();
      await frames(page);
      expect(await scrollY(page)).toBe(y);
    });
  });
}
