"use client";

import { use, useEffect, useMemo, useState } from "react";
import { browser } from "react-dom";
import {
  CATEGORIES,
  COMPANY,
  FREQUENCIES,
  SERVICE_TYPES,
  T,
  usd,
  type Lang,
} from "./catalog";
import QuotePrint, { type QuoteLine } from "./QuotePrint";
import Logo from "./Logo";

type CustomItem = { id: number; desc: string; qty: number; price: number };
type Settings = {
  prices: Record<string, number>;
  minimum: number;
  taxRate: number;
  validDays: number;
  lang: Lang;
};

const SETTINGS_KEY = "vegamaids-settings-v1";
const COUNTER_KEY = "vegamaids-quote-counter";

function loadSettings(): Settings {
  const defaults: Settings = { prices: {}, minimum: 120, taxRate: 0, validDays: 30, lang: "es" };
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    return raw ? { ...defaults, ...JSON.parse(raw) } : defaults;
  } catch {
    return defaults;
  }
}

function nextQuoteNumber() {
  const n = Number(localStorage.getItem(COUNTER_KEY) ?? "0") + 1;
  const d = new Date();
  const ymd = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
  return { label: `VM-${ymd}-${String(n).padStart(3, "0")}`, n };
}

const emptyClient = { name: "", address: "", phone: "", email: "", sqft: "", serviceDate: "" };

