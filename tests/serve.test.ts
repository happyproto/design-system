import { describe, expect, test } from "bun:test";
import { fileIn } from "./browser/serve";

const root = "/srv/dist";

describe("the browser tests' server", () => {
  test("serves files under its root, and a folder's index.html", () => {
    expect(fileIn(root, "/")).toBe("/srv/dist/index.html");
    expect(fileIn(root, "/shell/lexicons/")).toBe("/srv/dist/shell/lexicons/index.html");
    expect(fileIn(root, "/_astro/page.js")).toBe("/srv/dist/_astro/page.js");
    expect(fileIn(root, "/a/../b.css")).toBe("/srv/dist/b.css");
  });

  test("serves nothing outside its root, however the path is written", () => {
    for (const path of [
      "/../package.json",
      "/a/../../package.json",
      "/..%2f..%2fpackage.json",
      "/..%2F..%2Fpackage.json",
      "/%2e%2e/package.json",
      "/..%5c..%5cpackage.json",
      "/..\\..\\package.json",
      "/%2e%2e%5cpackage.json",
      "/..",
      "/%00",
      "/%E0%A4%A",
    ]) {
      expect(fileIn(root, path)).toBeNull();
    }
  });
});
