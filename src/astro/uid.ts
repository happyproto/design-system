/** An id for markup that needs one and wasn't given one. */
export const uid = (prefix: string): string => `${prefix}-${Math.random().toString(36).slice(2, 10)}`;
