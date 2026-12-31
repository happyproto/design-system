// @vitest-environment happy-dom
import { afterEach, describe, expect, test } from "vitest";
import { labelAccounts, signedIn, topBars, type TopBarMenuChange } from "../../src/behaviors/index.js";

const $ = (id: string) => document.getElementById(id)!;

const render = () => {
  document.body.innerHTML = `
    <header class="hv-top-bar" data-hv-top-bar id="bar">
      <button type="button" id="toggle" aria-expanded="false" aria-controls="panel" data-hv-top-bar-toggle>Menu</button>
      <div id="panel">
        <a href="#pricing" id="link">Pricing</a>
        <a href="/dash"><span id="account" data-hv-account>Log in</span></a>
        <button type="button" id="inside">Inside</button>
      </div>
    </header>
    <main><button type="button" id="outside">Outside</button></main>`;
  return topBars(document);
};

const setCookie = (value: string) => {
  document.cookie = `hp_signed_in=${value}; path=/`;
};

let cleanup: (() => void) | undefined;
afterEach(() => {
  cleanup?.();
  cleanup = undefined;
  setCookie("; max-age=0");
  document.body.innerHTML = "";
});

const open = () => $("bar").dataset["menu"] === "open";

describe("topBars", () => {
  test("starts closed and the toggle opens and closes the menu", () => {
    cleanup = render();
    expect($("bar").dataset["menu"]).toBe("closed");
    $("toggle").click();
    expect(open()).toBe(true);
    expect($("toggle").getAttribute("aria-expanded")).toBe("true");
    $("toggle").click();
    expect(open()).toBe(false);
    expect($("toggle").getAttribute("aria-expanded")).toBe("false");
  });

  test("Escape closes it and returns focus to the toggle", () => {
    cleanup = render();
    $("toggle").click();
    $("link").focus();
    $("link").dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    expect(open()).toBe(false);
    expect(document.activeElement).toBe($("toggle"));
  });

  test("a click outside or on a link closes it, a click elsewhere inside doesn't", () => {
    cleanup = render();
    $("toggle").click();
    $("inside").click();
    expect(open()).toBe(true);
    $("outside").click();
    expect(open()).toBe(false);
    $("toggle").click();
    $("link").click();
    expect(open()).toBe(false);
  });

  test("tells listeners when it opens and closes", () => {
    cleanup = render();
    const heard: boolean[] = [];
    document.addEventListener("hv-top-bar-menu", (event: CustomEvent<TopBarMenuChange>) => heard.push(event.detail.open));
    $("toggle").click();
    $("toggle").click();
    expect(heard).toEqual([true, false]);
  });

  test("binds once and its cleanup unbinds", () => {
    cleanup = render();
    topBars(document)();
    $("toggle").click();
    expect(open()).toBe(true);
    cleanup();
    cleanup = undefined;
    $("toggle").click();
    expect(open()).toBe(true);
  });
});

describe("account labels", () => {
  test("say Dashboard only while the signed-in cookie is 1", () => {
    expect(signedIn("a=b; hp_signed_in=1")).toBe(true);
    expect(signedIn("hp_signed_in=0")).toBe(false);
    expect(signedIn("xhp_signed_in=1")).toBe(false);
    cleanup = render();
    expect($("account").textContent).toBe("Log in");
    setCookie("1");
    labelAccounts();
    expect($("account").textContent).toBe("Dashboard");
  });
});
