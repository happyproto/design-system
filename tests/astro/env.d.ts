declare module "*.astro" {
  const component: import("astro/runtime/server/index.js").AstroComponentFactory;
  export default component;
}

declare module "*?raw" {
  const source: string;
  export default source;
}
