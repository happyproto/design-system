import { expect, test, type Page } from "@playwright/test";

interface Tile {
  layer_id: number;
  content_rect: [number, number, number, number];
  has_resource: boolean;
  combined_priority: { priority_bin: "NOW" | "SOON" | "EVENTUALLY" };
  draw_info: { is_solid_color: boolean; is_transparent: boolean };
}
interface TraceEvent {
  name: string;
  ts: number;
  args?: { snapshot?: { active_tiles?: Tile[] } };
}

const unrastered = (t: Tile) => !t.has_resource && !t.draw_info.is_solid_color && !t.draw_info.is_transparent;
const where = (t: Tile) => `layer ${t.layer_id} at ${t.content_rect.join(",")}`;

/** The on-screen tiles in the last frame of a trace. */
function onScreen(trace: Buffer): Tile[] {
  const { traceEvents } = JSON.parse(trace.toString()) as { traceEvents: TraceEvent[] };
  const last = traceEvents
    .filter((e) => e.name === "LayerTreeHostImpl:snapshot" && e.args?.snapshot?.active_tiles)
    .sort((a, b) => a.ts - b.ts)
    .at(-1);
  return (last?.args?.snapshot?.active_tiles ?? []).filter((t) => t.combined_priority.priority_bin === "NOW");
}

/** Chromium's on-screen tiles once `change` has painted and rastered, traced again for up to 3s on a slow runner. */
async function tilesAfter(page: Page, change: () => void): Promise<Tile[]> {
  const browser = page.context().browser();
  if (!browser) throw new Error("no browser to trace");
  await page.evaluate(change);
  const deadline = Date.now() + 3000;
  for (;;) {
    await browser.startTracing(page, { categories: ["disabled-by-default-cc.debug"] });
    // A 1px scroll and back, so the compositor draws, and traces, a frame.
    await page.evaluate(async () => {
      const frame = () => new Promise((done) => requestAnimationFrame(done));
      scrollBy(0, 1);
      await frame();
      scrollBy(0, -1);
      await frame();
      await frame();
    });
    const tiles = onScreen(await browser.stopTracing());
    if ((tiles.length > 0 && !tiles.some(unrastered)) || Date.now() > deadline) return tiles;
  }
}

for (const colorScheme of ["dark", "light"] as const) {
  test.describe(`in ${colorScheme}`, () => {
    test.use({ colorScheme });

    // Chrome on macOS can draw a tile of one flat colour in a different shade from the tiles around it.
    test("an empty stretch of page is --hv-bg, and none of its on-screen tiles is a flat fill", async ({ page, browserName }) => {
      test.skip(browserName !== "chromium", "reads Chromium's compositor trace");
      await page.goto("/");
      const [bg, body] = await page.evaluate(() => {
        const probe = document.createElement("div");
        probe.style.backgroundColor = "var(--hv-bg)";
        document.body.append(probe);
        const colours = [getComputedStyle(probe).backgroundColor, getComputedStyle(document.body).backgroundColor];
        probe.remove();
        return colours;
      });
      expect(body).toBe(bg);
      const tiles = await tilesAfter(page, () => {
        const spacer = document.createElement("div");
        spacer.style.height = "200vh";
        document.querySelector("#main")?.replaceChildren(spacer);
      });
      expect(tiles.length).toBeGreaterThan(0);
      expect(tiles.filter(unrastered).map(where)).toEqual([]);
      expect(tiles.filter((t) => t.draw_info.is_solid_color).map(where)).toEqual([]);
    });
  });
}
