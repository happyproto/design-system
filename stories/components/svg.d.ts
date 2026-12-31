declare module "*.svg" {
  const src: string;
  export default src;
}

declare module "*?raw" {
  const source: string;
  export default source;
}
