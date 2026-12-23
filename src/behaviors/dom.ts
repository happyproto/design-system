export type SlotValue = string | Node | null | undefined;

/**
 * Clones a `<template>` a component rendered on the page and fills its
 * `data-hv-slot` elements: a string sets the text, a node replaces the
 * children, and `null` or a missing value removes the element.
 */
export function fill(template: HTMLTemplateElement, values: Record<string, SlotValue>): DocumentFragment {
  const fragment = template.content.cloneNode(true) as DocumentFragment;
  for (const el of fragment.querySelectorAll<HTMLElement>("[data-hv-slot]")) {
    const value = values[el.dataset.hvSlot!];
    if (value == null) el.remove();
    else if (typeof value === "string") el.textContent = value;
    else el.replaceChildren(value);
  }
  return fragment;
}
