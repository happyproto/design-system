import { afterAll, describe, expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileIn, servedFile } from "./browser/serve";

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

  describe("with links inside its root", () => {
    const top = mkdtempSync(join(tmpdir(), "hv-serve-"));
    const dist = join(top, "dist");
    mkdirSync(join(dist, "app"), { recursive: true });
    writeFileSync(join(dist, "index.html"), "home");
    writeFileSync(join(dist, "app", "index.html"), "app");
    writeFileSync(join(top, "package.json"), "{}");
    symlinkSync(join(top, "package.json"), join(dist, "package.json"));
    symlinkSync(top, join(dist, "up"));
    symlinkSync(join(dist, "app"), join(dist, "same"));
    afterAll(() => rmSync(top, { recursive: true, force: true }));

    test("serves a real file under its root, followed through a link that stays inside", async () => {
      expect(await servedFile(dist, "/")).toBe(realpathSync(join(dist, "index.html")));
      expect(await servedFile(dist, "/same/")).toBe(realpathSync(join(dist, "app", "index.html")));
    });

    test("serves nothing a link takes outside its root, and no folders or missing files", async () => {
      for (const path of ["/package.json", "/up/package.json", "/app", "/missing.html"]) {
        expect(await servedFile(dist, path)).toBeNull();
      }
    });
  });
});