export default function QuoteBuilder() {
  use(browser("Prices and the quote counter are stored in localStorage."));

  const [settings, setSettings] = useState<Settings>(loadSettings);
  const [quote, setQuote] = useState(nextQuoteNumber);
  const [issued, setIssued] = useState(() => new Date());
  const [client, setClient] = useState(emptyClient);
  const [serviceType, setServiceType] = useState("standard");
  const [frequency, setFrequency] = useState("once");
  const [qty, setQty] = useState<Record<string, number>>({});
  const [custom, setCustom] = useState<CustomItem[]>([]);
  const [extraDiscount, setExtraDiscount] = useState(0);
  const [notes, setNotes] = useState("");

  const lang = settings.lang;
  const t = (k: keyof typeof T) => T[k][lang];

  useEffect(() => {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  }, [settings]);

  const priceOf = (id: string, base: number) => settings.prices[id] ?? base;
  const service = SERVICE_TYPES.find((s) => s.id === serviceType)!;
  const freq = FREQUENCIES.find((f) => f.id === frequency)!;

  const { lines, totals } = useMemo(() => {
    const lines: QuoteLine[] = [];
    for (const cat of CATEGORIES) {
      for (const item of cat.items) {
        const q = qty[item.id] ?? 0;
        if (q <= 0) continue;
        const unit = priceOf(item.id, item.price) * (cat.scaled ? service.multiplier : 1);
        lines.push({
          key: item.id,
          group: cat.name[lang],
          name: item.name[lang],
          unit: item.unit?.[lang],
          qty: q,
          price: unit,
          amount: unit * q,
        });
      }
    }
    for (const c of custom) {
      if (!c.desc.trim() && !c.price) continue;
      lines.push({
        key: `custom-${c.id}`,
        group: T.custom[lang],
        name: c.desc || "—",
        qty: c.qty,
        price: c.price,
        amount: c.qty * c.price,
      });
    }

    const subtotal = lines.reduce((s, l) => s + l.amount, 0);
    const freqDiscount = subtotal * (freq.discount / 100);
    const extraDisc = (subtotal - freqDiscount) * (extraDiscount / 100);
    const afterDiscounts = subtotal - freqDiscount - extraDisc;
    const minimumAdj =
      subtotal > 0 && afterDiscounts < settings.minimum ? settings.minimum - afterDiscounts : 0;
    const taxable = afterDiscounts + minimumAdj;
    const tax = taxable * (settings.taxRate / 100);
    return {
      lines,
      totals: { subtotal, freqDiscount, extraDisc, minimumAdj, tax, total: taxable + tax },
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [qty, custom, settings, service, freq, extraDiscount, lang]);

  const setItemQty = (id: string, q: number) =>
    setQty((prev) => ({ ...prev, [id]: Math.max(0, Math.min(99, q)) }));

  const setPrice = (id: string, value: number) =>
    setSettings((s) => ({ ...s, prices: { ...s.prices, [id]: value } }));

  const validUntil = new Date(issued);
  validUntil.setDate(validUntil.getDate() + settings.validDays);

  function generatePdf() {
    const prevTitle = document.title;
    const who = client.name.trim().replace(/\s+/g, "-");
    // El título se usa como nombre de archivo sugerido al guardar el PDF.
    document.title = `${lang === "es" ? "Cotizacion" : "Estimate"}-${quote.label}${who ? "-" + who : ""}`;
    localStorage.setItem(COUNTER_KEY, String(quote.n));
    window.print();
    document.title = prevTitle;
  }

  function resetQuote() {
    setClient(emptyClient);
    setQty({});
    setCustom([]);
    setExtraDiscount(0);
    setNotes("");
    setServiceType("standard");
    setFrequency("once");
    setQuote(nextQuoteNumber());
    setIssued(new Date());
  }

  return (
    <>
      <div className="no-print min-h-screen bg-[#fbf3f8] text-zinc-800">
        {/* Barra superior */}
        <div className="bg-brand text-white text-xs sm:text-sm px-4 py-2 text-center italic">
          ✔ 50 miles: {COMPANY.area} · 🏠 {COMPANY.city} · {COMPANY.phone}
        </div>

        <header className="bg-white shadow-sm">
          <div className="mx-auto max-w-6xl flex flex-wrap items-center justify-between gap-4 px-4 py-4">
            <Logo className="h-20 w-auto" />
            <h1 className="text-xl sm:text-2xl font-bold uppercase tracking-wide text-zinc-900">
              {t("appTitle")}
            </h1>
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold">{t("pdfLang")}:</span>
              {(["es", "en"] as Lang[]).map((l) => (
                <button
                  key={l}
                  onClick={() => setSettings((s) => ({ ...s, lang: l }))}
                  className={`rounded-full px-3 py-1 text-sm font-bold uppercase ${
                    lang === l ? "bg-brand text-white" : "bg-brand-50 text-brand-700"
                  }`}
                >
                  {l}
                </button>
              ))}
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-6xl grid gap-6 px-4 py-6 lg:grid-cols-[1fr_360px]">
          <div className="space-y-6">
            {/* Cliente */}
            <Card title={t("client")} icon="👤">
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label={t("clientName")} value={client.name} onChange={(v) => setClient({ ...client, name: v })} />
                <Field label={t("phone")} value={client.phone} onChange={(v) => setClient({ ...client, phone: v })} type="tel" />
                <Field label={t("address")} value={client.address} onChange={(v) => setClient({ ...client, address: v })} className="sm:col-span-2" />
                <Field label={t("email")} value={client.email} onChange={(v) => setClient({ ...client, email: v })} type="email" />
                <div className="grid grid-cols-2 gap-3">
                  <Field label={t("sqft")} value={client.sqft} onChange={(v) => setClient({ ...client, sqft: v })} type="number" />
                  <Field label={t("serviceDate")} value={client.serviceDate} onChange={(v) => setClient({ ...client, serviceDate: v })} type="date" />
                </div>
              </div>
            </Card>

            {/* Tipo y frecuencia */}
            <Card title={t("serviceType")} icon="🧽">
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {SERVICE_TYPES.map((s) => (
                  <button
                    key={s.id}
                    onClick={() => setServiceType(s.id)}
                    className={`rounded-xl border-2 p-3 text-left transition ${
                      serviceType === s.id
                        ? "border-brand bg-brand-50"
                        : "border-zinc-200 bg-white hover:border-brand-300"
                    }`}
                  >
                    <div className="font-bold">{s.name[lang]}</div>
                    <div className="text-xs text-zinc-500">{s.description[lang]}</div>
                    <div className="mt-1 text-xs font-semibold text-brand-700">×{s.multiplier}</div>
                  </button>
                ))}
              </div>
              <div className="mt-4">
                <div className="mb-2 text-sm font-semibold">{t("frequency")}</div>
                <div className="flex flex-wrap gap-2">
                  {FREQUENCIES.map((f) => (
                    <button
                      key={f.id}
                      onClick={() => setFrequency(f.id)}
                      className={`rounded-full px-4 py-2 text-sm font-semibold ${
                        frequency === f.id ? "bg-brand text-white" : "bg-zinc-100 hover:bg-brand-50"
                      }`}
                    >
                      {f.name[lang]}
                      {f.discount > 0 && <span className="ml-1 opacity-80">(-{f.discount}%)</span>}
                    </button>
                  ))}
                </div>
              </div>
            </Card>

            <p className="text-xs text-zinc-500 px-1">💡 {t("priceHint")}</p>

            {/* Categorías */}
            {CATEGORIES.map((cat) => (
              <Card key={cat.id} title={cat.name[lang]} icon={cat.icon}>
                <div className="divide-y divide-zinc-100">
                  {cat.items.map((item) => {
                    const q = qty[item.id] ?? 0;
                    const base = priceOf(item.id, item.price);
                    const unit = base * (cat.scaled ? service.multiplier : 1);
                    return (
                      <div
                        key={item.id}
                        className={`flex flex-wrap items-center gap-3 py-2 ${q > 0 ? "bg-brand-50/60 -mx-2 px-2 rounded-lg" : ""}`}
                      >
                        <div className="min-w-[150px] flex-1">
                          <div className="font-medium">{item.name[lang]}</div>
                          {item.unit && <div className="text-xs text-zinc-500">{item.unit[lang]}</div>}
                        </div>
                        <label className="flex items-center gap-1 text-sm text-zinc-500">
                          $
                          <input
                            type="number"
                            min={0}
                            step={1}
                            value={base}
                            onChange={(e) => setPrice(item.id, Number(e.target.value) || 0)}
                            className="w-16 rounded-md border border-zinc-200 px-2 py-1 text-right text-zinc-800 focus:border-brand focus:outline-none"
                          />
                        </label>
                        <Stepper value={q} onChange={(v) => setItemQty(item.id, v)} />
                        <div className="w-20 text-right font-semibold tabular-nums">
                          {q > 0 ? usd(unit * q) : <span className="text-zinc-300">—</span>}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </Card>
            ))}

            {/* Personalizados */}
            <Card title={t("custom")} icon="📝">
              <div className="space-y-2">
                {custom.map((c) => (
                  <div key={c.id} className="flex flex-wrap items-center gap-2">
                    <input
                      value={c.desc}
                      placeholder={t("customPlaceholder")}
                      onChange={(e) =>
                        setCustom((list) => list.map((x) => (x.id === c.id ? { ...x, desc: e.target.value } : x)))
                      }
                      className="min-w-[180px] flex-1 rounded-md border border-zinc-200 px-3 py-2 focus:border-brand focus:outline-none"
                    />
                    <label className="flex items-center gap-1 text-sm text-zinc-500">
                      $
                      <input
                        type="number"
                        min={0}
                        value={c.price}
                        onChange={(e) =>
                          setCustom((list) =>
                            list.map((x) => (x.id === c.id ? { ...x, price: Number(e.target.value) || 0 } : x)),
                          )
                        }
                        className="w-20 rounded-md border border-zinc-200 px-2 py-2 text-right text-zinc-800 focus:border-brand focus:outline-none"
                      />
                    </label>
                    <Stepper
                      value={c.qty}
                      onChange={(v) =>
                        setCustom((list) => list.map((x) => (x.id === c.id ? { ...x, qty: Math.max(1, v) } : x)))
                      }
                    />
                    <button
                      onClick={() => setCustom((list) => list.filter((x) => x.id !== c.id))}
                      className="rounded-md px-2 py-1 text-zinc-400 hover:bg-red-50 hover:text-red-600"
                      aria-label="Eliminar"
                    >
                      ✕
                    </button>
                  </div>
                ))}
                <button
                  onClick={() => setCustom((list) => [...list, { id: Date.now(), desc: "", qty: 1, price: 0 }])}
                  className="rounded-full border-2 border-dashed border-brand-300 px-4 py-2 text-sm font-semibold text-brand-700 hover:bg-brand-50"
                >
                  {t("addCustom")}
                </button>
              </div>
            </Card>

            <Card title={t("notes")} icon="💬">
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={3}
                className="w-full rounded-md border border-zinc-200 px-3 py-2 focus:border-brand focus:outline-none"
              />
            </Card>
          </div>

          {/* Resumen */}
          <aside className="lg:sticky lg:top-4 h-fit">
            <div className="rounded-2xl bg-white shadow-md overflow-hidden">
              <div className="bg-brand px-5 py-3 text-white">
                <div className="text-xs uppercase tracking-wider opacity-80">{quote.label}</div>
                <div className="text-lg font-bold">{t("summary")}</div>
              </div>
              <div className="p-5">
                <div className="mb-3 text-sm text-zinc-500">
                  {service.name[lang]} · {freq.name[lang]}
                </div>
                {lines.length === 0 ? (
                  <p className="py-6 text-center text-sm text-zinc-400">{t("noItems")}</p>
                ) : (
                  <ul className="max-h-72 space-y-1 overflow-auto pr-1 text-sm">
                    {lines.map((l) => (
                      <li key={l.key} className="flex justify-between gap-2">
                        <span>
                          {l.qty > 1 && <span className="text-zinc-400">{l.qty}× </span>}
                          {l.name}
                        </span>
                        <span className="tabular-nums">{usd(l.amount)}</span>
                      </li>
                    ))}
                  </ul>
                )}

                <div className="mt-4 space-y-1 border-t border-zinc-100 pt-3 text-sm">
                  <Row label={t("subtotal")} value={usd(totals.subtotal)} />
                  {totals.freqDiscount > 0 && (
                    <Row label={`${t("freqDiscount")} (${freq.discount}%)`} value={`-${usd(totals.freqDiscount)}`} accent />
                  )}
                  <div className="flex items-center justify-between gap-2">
                    <span>{t("extraDiscount")} %</span>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={extraDiscount}
                      onChange={(e) => setExtraDiscount(Math.min(100, Math.max(0, Number(e.target.value) || 0)))}
                      className="w-16 rounded-md border border-zinc-200 px-2 py-0.5 text-right focus:border-brand focus:outline-none"
                    />
                  </div>
                  {totals.extraDisc > 0 && <Row label="" value={`-${usd(totals.extraDisc)}`} accent />}
                  <div className="flex items-center justify-between gap-2">
                    <span>{t("minimumLabel")} $</span>
                    <input
                      type="number"
                      min={0}
                      value={settings.minimum}
                      onChange={(e) => setSettings((s) => ({ ...s, minimum: Number(e.target.value) || 0 }))}
                      className="w-16 rounded-md border border-zinc-200 px-2 py-0.5 text-right focus:border-brand focus:outline-none"
                    />
                  </div>
                  {totals.minimumAdj > 0 && <Row label={t("minimum")} value={`+${usd(totals.minimumAdj)}`} />}
                  <div className="flex items-center justify-between gap-2">
                    <span>{t("tax")} %</span>
                    <input
                      type="number"
                      min={0}
                      step={0.1}
                      value={settings.taxRate}
                      onChange={(e) => setSettings((s) => ({ ...s, taxRate: Number(e.target.value) || 0 }))}
                      className="w-16 rounded-md border border-zinc-200 px-2 py-0.5 text-right focus:border-brand focus:outline-none"
                    />
                  </div>
                  {totals.tax > 0 && <Row label="" value={`+${usd(totals.tax)}`} />}
                  <div className="flex items-center justify-between gap-2">
                    <span>{t("validDays")}</span>
                    <input
                      type="number"
                      min={1}
                      value={settings.validDays}
                      onChange={(e) => setSettings((s) => ({ ...s, validDays: Math.max(1, Number(e.target.value) || 1) }))}
                      className="w-16 rounded-md border border-zinc-200 px-2 py-0.5 text-right focus:border-brand focus:outline-none"
                    />
                  </div>
                </div>

                <div className="mt-4 flex items-end justify-between rounded-xl bg-brand-50 px-4 py-3">
                  <span className="font-bold uppercase text-brand-700">{t("total")}</span>
                  <span className="text-3xl font-extrabold tabular-nums text-zinc-900">{usd(totals.total)}</span>
                </div>
                <div className="mt-1 text-right text-xs text-zinc-400">USD</div>

                <button
                  onClick={generatePdf}
                  disabled={lines.length === 0}
                  className="mt-4 w-full rounded-full bg-brand px-6 py-3 font-bold uppercase tracking-wide text-white shadow-md transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {t("pdf")} »
                </button>
                <button
                  onClick={resetQuote}
                  className="mt-2 w-full rounded-full px-6 py-2 text-sm font-semibold text-zinc-500 hover:bg-zinc-100"
                >
                  {t("reset")}
                </button>
              </div>
            </div>
          </aside>
        </main>
      </div>

      <QuotePrint
        lang={lang}
        quoteNo={quote.label}
        issued={issued}
        validUntil={validUntil}
        client={client}
        serviceName={service.name[lang]}
        frequencyName={freq.name[lang]}
        lines={lines}
        totals={totals}
        freqPct={freq.discount}
        extraPct={extraDiscount}
        taxRate={settings.taxRate}
        notes={notes}
      />
    </>
  );
}

function Card({ title, icon, children }: { title: string; icon: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl bg-white p-5 shadow-sm">
      <h2 className="mb-4 flex items-center gap-2 text-lg font-bold uppercase tracking-wide text-zinc-900">
        <span>{icon}</span>
        {title}
      </h2>
      {children}
    </section>
  );
}

function Field({
  label,
  value,
  onChange,
  type = "text",
  className = "",
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  className?: string;
}) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-1 block text-sm font-semibold text-zinc-600">{label}</span>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-md border border-zinc-200 px-3 py-2 focus:border-brand focus:outline-none"
      />
    </label>
  );
}

function Stepper({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  return (
    <div className="flex items-center overflow-hidden rounded-full border border-zinc-200 bg-white">
      <button
        onClick={() => onChange(value - 1)}
        className="h-8 w-8 text-lg font-bold text-brand-700 hover:bg-brand-50"
        aria-label="-"
      >
        −
      </button>
      <span className="w-7 text-center font-semibold tabular-nums">{value}</span>
      <button
        onClick={() => onChange(value + 1)}
        className="h-8 w-8 text-lg font-bold text-brand-700 hover:bg-brand-50"
        aria-label="+"
      >
        +
      </button>
    </div>
  );
}

function Row({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className={`flex justify-between ${accent ? "text-green-700" : ""}`}>
      <span>{label}</span>
      <span className="tabular-nums">{value}</span>
    </div>
  );
}
