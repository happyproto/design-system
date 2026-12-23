/** 16px line glyphs, drawn on a 16-unit grid with a 1.3 stroke. */
export const icons = {
  alert: "M8 2l6.5 11.5h-13zM8 6.5v3M8 11.5v.1",
  arrow: "M2 8h11M9.5 4.5L13 8l-3.5 3.5",
  caret: "M5.5 6.75h5L8 9.75z",
  check: "M3 8.5l3 3 7-7",
  "chevron-down": "M4 6l4 4 4-4",
  "chevron-left": "M10 4L6 8l4 4",
  "chevron-right": "M6 4l4 4-4 4",
  clients: "M2.5 3.5h11v7h-11zM6 13.5h4M8 10.5v3",
  close: "M4 4l8 8M12 4l-8 8",
  code: "M5.5 4.5L2 8l3.5 3.5M10.5 4.5L14 8l-3.5 3.5",
  data: "M8 2c3.3 0 6 1 6 2.3v7.4C14 13 11.3 14 8 14s-6-1-6-2.3V4.3C2 3 4.7 2 8 2zM2 4.3C2 5.6 4.7 6.6 8 6.6s6-1 6-2.3M2 8c0 1.3 2.7 2.3 6 2.3s6-1 6-2.3",
  deviation: "M8 2.25L13.75 8 8 13.75 2.25 8zM5.5 8h5",
  docs: "M3.5 2h6l3 3v9h-9zM9.5 2v3h3",
  external: "M9.5 2.5h4v4M13.5 2.5L8 8M12 9.5v3a1 1 0 0 1-1 1H3.5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h3",
  faq: "M8 14.5a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13zM6.2 6.2a1.9 1.9 0 0 1 3.6.7c0 1.2-1.8 1.6-1.8 2.6M8 11.5v.2",
  grid: "M2.5 2.5h4.5v4.5H2.5zM9 2.5h4.5v4.5H9zM2.5 9h4.5v4.5H2.5zM9 9h4.5v4.5H9z",
  history: "M2.5 12.5l3.5-4 3 2.5 4.5-6",
  implementations: "M2.5 3.5h11v3h-11zM2.5 9.5h11v3h-11zM4.5 5h.1M4.5 11h.1",
  lexicons: "M4 2h8v12H4zM6.5 5h3M6.5 8h3",
  lock: "M4.5 7h7a1 1 0 0 1 1 1v4.5a1 1 0 0 1-1 1h-7a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1zM5.5 7V5.5a2.5 2.5 0 0 1 5 0V7",
  menu: "M2.5 4.5h11M2.5 8h11M2.5 11.5h11",
  moon: "M13.5 9.5A5.5 5.5 0 0 1 6.5 2.5a5.5 5.5 0 1 0 7 7z",
  network: "M8 14.5a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13zM1.5 8h13M8 1.5c1.8 1.8 2.6 4 2.6 6.5S9.8 12.7 8 14.5M8 1.5C6.2 3.3 5.4 5.5 5.4 8s.8 4.7 2.6 6.5",
  pairings: "M5.5 10.5a3 3 0 1 1 0-6M10.5 5.5a3 3 0 1 1 0 6M5.5 8h5",
  pause: "M5.5 3.5v9M10.5 3.5v9",
  play: "M5 3.2v9.6L12.5 8z",
  pricing: "M2.5 8.6V3a.5.5 0 0 1 .5-.5h5.6l5 5a1 1 0 0 1 0 1.4l-4.2 4.2a1 1 0 0 1-1.4 0zM5.5 5.5v.1",
  quote: "M3 4.5h10M3 8h10M3 11.5h6",
  screen: "M2 3h12v8H2zM5.5 14h5M8 11v3",
  signin: "M9.5 2.5h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1h-3M6 11l3-3-3-3M9 8H2.5",
  spaces: "M4.5 7V5a3.5 3.5 0 0 1 7 0v2M3.5 7h9a1 1 0 0 1 1 1v5a1 1 0 0 1-1 1h-9a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1z",
  sun: "M8 10.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM8 1.5V3M8 13v1.5M1.5 8H3M13 8h1.5M3.4 3.4l1.06 1.06M11.54 11.54l1.06 1.06M3.4 12.6l1.06-1.06M11.54 4.46l1.06-1.06",
  xrpc: "M2.5 5.5h9M9 3l2.5 2.5L9 8M13.5 10.5h-9M7 8l-2.5 2.5L7 13",
} as const;

export type IconName = keyof typeof icons;

export const ICON_ATTRS = {
  viewBox: "0 0 16 16",
  width: "16",
  height: "16",
  fill: "none",
  stroke: "currentColor",
  "stroke-width": "1.3",
  "stroke-linecap": "round",
  "stroke-linejoin": "round",
  "aria-hidden": "true",
  focusable: "false",
} as const;

const SVG = "http://www.w3.org/2000/svg";

/** The same `<svg class="hv-icon">` the Icon component renders. */
export function icon(name: IconName): SVGSVGElement {
  const svg = document.createElementNS(SVG, "svg");
  svg.setAttribute("class", "hv-icon");
  for (const [key, value] of Object.entries(ICON_ATTRS)) svg.setAttribute(key, value);
  const path = document.createElementNS(SVG, "path");
  path.setAttribute("d", icons[name]);
  svg.append(path);
  return svg;
}
