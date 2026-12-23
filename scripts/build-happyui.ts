import { copyFileSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const src = join(root, "src/happyui");
const out = join(root, "dist/happyui");
const SUBSET = /-(latin|latin-ext)-\d+-normal \*\//;

const read = (path: string) => readFileSync(path, "utf8");

function fonts(): { css: string; files: string[] } {
  const files: string[] = [];
  const faces: string[] = [];
  for (const [, spec] of read(join(src, "fonts.css")).matchAll(/@import "([^"]+)";/g)) {
    const path = Bun.resolveSync(spec!, src);
    for (const [face] of read(path).matchAll(/\/\*[^*]*\*\/\s*@font-face\s*\{[^}]*\}/g)) {
      if (!SUBSET.test(face)) continue;
      faces.push(
        face.replace(/src: [^;]+;/, (decl) => {
          const file = /url\(\.\/files\/([^)]+\.woff2)\)/.exec(decl)![1]!;
          files.push(join(dirname(path), "files", file));
          return `src: url(./fonts/${file}) format("woff2");`;
        }),
      );
    }
  }
  return { css: faces.join("\n"), files };
}

export function rootScoped(css: string): string {
  return css
    .replace(/:root((?:\[[^\]]*\]|:not\([^)]*\))*) \.hv-root\b/g, ":root$1")
    .replace(/:where\(\.hv-root\)/g, ":where(:root)")
    .replace(/\.hv-root\b/g, ":root");
}

if (import.meta.main) {
  rmSync(out, { recursive: true, force: true });
  mkdirSync(join(out, "fonts"), { recursive: true });
  const { css: faces, files } = fonts();
  for (const file of files) copyFileSync(file, join(out, "fonts", basename(file)));
  const body = ["tokens.css", "base.css", "components.css"].map((name) => rootScoped(read(join(src, name)))).join("\n");
  writeFileSync(join(out, "happyui.css"), `${faces}\n\n${body}`);
  writeFileSync(join(out, "tokens.css"), rootScoped(read(join(src, "tokens.css"))));
  console.log(`dist/happyui: happyui.css, tokens.css and ${files.length} font files`);
}
