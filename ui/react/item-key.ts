/** Semantic keys where possible; statically ordered tuples use their position. */
export function itemKey(row: unknown, index: number): string | number {
  if (typeof row === "string" || typeof row === "number") return row;
  if (row && typeof row === "object") {
    for (const field of ["symbol", "kind", "value", "name", "price"] as const) {
      if (!(field in row)) continue;
      const key = (row as Record<typeof field, unknown>)[field];
      if (typeof key === "string" || typeof key === "number") return key;
    }
  }
  return index;
}
