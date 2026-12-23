/** A field a list can be sorted on, as the controls show it. */
export interface SortChoice {
  id: string;
  label: string;
}

/** A sort field with the value it compares. Missing values sort last. */
export type SortField<T> = SortChoice & { get: (item: T) => string | number | undefined };

/** A filter as the panel shows it: one choice, a date range, or a number range. */
export type FilterField =
  | { kind: "choice"; id: string; label: string; options: { value: string; label: string }[] }
  | { kind: "dates"; id: string; label: string }
  | { kind: "numbers"; id: string; label: string };

/** A filter with the value it tests. */
export type FilterDef<T> =
  | (Extract<FilterField, { kind: "choice" }> & { get: (item: T) => string | string[] | undefined })
  | (Extract<FilterField, { kind: "dates" }> & { get: (item: T) => string | undefined })
  | (Extract<FilterField, { kind: "numbers" }> & { get: (item: T) => number | undefined });

export type RangeEnd = "from" | "to" | "min" | "max";

/** What one filter is set to. Ranges are inclusive; an empty end is open. Dates are YYYY-MM-DD, local. */
export type FilterValue = { choice?: string } & { [E in RangeEnd]?: string };

export interface ListState {
  sort: string;
  descending: boolean;
  filters: Record<string, FilterValue>;
}

/** How many filters are set. */
export function activeFilters(state: ListState): number {
  return Object.values(state.filters).filter((f) => f.choice || f.from || f.to || f.min || f.max).length;
}

const dayStart = (date: string) => new Date(`${date}T00:00:00`).getTime();
const dayEnd = (date: string) => new Date(`${date}T23:59:59.999`).getTime();
const bound = (value: string | undefined) => (value === undefined || value === "" ? undefined : Number(value));

/** Whether one item passes one filter. An item with no value for a set range doesn't. */
export function passes<T>(item: T, def: FilterDef<T>, value: FilterValue | undefined): boolean {
  if (!value) return true;
  if (def.kind === "choice") {
    if (!value.choice) return true;
    const got = def.get(item);
    return Array.isArray(got) ? got.includes(value.choice) : got === value.choice;
  }
  if (def.kind === "dates") {
    if (!value.from && !value.to) return true;
    const got = def.get(item);
    if (!got) return false;
    const t = Date.parse(got);
    return (!value.from || t >= dayStart(value.from)) && (!value.to || t <= dayEnd(value.to));
  }
  const min = bound(value.min);
  const max = bound(value.max);
  if (min === undefined && max === undefined) return true;
  const got = def.get(item);
  if (got === undefined) return false;
  return (min === undefined || got >= min) && (max === undefined || got <= max);
}

/**
 * The items that pass every filter, sorted by the chosen field. Ties, and
 * items missing the field (always last, either direction), fall back to
 * `tieBreak`.
 */
export function applyList<T>(items: T[], state: ListState, sorts: SortField<T>[], filters: FilterDef<T>[], tieBreak: (a: T, b: T) => number): T[] {
  const field = sorts.find((s) => s.id === state.sort) ?? sorts[0];
  const kept = items.filter((item) => filters.every((def) => passes(item, def, state.filters[def.id])));
  if (!field) return kept;
  const sign = state.descending ? -1 : 1;
  return [...kept].sort((a, b) => {
    const x = field.get(a);
    const y = field.get(b);
    if (x === undefined && y === undefined) return tieBreak(a, b);
    if (x === undefined) return 1;
    if (y === undefined) return -1;
    const order = typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y));
    return order === 0 ? tieBreak(a, b) : sign * order;
  });
}
