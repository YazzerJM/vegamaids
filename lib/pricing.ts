// Cálculo de la cotización. Función pura: la usa el cotizador (vista previa)
// y el servidor al guardar (recalcula los totales; no confía en los del cliente).
import { T, type Category, type Lang } from "@/app/cotizador/catalog";

export type CustomItem = { id: number; desc: string; qty: number; price: number };

export type QuoteInput = {
  lang: Lang;
  serviceTypeId: string | null;
  serviceName: string;
  multiplier: number;
  frequencyId: string | null;
  frequencyName: string;
  freqPct: number;
  /** Cantidad por id de item del catálogo */
  qty: Record<string, number>;
  /** Precio base propio de esta cotización (sobrescribe el del catálogo) */
  prices: Record<string, number>;
  custom: CustomItem[];
  extraDiscount: number;
  minimum: number;
  taxRate: number;
};

export type ComputedLine = {
  key: string;
  catalogItemId: string | null;
  group: string;
  name: string;
  unit?: string;
  qty: number;
  basePrice: number;
  scaled: boolean;
  price: number;
  amount: number;
};

export type Totals = {
  subtotal: number;
  freqDiscount: number;
  extraDisc: number;
  minimumAdj: number;
  tax: number;
  total: number;
};

export const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

export function computeQuote(input: QuoteInput, categories: Category[]) {
  const { lang } = input;
  const lines: ComputedLine[] = [];

  for (const cat of categories) {
    for (const item of cat.items) {
      const q = input.qty[item.id] ?? 0;
      if (q <= 0) continue;
      const basePrice = input.prices[item.id] ?? item.price;
      const price = round2(basePrice * (cat.scaled ? input.multiplier : 1));
      lines.push({
        key: item.id,
        catalogItemId: item.id,
        group: cat.name[lang],
        name: item.name[lang],
        unit: item.unit?.[lang] || undefined,
        qty: q,
        basePrice,
        scaled: cat.scaled,
        price,
        amount: round2(price * q),
      });
    }
  }

  for (const c of input.custom) {
    if (!c.desc.trim() && !c.price) continue;
    lines.push({
      key: `custom-${c.id}`,
      catalogItemId: null,
      group: T.custom[lang],
      name: c.desc.trim() || "—",
      qty: c.qty,
      basePrice: c.price,
      scaled: false,
      price: c.price,
      amount: round2(c.qty * c.price),
    });
  }

  const subtotal = round2(lines.reduce((s, l) => s + l.amount, 0));
  const freqDiscount = round2(subtotal * (input.freqPct / 100));
  const extraDisc = round2((subtotal - freqDiscount) * (input.extraDiscount / 100));
  const afterDiscounts = round2(subtotal - freqDiscount - extraDisc);
  const minimumAdj =
    subtotal > 0 && afterDiscounts < input.minimum ? round2(input.minimum - afterDiscounts) : 0;
  const taxable = afterDiscounts + minimumAdj;
  const tax = round2(taxable * (input.taxRate / 100));
  const totals: Totals = { subtotal, freqDiscount, extraDisc, minimumAdj, tax, total: round2(taxable + tax) };

  return { lines, totals };
}
