import { join } from "node:path";

const root = join(import.meta.dir, "../../playground/dist");

Bun.serve({
  port: 5291,
  async fetch(request) {
    const path = decodeURIComponent(new URL(request.url).pathname);
    const file = Bun.file(join(root, path.endsWith("/") ? `${path}index.html` : path));
    if (await file.exists()) return new Response(file);
    return new Response("Not found", { status: 404 });
  },
});
