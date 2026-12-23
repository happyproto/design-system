/** 16px glyphs, drawn on a 16-unit grid with a 1.3 stroke. */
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

/** A 24-grid glyph that's filled, or stroked wider than the set's 1.75. */
export interface Glyph24 {
  d: string;
  solid?: true;
  strokeWidth?: number;
}

/** The dashboard's glyphs, drawn on a 24-unit grid with a 1.75 stroke, and the Figma file's own at its 2.25. */
export const icons24 = {
  braces: "M8 4.5c-2 0-2.5 1-2.5 2.5v2.5c0 1.2-.8 2.5-2 2.5 1.2 0 2 1.3 2 2.5V17c0 1.5.5 2.5 2.5 2.5M16 4.5c2 0 2.5 1 2.5 2.5v2.5c0 1.2.8 2.5 2 2.5-1.2 0-2 1.3-2 2.5V17c0 1.5-.5 2.5-2.5 2.5",
  book: "M5 4.5h10.5a2 2 0 0 1 2 2v13H7a2 2 0 0 1-2-2zM5 17.5a2 2 0 0 1 2-2h10.5",
  cards: "M5 4h14a1.5 1.5 0 0 1 1.5 1.5v4a1.5 1.5 0 0 1-1.5 1.5h-14a1.5 1.5 0 0 1-1.5-1.5v-4a1.5 1.5 0 0 1 1.5-1.5zM5 13h14a1.5 1.5 0 0 1 1.5 1.5v4a1.5 1.5 0 0 1-1.5 1.5h-14a1.5 1.5 0 0 1-1.5-1.5v-4a1.5 1.5 0 0 1 1.5-1.5z",
  chain: "M10 14a4 4 0 0 0 5.66 0l3-3a4 4 0 0 0-5.66-5.66l-1 1M14 10a4 4 0 0 0-5.66 0l-3 3a4 4 0 0 0 5.66 5.66l1-1",
  chart: "M4 19.5h16M6.5 15l4-4.5 3 3 5-6",
  copy: "M10.5 8.5h7a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2h-7a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2zM15.5 8.5V6.5a2 2 0 0 0-2-2h-7a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h2",
  eye: "M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12zM12 9.25a2.75 2.75 0 1 0 0 5.5 2.75 2.75 0 0 0 0-5.5z",
  "eye-off": "M3.5 3.5l17 17M10 6c.6-.3 1.3-.5 2-.5 6 0 9.5 6.5 9.5 6.5a18 18 0 0 1-2.6 3.4M6.2 7.8A17 17 0 0 0 2.5 12S6 18.5 12 18.5c1.5 0 2.8-.4 4-1M10 10.1a2.75 2.75 0 0 0 3.9 3.9",
  filter: { d: "M3.5 5h17l-6.5 8v6l-4-2v-4z", solid: true },
  github: {
    d: "M12 .3a12 12 0 0 0-3.8 23.38c.6.12.83-.26.83-.57L9 21.07c-3.34.72-4.04-1.61-4.04-1.61-.55-1.39-1.34-1.76-1.34-1.76-1.08-.74.09-.73.09-.73 1.2.09 1.83 1.24 1.83 1.24 1.08 1.83 2.81 1.3 3.5 1 .1-.78.42-1.31.76-1.61-2.67-.3-5.47-1.33-5.47-5.93 0-1.31.47-2.38 1.24-3.22-.14-.3-.54-1.52.1-3.18 0 0 1-.32 3.3 1.23a11.5 11.5 0 0 1 6 0c2.28-1.55 3.29-1.23 3.29-1.23.64 1.66.24 2.88.12 3.18a4.65 4.65 0 0 1 1.23 3.22c0 4.61-2.8 5.63-5.48 5.92.42.36.81 1.1.81 2.22l-.01 3.29c0 .31.2.69.82.57A12 12 0 0 0 12 .3Z",
    solid: true,
  },
  fingerprint: "M7 19.5c1.2-2 1.8-4.4 1.8-7a3.2 3.2 0 0 1 6.4 0c0 1.2-.1 2.3-.3 3.4M12 12.5c0 3-.8 5.6-2.2 7.5M16.8 18.5c.4-1.8.7-3.8.7-6a5.5 5.5 0 0 0-11 0c0 1.1-.2 2.1-.5 3M4.5 9A8 8 0 0 1 19.6 9",
  gauge: "M3.5 17a8.5 8.5 0 1 1 17 0M12 17l3.8-4.8",
  grid: {
    d: "M4.6 3H8.4C8.96 3 9.24 3 9.454 3.109C9.642 3.205 9.795 3.358 9.891 3.546C10 3.76 10 4.04 10 4.6V8.4C10 8.96 10 9.24 9.891 9.454C9.795 9.642 9.642 9.795 9.454 9.891C9.24 10 8.96 10 8.4 10H4.6C4.04 10 3.76 10 3.546 9.891C3.358 9.795 3.205 9.642 3.109 9.454C3 9.24 3 8.96 3 8.4V4.6C3 4.04 3 3.76 3.109 3.546C3.205 3.358 3.358 3.205 3.546 3.109C3.76 3 4.04 3 4.6 3ZM15.6 3H19.4C19.96 3 20.24 3 20.454 3.109C20.642 3.205 20.795 3.358 20.891 3.546C21 3.76 21 4.04 21 4.6V8.4C21 8.96 21 9.24 20.891 9.454C20.795 9.642 20.642 9.795 20.454 9.891C20.24 10 19.96 10 19.4 10H15.6C15.04 10 14.76 10 14.546 9.891C14.358 9.795 14.205 9.642 14.109 9.454C14 9.24 14 8.96 14 8.4V4.6C14 4.04 14 3.76 14.109 3.546C14.205 3.358 14.358 3.205 14.546 3.109C14.76 3 15.04 3 15.6 3ZM15.6 14H19.4C19.96 14 20.24 14 20.454 14.109C20.642 14.205 20.795 14.358 20.891 14.546C21 14.76 21 15.04 21 15.6V19.4C21 19.96 21 20.24 20.891 20.454C20.795 20.642 20.642 20.795 20.454 20.891C20.24 21 19.96 21 19.4 21H15.6C15.04 21 14.76 21 14.546 20.891C14.358 20.795 14.205 20.642 14.109 20.454C14 20.24 14 19.96 14 19.4V15.6C14 15.04 14 14.76 14.109 14.546C14.205 14.358 14.358 14.205 14.546 14.109C14.76 14 15.04 14 15.6 14ZM4.6 14H8.4C8.96 14 9.24 14 9.454 14.109C9.642 14.205 9.795 14.358 9.891 14.546C10 14.76 10 15.04 10 15.6V19.4C10 19.96 10 20.24 9.891 20.454C9.795 20.642 9.642 20.795 9.454 20.891C9.24 21 8.96 21 8.4 21H4.6C4.04 21 3.76 21 3.546 20.891C3.358 20.795 3.205 20.642 3.109 20.454C3 20.24 3 19.96 3 19.4V15.6C3 15.04 3 14.76 3.109 14.546C3.205 14.358 3.358 14.205 3.546 14.109C3.76 14 4.04 14 4.6 14Z",
    strokeWidth: 2.25,
  },
  info: "M3.5 12a8.5 8.5 0 1 0 17 0a8.5 8.5 0 1 0-17 0zM12 11v5M12 8h.01",
  key: "M4 15a4 4 0 1 0 8 0a4 4 0 1 0-8 0zM11 12l8.5-8.5M16 7l2.5 2.5M14 9l2 2",
  logs: "M5 6h14M5 10h10M5 14h14M5 18h8",
  monitor: {
    d: "M8 21H16M12 17V21M6.8 17H17.2C18.88 17 19.72 17 20.362 16.673C20.927 16.385 21.385 15.926 21.673 15.362C22 14.72 22 13.88 22 12.2V7.8C22 6.12 22 5.28 21.673 4.638C21.385 4.074 20.927 3.615 20.362 3.327C19.72 3 18.88 3 17.2 3H6.8C5.12 3 4.28 3 3.638 3.327C3.074 3.615 2.615 4.074 2.327 4.638C2 5.28 2 6.12 2 7.8V12.2C2 13.88 2 14.72 2.327 15.362C2.615 15.926 3.074 16.385 3.638 16.673C4.28 17 5.12 17 6.8 17Z",
    strokeWidth: 2.25,
  },
  more: { d: "M5.5 12h.01M12 12h.01M18.5 12h.01", strokeWidth: 3 },
  people: "M6 8.5a3 3 0 1 0 6 0a3 3 0 1 0-6 0zM3.5 19a5.5 5.5 0 0 1 11 0M15.5 5.8a3 3 0 0 1 0 5.4M17.5 14.2a5.5 5.5 0 0 1 3 4.8",
  plug: "M9 3.5v5M15 3.5v5M6.5 8.5h11V12a5.5 5.5 0 0 1-11 0zM12 17.5v3",
  plus: "M12 5v14M5 12h14",
  publish: "M12 15V4.5M7.5 9L12 4.5 16.5 9M4.5 14.5v4a1 1 0 0 0 1 1h13a1 1 0 0 0 1-1v-4",
  puzzle: "M10 4.5a2 2 0 1 1 4 0V6h4.5v4.5H17a2 2 0 1 0 0 4h1.5V19H14v-1.5a2 2 0 1 0-4 0V19H5.5v-4.5H7a2 2 0 1 0 0-4H5.5V6H10z",
  rows: "M4 6h16M4 12h16M4 18h16",
  search: "M4.5 11a6.5 6.5 0 1 0 13 0a6.5 6.5 0 1 0-13 0zM20 20l-4.2-4.2",
  sliders: "M4 7h9M17 7h3M4 17h3M11 17h9M13 7a2 2 0 1 0 4 0a2 2 0 1 0-4 0zM7 17a2 2 0 1 0 4 0a2 2 0 1 0-4 0z",
  sort: "M8 4v16M8 4L4.5 7.5M8 4l3.5 3.5M16 20V4M16 20l-3.5-3.5M16 20l3.5-3.5",
  "sort-down": "M7 6v12M3.5 14.5L7 18l3.5-3.5M13 7h4M13 12h6M13 17h8",
  "sort-up": "M7 18V6M3.5 9.5L7 6l3.5 3.5M13 7h8M13 12h6M13 17h4",
  table: "M5 4.5h14a1.5 1.5 0 0 1 1.5 1.5v12a1.5 1.5 0 0 1-1.5 1.5h-14a1.5 1.5 0 0 1-1.5-1.5v-12a1.5 1.5 0 0 1 1.5-1.5zM3.5 9.5h17M3.5 14.5h17M9.5 9.5v10",
  tag: "M3.5 12.2V4.5a1 1 0 0 1 1-1h7.7l8.3 8.3a1 1 0 0 1 0 1.4l-7.6 7.6a1 1 0 0 1-1.4 0zM6.75 8a1.25 1.25 0 1 0 2.5 0a1.25 1.25 0 1 0-2.5 0z",
  trash: "M4.5 7h15M10 11v6M14 11v6M6.5 7l1 12.5h9l1-12.5M9.5 7V4.5h5V7",
  user: "M8 8a4 4 0 1 0 8 0a4 4 0 1 0-8 0zM4.5 20a7.5 7.5 0 0 1 15 0",
  alert: "M12 4l9 15.5H3zM12 10v4M12 17h.01",
  arrow: "M5 12h14M13 6l6 6-6 6",
  caret: { d: "M6 9h12l-6 7z", solid: true },
  check: "M5 12.5l4.5 4.5L19 7.5",
  "chevron-down": "M6 9l6 6 6-6",
  "chevron-left": "M15 6l-6 6 6 6",
  "chevron-right": "M9 6l6 6-6 6",
  close: "M6 6l12 12M18 6L6 18",
  code: "M8.5 7L3.5 12l5 5M15.5 7l5 5-5 5M13.5 4.5l-3 15",
  external: "M14 4.5h5.5V10M19.5 4.5L11 13M18 14v4.5a1 1 0 0 1-1 1H5.5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1H10",
  lexicon: "M6.5 3.5h7.5l4 4v12.5a.5.5 0 0 1-.5.5h-11a.5.5 0 0 1-.5-.5V4a.5.5 0 0 1 .5-.5zM14 3.5V7.5h4M10.5 11c-1 0-1.5.5-1.5 1.25S8.5 13.5 8 13.5c.5 0 1 .5 1 1.25S9.5 16 10.5 16M13.5 11c1 0 1.5.5 1.5 1.25s.5 1.25 1 1.25c-.5 0-1 .5-1 1.25S14.5 16 13.5 16",
  lock: "M7 10.5h10a2 2 0 0 1 2 2v5.5a2 2 0 0 1-2 2h-10a2 2 0 0 1-2-2v-5.5a2 2 0 0 1 2-2zM8 10.5V8a4 4 0 0 1 8 0v2.5",
  menu: "M4 7h16M4 12h16M4 17h16",
  play: "M7 5l12 7-12 7z",
  spaces: "M5 3.5h4a1.5 1.5 0 0 1 1.5 1.5v4a1.5 1.5 0 0 1-1.5 1.5h-4a1.5 1.5 0 0 1-1.5-1.5v-4a1.5 1.5 0 0 1 1.5-1.5zM15 3.5h4a1.5 1.5 0 0 1 1.5 1.5v4a1.5 1.5 0 0 1-1.5 1.5h-4a1.5 1.5 0 0 1-1.5-1.5v-4a1.5 1.5 0 0 1 1.5-1.5zM5 13.5h4a1.5 1.5 0 0 1 1.5 1.5v4a1.5 1.5 0 0 1-1.5 1.5h-4a1.5 1.5 0 0 1-1.5-1.5v-4a1.5 1.5 0 0 1 1.5-1.5zM15 13.5h4a1.5 1.5 0 0 1 1.5 1.5v4a1.5 1.5 0 0 1-1.5 1.5h-4a1.5 1.5 0 0 1-1.5-1.5v-4a1.5 1.5 0 0 1 1.5-1.5z",
} as const satisfies Record<string, string | Glyph24>;

