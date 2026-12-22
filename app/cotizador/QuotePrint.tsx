import { COMPANY, T, usd, type Lang } from "./catalog";
import Logo from "./Logo";

export type QuoteLine = {
  key: string;
  group: string;
  name: string;
  unit?: string;
  qty: number;
  price: number;
  amount: number;
};

type Props = {
  lang: Lang;
  quoteNo: string;
  issued: Date;
  validUntil: Date;
  client: { name: string; address: string; phone: string; email: string; sqft: string; serviceDate: string };
  serviceName: string;
  frequencyName: string;
  lines: QuoteLine[];
  totals: { subtotal: number; freqDiscount: number; extraDisc: number; minimumAdj: number; tax: number; total: number };
  freqPct: number;
  extraPct: number;
  taxRate: number;
  notes: string;
};

// Documento que solo se ve al imprimir / guardar como PDF (hidden + print:block).
export default function QuotePrint(p: Props) {
  const t = (k: keyof typeof T) => T[k][p.lang];
  const locale = p.lang === "es" ? "es-MX" : "en-US";
  const fmt = (d: Date) => d.toLocaleDateString(locale, { year: "numeric", month: "long", day: "numeric" });
  const serviceDate = p.client.serviceDate; // ya viene formateada

  // Agrupar renglones por categoría
  const groups = p.lines.reduce<Record<string, QuoteLine[]>>((acc, l) => {
    (acc[l.group] ??= []).push(l);
    return acc;
  }, {});

  return (
    <div className="hidden text-[11pt] text-zinc-800 [print-color-adjust:exact] print:block **:[print-color-adjust:exact]">
      <div className="h-2 bg-brand" />
      <div className="flex items-start justify-between pt-5 pb-4">
        <div>
          <Logo className="h-24 w-auto" />
          <div className="mt-1 text-[9pt] text-zinc-500">
            {COMPANY.city} · {COMPANY.phone}
          </div>
        </div>
        <div className="text-right">
          <div className="text-[26pt] font-extrabold tracking-wide text-brand">{t("quote")}</div>
          <table className="ml-auto mt-1 text-[10pt]">
            <tbody>
              <tr>
                <td className="pr-3 text-zinc-500">{t("quoteNo")}</td>
                <td className="font-semibold">{p.quoteNo}</td>
              </tr>
              <tr>
                <td className="pr-3 text-zinc-500">{t("date")}</td>
                <td>{fmt(p.issued)}</td>
              </tr>
              <tr>
                <td className="pr-3 text-zinc-500">{t("validUntil")}</td>
                <td>{fmt(p.validUntil)}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 rounded-lg bg-brand-50 p-4 text-[10pt]">
        <div>
          <div className="mb-1 text-[8pt] font-bold uppercase tracking-wider text-brand-700">{t("preparedFor")}</div>
          <div className="font-bold text-[11pt]">{p.client.name || "—"}</div>
          {p.client.address && <div>{p.client.address}</div>}
          {p.client.phone && <div>{p.client.phone}</div>}
          {p.client.email && <div>{p.client.email}</div>}
        </div>
        <div>
          <div className="mb-1 text-[8pt] font-bold uppercase tracking-wider text-brand-700">{t("serviceType")}</div>
          <div className="font-bold text-[11pt]">{p.serviceName}</div>
          <div>
            {t("frequency")}: {p.frequencyName}
          </div>
          {serviceDate && (
            <div>
              {t("serviceDate")}: {serviceDate}
            </div>
          )}
          {p.client.sqft && <div>{Number(p.client.sqft).toLocaleString("en-US")} sq ft</div>}
        </div>
      </div>

      <table className="mt-5 w-full border-collapse text-[10pt]">
        <thead>
          <tr className="bg-brand text-white">
            <th className="px-3 py-2 text-left">{t("description")}</th>
            <th className="w-14 px-2 py-2 text-center">{t("qty")}</th>
            <th className="w-24 px-2 py-2 text-right">{t("unitPrice")}</th>
            <th className="w-24 px-3 py-2 text-right">{t("amount")}</th>
          </tr>
        </thead>
        {Object.entries(groups).map(([group, items]) => (
          <tbody key={group} className="break-inside-avoid">
            <tr>
              <td colSpan={4} className="px-3 pt-3 pb-1 text-[8.5pt] font-bold uppercase tracking-wider text-brand-700">
                {group}
              </td>
            </tr>
            {items.map((l) => (
              <tr key={l.key} className="border-b border-zinc-100">
                <td className="px-3 py-1.5">
                  {l.name}
                  {l.unit && <span className="text-zinc-400"> ({l.unit})</span>}
                </td>
                <td className="px-2 py-1.5 text-center">{l.qty}</td>
                <td className="px-2 py-1.5 text-right tabular-nums">{usd(l.price)}</td>
                <td className="px-3 py-1.5 text-right tabular-nums">{usd(l.amount)}</td>
              </tr>
            ))}
          </tbody>
        ))}
      </table>

      <div className="mt-4 flex justify-end break-inside-avoid">
        <table className="w-72 text-[10pt]">
          <tbody>
            <TotalRow label={t("subtotal")} value={usd(p.totals.subtotal)} />
            {p.totals.freqDiscount > 0 && (
              <TotalRow label={`${t("freqDiscount")} (${p.freqPct}%)`} value={`-${usd(p.totals.freqDiscount)}`} />
            )}
            {p.totals.extraDisc > 0 && (
              <TotalRow label={`${t("extraDiscount")} (${p.extraPct}%)`} value={`-${usd(p.totals.extraDisc)}`} />
            )}
            {p.totals.minimumAdj > 0 && <TotalRow label={t("minimum")} value={`+${usd(p.totals.minimumAdj)}`} />}
            {p.totals.tax > 0 && <TotalRow label={`${t("tax")} (${p.taxRate}%)`} value={usd(p.totals.tax)} />}
            <tr className="bg-brand text-white">
              <td className="px-3 py-2 text-[12pt] font-bold uppercase">{t("total")} (USD)</td>
              <td className="px-3 py-2 text-right text-[14pt] font-extrabold tabular-nums">{usd(p.totals.total)}</td>
            </tr>
          </tbody>
        </table>
      </div>

      {p.notes.trim() && (
        <div className="mt-5 break-inside-avoid rounded-lg border border-brand-300 p-3 text-[10pt]">
          <div className="mb-1 text-[8pt] font-bold uppercase tracking-wider text-brand-700">{t("notes")}</div>
          <div className="whitespace-pre-wrap">{p.notes}</div>
        </div>
      )}

      <div className="mt-6 break-inside-avoid border-t border-zinc-200 pt-3 text-[8.5pt] text-zinc-500">
        <p>{t("terms")}</p>
        <p className="mt-1">
          {t("serviceArea")}: {COMPANY.area}.
        </p>
        <p className="mt-3 text-center text-[11pt] font-semibold text-brand-700">{t("thanks")}</p>
      </div>
    </div>
  );
}

function TotalRow({ label, value }: { label: string; value: string }) {
  return (
    <tr className="border-b border-zinc-100">
      <td className="px-3 py-1.5">{label}</td>
      <td className="px-3 py-1.5 text-right tabular-nums">{value}</td>
    </tr>
  );
}
