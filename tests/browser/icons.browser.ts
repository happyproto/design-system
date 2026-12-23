import { expect, test } from "@playwright/test";
import { icons24, type Icon24Name } from "../../src/behaviors/icons.js";

/** The dashboard's drawings that HappyProto's page glyphs were ported from, unchanged. */
const drawn = {
  stack: '<rect x="3" y="4.5" width="18" height="6" rx="1.5"/><rect x="3" y="13.5" width="18" height="6" rx="1.5"/><path d="M6.75 7.5h.01M6.75 16.5h.01"/>',
  bars: '<path d="M5 20V11M12 20V4M19 20v-6"/>',
  globe: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.3 2.4 3.5 5.2 3.5 8.5s-1.2 6.1-3.5 8.5c-2.3-2.4-3.5-5.2-3.5-8.5s1.2-6.1 3.5-8.5z"/>',
  deploy: '<path d="M12 15V4M7.5 8.5L12 4l4.5 4.5"/><rect x="3.5" y="15" width="17" height="5" rx="1.5"/>',
  card: '<rect x="3" y="5.5" width="18" height="13" rx="2"/><path d="M3 10h18M7 15h4"/>',
  bell: '<path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15z"/><path d="M10 20.5a2.2 2.2 0 0 0 4 0"/>',
  line: '<path d="M3.5 4.5v15h17"/><path d="M6.5 7.5c3.5 0 4.2 7.5 6 7.5s3.4-2 5-2"/>',
} as const satisfies Partial<Record<Icon24Name, string>>;

test("HappyProto's page glyphs trace the dashboard's drawings, with nothing more", async ({ page }) => {
  await page.setContent("<!doctype html><body></body>");
  const ported = Object.fromEntries(Object.keys(drawn).map((name) => [name, icons24[name as keyof typeof drawn]]));
  const misses = await page.evaluate(
    ({ drawn, ported }) => {
      const samples = (el: SVGGeometryElement): DOMPoint[] => {
        const length = el.getTotalLength();
        return Array.from({ length: Math.ceil(length / 0.05) + 1 }, (_, i) => el.getPointAtLength(Math.min(i * 0.05, length)));
      };
      const pieces = (el: SVGGeometryElement): SVGGeometryElement[] =>
        el instanceof SVGPathElement
          ? (el.getAttribute("d") ?? "").split(/(?=M)/).map((d) => {
              const piece = document.createElementNS("http://www.w3.org/2000/svg", "path");
              piece.setAttribute("d", d);
              return piece;
            })
          : [el];
      return Object.entries(drawn).flatMap(([name, markup]) => {
        const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
        for (const [key, value] of Object.entries({ viewBox: "0 0 24 24", fill: "none", stroke: "black", "stroke-width": "0.05", "stroke-linecap": "round", "stroke-linejoin": "round" }))
          svg.setAttribute(key, value);
        svg.innerHTML = `<g>${markup}</g><path d="${ported[name]}"/>`;
        document.body.append(svg);
        const originals = [...svg.querySelectorAll<SVGGeometryElement>("g > *")];
        const path = svg.querySelector<SVGPathElement>(":scope > path")!;
        const missing = originals.flatMap(pieces).flatMap(samples).filter((point) => !path.isPointInStroke(point)).length;
        const extra = pieces(path).flatMap(samples).filter((point) => !originals.some((el) => el.isPointInStroke(point))).length;
        return missing || extra ? [{ name, missing, extra }] : [];
      });
    },
    { drawn, ported },
  );
  expect(misses).toEqual([]);
});
