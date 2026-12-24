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

/** Chromium's on-screen tiles once `change` has painted, from the compositor's trace. */
async function tilesAfter(page: Page, change: () => void): Promise<Tile[]> {
  const browser = page.context().browser();
  if (!browser) throw new Error("no browser to trace");
  await browser.startTracing(page, { categories: ["disabled-by-default-cc.debug"] });
  await page.evaluate(change);
  await page.waitForTimeout(500);
  const { traceEvents } = JSON.parse((await browser.stopTracing()).toString()) as { traceEvents: TraceEvent[] };
  const last = traceEvents
    .filter((e) => e.name === "LayerTreeHostImpl:snapshot" && e.args?.snapshot?.active_tiles)
    .sort((a, b) => a.ts - b.ts)
    .at(-1);
  return (last?.args?.snapshot?.active_tiles ?? []).filter((t) => t.combined_priority.priority_bin === "NOW");
}

const where = (t: Tile) => `layer ${t.layer_id} at ${t.content_rect.join(",")}`;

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
      expect(tiles.filter((t) => !t.has_resource && !t.draw_info.is_solid_color && !t.draw_info.is_transparent).map(where)).toEqual([]);
      expect(tiles.filter((t) => t.draw_info.is_solid_color).map(where)).toEqual([]);
    });
  });
}
