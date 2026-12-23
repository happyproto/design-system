import { realpath, stat } from "node:fs/promises";
import { resolve, sep } from "node:path";

const root = resolve(import.meta.dir, "../../playground/dist");

/** The file under `root` a request path names, or null for one that isn't under it. */
export function fileIn(root: string, pathname: string): string | null {
  let path: string;
  try {
    path = decodeURIComponent(pathname).replaceAll("\\", "/");
  } catch {
    return null;
  }
  if (path.includes("\0")) return null;
  const file = resolve(root, `.${path}`, path.endsWith("/") ? "index.html" : "");
  return file.startsWith(root + sep) ? file : null;
}

/** The real file a request path names, once links are followed, or null unless it's a file under `root`. */
export async function servedFile(root: string, pathname: string): Promise<string | null> {
  const file = fileIn(root, pathname);
  if (file === null) return null;
  try {
    const [real, base] = await Promise.all([realpath(file), realpath(root)]);
    return real.startsWith(base + sep) && (await stat(real)).isFile() ? real : null;
  } catch {
    return null;
  }
}

if (import.meta.main) {
  Bun.serve({
    hostname: "127.0.0.1",
    port: 5291,
    async fetch(request) {
      const file = await servedFile(root, new URL(request.url).pathname);
      if (file !== null) return new Response(Bun.file(file));
      return new Response("Not found", { status: 404 });
    },
  });
}
