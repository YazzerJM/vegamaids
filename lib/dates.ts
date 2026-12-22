// Utilidades de fechas compartidas (cliente y servidor).
// Las fechas "de calendario" (fecha del servicio, filtros) viajan como "YYYY-MM-DD".
import {
  addDays,
  differenceInCalendarDays,
  endOfMonth,
  endOfWeek,
  format,
  isValid,
  parse,
  startOfDay,
  startOfMonth,
  startOfWeek,
  subDays,
} from "date-fns";

export type DateKey = string; // YYYY-MM-DD

export const toKey = (d: Date): DateKey => format(d, "yyyy-MM-dd");

/** "YYYY-MM-DD" → Date local a medianoche */
export function fromKey(key: string | null | undefined): Date | undefined {
  if (!key || !/^\d{4}-\d{2}-\d{2}$/.test(key)) return undefined;
  const d = parse(key, "yyyy-MM-dd", new Date());
  return isValid(d) ? d : undefined;
}

/** Columna @db.Date de Postgres (UTC medianoche) → "YYYY-MM-DD" */
export const dbDateToKey = (d: Date): DateKey => d.toISOString().slice(0, 10);
/** "YYYY-MM-DD" → Date para guardar en una columna @db.Date */
export const keyToDbDate = (key: DateKey) => new Date(`${key}T00:00:00.000Z`);

export const RANGE_PRESETS = ["today", "week", "month", "30d", "custom"] as const;
export type RangePreset = (typeof RANGE_PRESETS)[number];

export const RANGE_LABEL: Record<RangePreset, string> = {
  today: "Hoy",
  week: "Esta semana",
  month: "Este mes",
  "30d": "Últimos 30 días",
  custom: "Rango",
};

export type Bucket = "day" | "week" | "month";
export type ResolvedRange = { preset: RangePreset; from: DateKey; to: DateKey; bucket: Bucket };

const WEEK = { weekStartsOn: 1 as const }; // lunes

export function resolveRange(
  preset: string | undefined,
  fromKeyStr?: string,
  toKeyStr?: string,
  now = new Date(),
): ResolvedRange {
  const today = startOfDay(now);
  let p: RangePreset = (RANGE_PRESETS as readonly string[]).includes(preset ?? "")
    ? (preset as RangePreset)
    : "30d";
  let from: Date;
  let to: Date;
  switch (p) {
    case "today":
      from = to = today;
      break;
    case "week":
      from = startOfWeek(today, WEEK);
      to = endOfWeek(today, WEEK);
      break;
    case "month":
      from = startOfMonth(today);
      to = startOfDay(endOfMonth(today));
      break;
    case "custom": {
      const f = fromKey(fromKeyStr);
      const t = fromKey(toKeyStr) ?? f;
      if (f && t) {
        [from, to] = f <= t ? [f, t] : [t, f];
        break;
      }
      p = "30d";
      from = subDays(today, 29);
      to = today;
      break;
    }
    default:
      from = subDays(today, 29);
      to = today;
  }
  const days = differenceInCalendarDays(to, from) + 1;
  const bucket: Bucket = days <= 62 ? "day" : days <= 200 ? "week" : "month";
  return { preset: p, from: toKey(from), to: toKey(to), bucket };
}

/** Clave del bucket (día, lunes de la semana o primer día del mes) para una fecha */
export function bucketKey(key: DateKey, bucket: Bucket): DateKey {
  const d = fromKey(key)!;
  if (bucket === "week") return toKey(startOfWeek(d, WEEK));
  if (bucket === "month") return toKey(startOfMonth(d));
  return key;
}

/** Todas las claves de bucket del rango, para rellenar huecos con 0 */
export function bucketKeys(range: ResolvedRange): DateKey[] {
  const keys: DateKey[] = [];
  const end = fromKey(range.to)!;
  let cur = fromKey(bucketKey(range.from, range.bucket))!;
  while (cur <= end) {
    keys.push(toKey(cur));
    cur =
      range.bucket === "day"
        ? addDays(cur, 1)
        : range.bucket === "week"
          ? addDays(cur, 7)
          : startOfMonth(addDays(endOfMonth(cur), 1));
  }
  return keys;
}
