// Validación simple para las entradas de las Server Actions (vienen del cliente: no confiar).

export function str(v: unknown, max = 500): string {
  return typeof v === "string" ? v.slice(0, max) : "";
}

export function num(v: unknown, { min = 0, max = 1_000_000 } = {}): number {
  const n = typeof v === "number" ? v : Number(v);
  if (!Number.isFinite(n)) return min;
  return Math.min(max, Math.max(min, n));
}

export function int(v: unknown, opts?: { min?: number; max?: number }): number {
  return Math.round(num(v, opts));
}

export function oneOf<T extends string>(v: unknown, options: readonly T[], fallback: T): T {
  return options.includes(v as T) ? (v as T) : fallback;
}

export function record(v: unknown, map: (x: unknown) => number, maxKeys = 500): Record<string, number> {
  if (!v || typeof v !== "object" || Array.isArray(v)) return {};
  return Object.fromEntries(
    Object.entries(v as Record<string, unknown>)
      .slice(0, maxKeys)
      .map(([k, x]) => [k.slice(0, 100), map(x)]),
  );
}
