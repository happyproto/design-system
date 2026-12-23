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

if (import.meta.main) {
  Bun.serve({
    hostname: "127.0.0.1",
    port: 5291,
    async fetch(request) {
      const path = fileIn(root, new URL(request.url).pathname);
      const file = path === null ? null : Bun.file(path);
      if (file && (await file.exists())) return new Response(file);
      return new Response("Not found", { status: 404 });
    },
  });
}
