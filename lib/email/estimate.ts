import "server-only";
import { addDays, format } from "date-fns";
import { getCatalog } from "@/lib/data/catalog";
import { getQuote } from "@/lib/data/quotes";
import { computeQuote, selectionFromLines, type ComputedLine, type Totals } from "@/lib/pricing";
import { fromKey } from "@/lib/dates";

/** Datos de una cotización listos para el PDF y el correo, siempre en inglés. */
export type Estimate = {
  id: string;
  number: string;
  status: string;
  issued: string; // "December 22, 2026"
  validUntil: string;
  client: { name: string; address: string; phone: string; email: string; sqft: string };
  serviceDate: string; // "" si no tiene
  serviceName: string;
  frequencyName: string;
  freqPct: number;
  extraPct: number;
  taxRate: number;
  notes: string;
  lines: ComputedLine[];
  totals: Totals;
};

const longDate = (d: Date) => format(d, "MMMM d, yyyy");

export async function getEstimate(id: string): Promise<Estimate | null> {
  const [quote, catalog] = await Promise.all([getQuote(id), getCatalog({ includeInactive: true })]);
  if (!quote) return null;

  // Se recalcula en inglés: items, categorías, tipo y frecuencia salen del catálogo en inglés
  // aunque la cotización se haya hecho en español. Los conceptos personalizados quedan como se escribieron.
  const { qty, prices, custom } = selectionFromLines(quote.lines, catalog.categories);
  const serviceName = catalog.serviceTypes.find((s) => s.id === quote.serviceTypeId)?.name.en ?? quote.serviceName;
  const frequencyName = catalog.frequencies.find((f) => f.id === quote.frequencyId)?.name.en ?? quote.frequencyName;
  const { lines, totals } = computeQuote(
    {
      lang: "en",
      serviceTypeId: quote.serviceTypeId,
      serviceName,
      multiplier: quote.multiplier,
      frequencyId: quote.frequencyId,
      frequencyName,
      freqPct: quote.freqPct,
      qty,
      prices,
      custom,
      extraDiscount: quote.extraDiscount,
      minimum: quote.minimum,
      taxRate: quote.taxRate,
    },
    catalog.categories,
  );

  const issued = new Date(quote.issuedAt);
  const serviceDate = fromKey(quote.serviceDate);
  return {
    id: quote.id,
    number: quote.number,
    status: quote.status,
    issued: longDate(issued),
    validUntil: longDate(addDays(issued, quote.validDays)),
    client: quote.client,
    serviceDate: serviceDate ? longDate(serviceDate) : "",
    serviceName,
    frequencyName,
    freqPct: quote.freqPct,
    extraPct: quote.extraDiscount,
    taxRate: quote.taxRate,
    notes: quote.notes,
    lines,
    totals,
  };
}

/** Nombre del archivo adjunto: Estimate-VM-20261222-001-Jane-Doe.pdf */
export function estimateFileName(e: Estimate) {
  const who = e.client.name
    .normalize("NFD")
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-");
  return `Estimate-${e.number}${who ? "-" + who : ""}.pdf`;
}