export type Icon24Name = keyof typeof icons24;

export interface Icon24 {
  grid: 24;
  name: Icon24Name;
}

/** A name from `icons`, or `{ grid: 24, name }` from `icons24`. */
export type IconRef = IconName | Icon24;

export type IconProps = { name: IconName; grid?: 16 } | Icon24;

export function iconProps(ref: IconRef): IconProps {
  return typeof ref === "string" ? { name: ref } : ref;
}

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

type Paint = "none" | "currentColor";

export type IconAttrs = Omit<typeof ICON_ATTRS, "viewBox" | "fill" | "stroke" | "stroke-width"> & {
  viewBox: string;
  fill: Paint;
  stroke: Paint;
  "stroke-width": string;
};

/** The `<svg>` attributes and path for an icon: ICON_ATTRS, with a 24-grid glyph's own grid and stroke. */
export function glyph(ref: IconRef): { attrs: IconAttrs; d: string } {
  if (typeof ref === "string") return { attrs: { ...ICON_ATTRS }, d: icons[ref] };
  const entry: string | Glyph24 = icons24[ref.name];
  const { d, solid, strokeWidth = 1.75 }: Glyph24 = typeof entry === "string" ? { d: entry } : entry;
  return {
    attrs: {
      ...ICON_ATTRS,
      viewBox: "0 0 24 24",
      fill: solid ? "currentColor" : "none",
      stroke: solid ? "none" : "currentColor",
      "stroke-width": String(strokeWidth),
    },
    d,
  };
}

const SVG = "http://www.w3.org/2000/svg";

/** The same `<svg class="hv-icon">` the Icon component renders. */
export function icon(ref: IconRef): SVGSVGElement {
  const { attrs, d } = glyph(ref);
  const svg = document.createElementNS(SVG, "svg");
  svg.setAttribute("class", "hv-icon");
  for (const [key, value] of Object.entries(attrs)) svg.setAttribute(key, value);
  const path = document.createElementNS(SVG, "path");
  path.setAttribute("d", d);
  svg.append(path);
  return svg;
}
