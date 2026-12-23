export type SlotValue = string | Node | boolean | null | undefined;

/**
 * Clones a `<template>` a component rendered on the page and fills its
 * `data-hv-slot` elements: a string sets the text, a node replaces the
 * children, `true` keeps the element as it is, and `false`, `null` or a
 * missing value removes it.
 */
export function fill(template: HTMLTemplateElement, values: Record<string, SlotValue>): DocumentFragment {
  const fragment = template.content.cloneNode(true) as DocumentFragment;
  for (const el of fragment.querySelectorAll<HTMLElement>("[data-hv-slot]")) {
    const value = values[el.dataset["hvSlot"]!];
    if (value === true) continue;
    if (value == null || value === false) el.remove();
    else if (typeof value === "string") el.textContent = value;
    else el.replaceChildren(value);
  }
  return fragment;
}
