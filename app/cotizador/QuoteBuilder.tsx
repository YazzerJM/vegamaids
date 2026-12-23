"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { FileDown, Info, Loader2, Mail, Minus, Plus, RotateCcw, Save, X } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { computeQuote, selectionFromLines, type CustomItem } from "@/lib/pricing";
import { fromKey, toKey } from "@/lib/dates";
import type { QuoteRecord } from "@/lib/data/quotes";
import { saveQuote, type SaveQuotePayload } from "@/app/(admin)/cotizaciones/actions";
import SendQuoteDialog from "@/app/(admin)/cotizaciones/SendQuoteDialog";
import { QUOTE_STATUSES, STATUS_LABEL, T, usd, type Catalog, type Lang, type QuoteStatus } from "./catalog";
import DatePicker, { formatDate } from "./DatePicker";
import QuotePrint from "./QuotePrint";

type Client = { name: string; address: string; phone: string; email: string; sqft: string };
type Selected = { id: string | null; name: string; value: number };

const emptyClient: Client = { name: "", address: "", phone: "", email: "", sqft: "" };
const pinkToggle =
  "rounded-full px-4 data-[state=on]:bg-primary data-[state=on]:text-primary-foreground hover:bg-accent hover:text-accent-foreground";

/** Estado inicial: vacío (nueva) o reconstruido desde una cotización guardada */
function initialState(catalog: Catalog, initial?: QuoteRecord) {
  const st = catalog.serviceTypes.find((s) => s.active) ?? catalog.serviceTypes[0];
  const fr = catalog.frequencies.find((f) => f.active) ?? catalog.frequencies[0];
  const lang = initial?.lang ?? catalog.settings.defaultLang;
  if (!initial) {
    return {
      lang,
      status: "DRAFT" as QuoteStatus,
      client: emptyClient,
      serviceDate: undefined as Date | undefined,
      service: { id: st?.id ?? null, name: st?.name[lang] ?? "", value: st?.multiplier ?? 1 },
      freq: { id: fr?.id ?? null, name: fr?.name[lang] ?? "", value: fr?.discount ?? 0 },
      qty: {} as Record<string, number>,
      prices: {} as Record<string, number>,
      custom: [] as CustomItem[],
      extraDiscount: 0,
      minimum: catalog.settings.minimum,
      taxRate: catalog.settings.taxRate,
      validDays: catalog.settings.validDays,
      notes: "",
      issued: new Date(),
    };
  }
  const { qty, prices, custom } = selectionFromLines(initial.lines, catalog.categories);
  return {
    lang,
    status: initial.status,
    client: initial.client,
    serviceDate: fromKey(initial.serviceDate),
    service: { id: initial.serviceTypeId, name: initial.serviceName, value: initial.multiplier },
    freq: { id: initial.frequencyId, name: initial.frequencyName, value: initial.freqPct },
    qty,
    prices,
    custom,
    extraDiscount: initial.extraDiscount,
    minimum: initial.minimum,
    taxRate: initial.taxRate,
    validDays: initial.validDays,
    notes: initial.notes,
    issued: new Date(initial.issuedAt),
  };
}

export default function QuoteBuilder({ catalog, initial }: { catalog: Catalog; initial?: QuoteRecord }) {
  const router = useRouter();
  const [init] = useState(() => initialState(catalog, initial));
  const [quoteId, setQuoteId] = useState<string | null>(initial?.id ?? null);
  const [number, setNumber] = useState<string | null>(initial?.number ?? null);
  const [lang, setLang] = useState<Lang>(init.lang);
  const [status, setStatus] = useState<QuoteStatus>(init.status);
  const [issued, setIssued] = useState(init.issued);
  const [client, setClient] = useState<Client>(init.client);
  const [serviceDate, setServiceDate] = useState<Date | undefined>(init.serviceDate);
  const [service, setService] = useState<Selected>(init.service);
  const [freq, setFreq] = useState<Selected>(init.freq);
  const [qty, setQty] = useState(init.qty);
  const [prices, setPrices] = useState(init.prices);
  const [custom, setCustom] = useState<CustomItem[]>(init.custom);
  const [extraDiscount, setExtraDiscount] = useState(init.extraDiscount);
  const [minimum, setMinimum] = useState(init.minimum);
  const [taxRate, setTaxRate] = useState(init.taxRate);
  const [validDays, setValidDays] = useState(init.validDays);
  const [notes, setNotes] = useState(init.notes);
  const [saving, startSaving] = useTransition();
  const [sendOpen, setSendOpen] = useState(false);

  const t = (k: keyof typeof T) => T[k][lang];

  // Items/tipos desactivados solo se muestran si esta cotización ya los usa
  const categories = useMemo(
    () =>
      catalog.categories
        .map((c) => ({ ...c, items: c.items.filter((i) => i.active || init.qty[i.id] > 0) }))
        .filter((c) => c.items.length > 0),
    [catalog, init],
  );
  const serviceTypes = catalog.serviceTypes.filter((s) => s.active || s.id === init.service.id);
  const frequencies = catalog.frequencies.filter((f) => f.active || f.id === init.freq.id);

  // El nombre se toma del catálogo (en el idioma actual) si el tipo aún existe
  const serviceName = catalog.serviceTypes.find((s) => s.id === service.id)?.name[lang] ?? service.name;
  const frequencyName = catalog.frequencies.find((f) => f.id === freq.id)?.name[lang] ?? freq.name;

  const payload: SaveQuotePayload = {
    lang,
    status,
    serviceTypeId: service.id,
    serviceName,
    multiplier: service.value,
    frequencyId: freq.id,
    frequencyName,
    freqPct: freq.value,
    qty,
    prices,
    custom,
    extraDiscount,
    minimum,
    taxRate,
    client,
    serviceDate: serviceDate ? toKey(serviceDate) : null,
    validDays,
    notes,
  };
  const payloadJson = JSON.stringify(payload);
  const [savedJson, setSavedJson] = useState(() => (initial ? payloadJson : ""));
  const dirty = payloadJson !== savedJson;

  const { lines, totals } = useMemo(() => computeQuote(payload, categories), [payloadJson, categories]); // eslint-disable-line react-hooks/exhaustive-deps

  const priceOf = (id: string, base: number) => prices[id] ?? base;
  const setItemQty = (id: string, q: number) =>
    setQty((prev) => ({ ...prev, [id]: Math.max(0, Math.min(99, q)) }));
  const setPrice = (id: string, value: number) => setPrices((p) => ({ ...p, [id]: value }));

  const validUntil = new Date(issued);
  validUntil.setDate(validUntil.getDate() + validDays);

  /** Guarda en la BD. Devuelve id y número de la cotización, o null si falló. */
  async function persist(): Promise<{ id: string; number: string } | null> {
    const res = await saveQuote(quoteId, payload);
    if (!res.ok) {
      toast.error(t("saveError"), { description: res.error });
      return null;
    }
    setSavedJson(payloadJson);
    setNumber(res.number);
    if (!quoteId) {
      setQuoteId(res.id);
      // Cambia la URL sin recargar el componente (se conserva el estado)
      window.history.replaceState(null, "", `/cotizaciones/${res.id}`);
    }
    return { id: res.id, number: res.number };
  }

  /** Antes de enviar por correo: guarda si hay cambios y devuelve el id. */
  async function idForEmail(): Promise<string | null> {
    if (quoteId && !dirty) return quoteId;
    return (await persist())?.id ?? null;
  }

  function markSent() {
    if (status !== "DRAFT") return;
    setStatus("SENT");
    setSavedJson(JSON.stringify({ ...payload, status: "SENT" }));
  }

  function handleSave() {
    startSaving(async () => {
      const res = await persist();
      if (res) toast.success(`${t("saved")}: ${res.number}`);
    });
  }

  function generatePdf() {
    startSaving(async () => {
      const n = dirty || !number ? (await persist())?.number : number;
      if (!n) return;
      // Espera a que el número nuevo se pinte en el documento de impresión
      await new Promise((r) => setTimeout(r, 60));
      const prevTitle = document.title;
      const who = client.name.trim().replace(/\s+/g, "-");
      // El título se usa como nombre de archivo sugerido al guardar el PDF.
      document.title = `${lang === "es" ? "Cotizacion" : "Estimate"}-${n}${who ? "-" + who : ""}`;
      toast.success(`${t("pdfReady")}: ${n}`, { description: t("pdfReadyDesc") });
      window.print();
      document.title = prevTitle;
    });
  }

  function resetQuote() {
    const fresh = initialState(catalog);
    setQuoteId(null);
    setNumber(null);
    setSavedJson("");
    setStatus("DRAFT");
    setClient(emptyClient);
    setServiceDate(undefined);
    setService(fresh.service);
    setFreq(fresh.freq);
    setQty({});
    setPrices({});
    setCustom([]);
    setExtraDiscount(0);
    setMinimum(fresh.minimum);
    setTaxRate(fresh.taxRate);
    setValidDays(fresh.validDays);
    setNotes("");
    setIssued(new Date());
    if (quoteId) router.push("/cotizaciones/nueva");
  }

  const updateCustom = (id: number, patch: Partial<CustomItem>) =>
    setCustom((list) => list.map((x) => (x.id === id ? { ...x, ...patch } : x)));

  return (
    <>
      <div className="text-foreground print:hidden">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 pt-6">
          <div>
            <h1 className="text-xl font-bold tracking-wide uppercase sm:text-2xl">
              {number ?? t("newQuoteLabel")}
            </h1>
            {dirty && <span className="text-xs text-muted-foreground">● {t("unsaved")}</span>}
          </div>
          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold">{t("pdfLang")}:</span>
            <ToggleGroup type="single" value={lang} onValueChange={(v) => v && setLang(v as Lang)}>
              <ToggleGroupItem value="es" className={cn(pinkToggle, "font-bold")}>ES</ToggleGroupItem>
              <ToggleGroupItem value="en" className={cn(pinkToggle, "font-bold")}>EN</ToggleGroupItem>
            </ToggleGroup>
          </div>
        </div>

        <main className="mx-auto grid max-w-6xl gap-6 px-4 py-6 lg:grid-cols-[1fr_360px]">
          <div className="space-y-6">
            {/* Cliente */}
            <Section title={t("client")} icon="👤">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field id="name" label={t("clientName")} value={client.name} onChange={(v) => setClient({ ...client, name: v })} />
                <Field id="phone" label={t("phone")} type="tel" value={client.phone} onChange={(v) => setClient({ ...client, phone: v })} />
                <Field id="address" label={t("address")} className="sm:col-span-2" value={client.address} onChange={(v) => setClient({ ...client, address: v })} />
                <Field id="email" label={t("email")} type="email" value={client.email} onChange={(v) => setClient({ ...client, email: v })} />
                <div className="grid grid-cols-2 gap-3">
                  <Field id="sqft" label={t("sqft")} type="number" value={client.sqft} onChange={(v) => setClient({ ...client, sqft: v })} />
                  <div className="grid gap-1.5">
                    <Label htmlFor="serviceDate">{t("serviceDate")}</Label>
                    <DatePicker id="serviceDate" value={serviceDate} onChange={setServiceDate} lang={lang} placeholder={t("pickDate")} />
                  </div>
                </div>
              </div>
            </Section>

            {/* Tipo y frecuencia */}
            <Section title={t("serviceType")} icon="🧽">
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {serviceTypes.map((s) => {
                  const selected = service.id === s.id;
                  // Si es el tipo guardado, se muestra el multiplicador con el que se cotizó
                  const mult = selected ? service.value : s.multiplier;
                  return (
                    <Button
                      key={s.id}
                      variant="outline"
                      onClick={() => setService({ id: s.id, name: s.name[lang], value: s.multiplier })}
                      aria-pressed={selected}
                      className={cn(
                        "h-auto flex-col items-start gap-0.5 rounded-xl border-2 p-3 text-left whitespace-normal",
                        selected ? "border-primary bg-accent hover:bg-accent" : "bg-card hover:border-brand-300",
                      )}
                    >
                      <span className="font-bold">{s.name[lang]}</span>
                      <span className="text-xs font-normal text-muted-foreground">{s.description[lang]}</span>
                      <Badge variant="secondary" className="mt-1">×{mult}</Badge>
                    </Button>
                  );
                })}
              </div>
              <p className="mt-2 flex items-center gap-1 text-xs text-muted-foreground">
                <Info className="size-3.5" /> {t("multiplierHint")}
              </p>
              <div className="mt-4">
                <Label className="mb-2">{t("frequency")}</Label>
                <ToggleGroup
                  type="single"
                  value={freq.id ?? ""}
                  onValueChange={(v) => {
                    const f = catalog.frequencies.find((x) => x.id === v);
                    if (f) setFreq({ id: f.id, name: f.name[lang], value: f.discount });
                  }}
                  className="flex-wrap"
                >
                  {frequencies.map((f) => {
                    const pct = freq.id === f.id ? freq.value : f.discount;
                    return (
                      <ToggleGroupItem key={f.id} value={f.id} className={cn(pinkToggle, "bg-muted font-semibold")}>
                        {f.name[lang]}
                        {pct > 0 && <span className="opacity-80">(-{pct}%)</span>}
                      </ToggleGroupItem>
                    );
                  })}
                </ToggleGroup>
              </div>
            </Section>

            <p className="px-1 text-xs text-muted-foreground">💡 {t("priceHint")}</p>

            {/* Categorías */}
            {categories.map((cat) => (
              <Section key={cat.id} title={cat.name[lang]} icon={cat.icon}>
                <div className="divide-y divide-border">
                  {cat.items.map((item) => {
                    const q = qty[item.id] ?? 0;
                    const base = priceOf(item.id, item.price);
                    const unit = base * (cat.scaled ? service.value : 1);
                    return (
                      <div
                        key={item.id}
                        className={cn(
                          "flex flex-wrap items-center gap-3 py-2",
                          q > 0 && "-mx-2 rounded-lg bg-accent/60 px-2",
                        )}
                      >
                        <div className="min-w-[150px] flex-1">
                          <div className="font-medium">{item.name[lang]}</div>
                          {item.unit?.[lang] && <div className="text-xs text-muted-foreground">{item.unit[lang]}</div>}
                        </div>
                        <PriceInput value={base} onChange={(v) => setPrice(item.id, v)} />
                        <Stepper value={q} onChange={(v) => setItemQty(item.id, v)} />
                        <div className="w-20 text-right font-semibold tabular-nums">
                          {q > 0 ? usd(unit * q) : <span className="text-muted-foreground/50">—</span>}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </Section>
            ))}

            {/* Personalizados */}
            <Section title={t("custom")} icon="📝">
              <div className="space-y-2">
                {custom.map((c) => (
                  <div key={c.id} className="flex flex-wrap items-center gap-2">
                    <Input
                      value={c.desc}
                      placeholder={t("customPlaceholder")}
                      onChange={(e) => updateCustom(c.id, { desc: e.target.value })}
                      className="min-w-[180px] flex-1"
                    />
                    <PriceInput value={c.price} onChange={(v) => updateCustom(c.id, { price: v })} />
                    <Stepper value={c.qty} onChange={(v) => updateCustom(c.id, { qty: Math.max(1, v) })} />
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => setCustom((list) => list.filter((x) => x.id !== c.id))}
                      className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                      aria-label="Eliminar"
                    >
                      <X />
                    </Button>
                  </div>
                ))}
                <Button
                  variant="outline"
                  onClick={() => setCustom((list) => [...list, { id: Date.now(), desc: "", qty: 1, price: 0 }])}
                  className="rounded-full border-2 border-dashed border-brand-300 font-semibold text-brand-700 hover:bg-accent"
                >
                  {t("addCustom")}
                </Button>
              </div>
            </Section>

            <Section title={t("notes")} icon="💬">
              <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} />
            </Section>
          </div>

          {/* Resumen */}
          <aside className="h-fit lg:sticky lg:top-4">
            <Card className="gap-0 py-0 shadow-md">
              <div className="bg-primary px-5 py-3 text-primary-foreground">
                <div className="text-xs tracking-wider uppercase opacity-80">{number ?? t("unsaved")}</div>
                <div className="text-lg font-bold">{t("summary")}</div>
              </div>
              <CardContent className="p-5">
                <div className="mb-3 flex items-center justify-between gap-2">
                  <Label>{t("status")}</Label>
                  <Select value={status} onValueChange={(v) => setStatus(v as QuoteStatus)}>
                    <SelectTrigger size="sm" className="w-40">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {QUOTE_STATUSES.map((s) => (
                        <SelectItem key={s} value={s}>
                          {STATUS_LABEL[s][lang]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="mb-3 flex flex-wrap gap-1.5">
                  <Badge variant="secondary">{serviceName}</Badge>
                  <Badge variant="outline">{frequencyName}</Badge>
                </div>
                {lines.length === 0 ? (
                  <p className="py-6 text-center text-sm text-muted-foreground">{t("noItems")}</p>
                ) : (
                  <ul className="max-h-72 space-y-1 overflow-auto pr-1 text-sm">
                    {lines.map((l) => (
                      <li key={l.key} className="flex justify-between gap-2">
                        <span>
                          {l.qty > 1 && <span className="text-muted-foreground">{l.qty}× </span>}
                          {l.name}
                        </span>
                        <span className="tabular-nums">{usd(l.amount)}</span>
                      </li>
                    ))}
                  </ul>
                )}

                <Separator className="my-3" />

                <div className="space-y-1.5 text-sm">
                  <Row label={t("subtotal")} value={usd(totals.subtotal)} />
                  {totals.freqDiscount > 0 && (
                    <Row label={`${t("freqDiscount")} (${freq.value}%)`} value={`-${usd(totals.freqDiscount)}`} accent />
                  )}
                  <SettingInput
                    label={`${t("extraDiscount")} %`}
                    value={extraDiscount}
                    max={100}
                    onChange={(v) => setExtraDiscount(Math.min(100, v))}
                  />
                  {totals.extraDisc > 0 && <Row label="" value={`-${usd(totals.extraDisc)}`} accent />}
                  <SettingInput label={`${t("minimumLabel")} $`} hint={t("minimumHint")} value={minimum} onChange={setMinimum} />
                  {totals.minimumAdj > 0 && <Row label={t("minimum")} value={`+${usd(totals.minimumAdj)}`} />}
                  <SettingInput label={`${t("tax")} %`} step={0.1} value={taxRate} onChange={setTaxRate} />
                  {totals.tax > 0 && <Row label="" value={`+${usd(totals.tax)}`} />}
                  <SettingInput label={t("validDays")} value={validDays} onChange={(v) => setValidDays(Math.max(1, v))} />
                </div>

                <div className="mt-4 flex items-end justify-between rounded-xl bg-accent px-4 py-3">
                  <span className="font-bold text-accent-foreground uppercase">{t("total")}</span>
                  <span className="text-3xl font-extrabold tabular-nums">{usd(totals.total)}</span>
                </div>
                <div className="mt-1 text-right text-xs text-muted-foreground">USD</div>

                <Button
                  size="lg"
                  variant="outline"
                  onClick={handleSave}
                  disabled={lines.length === 0 || saving || (!dirty && !!quoteId)}
                  className="mt-4 h-11 w-full rounded-full border-2 border-primary font-bold tracking-wide uppercase"
                >
                  {saving ? <Loader2 className="animate-spin" /> : <Save />} {saving ? t("saving") : t("save")}
                </Button>
                <Button
                  size="lg"
                  onClick={generatePdf}
                  disabled={lines.length === 0 || saving}
                  className="mt-2 h-12 w-full rounded-full font-bold tracking-wide uppercase shadow-md hover:bg-brand-700"
                >
                  <FileDown /> {t("pdf")}
                </Button>
                <Button
                  size="lg"
                  variant="secondary"
                  onClick={() => setSendOpen(true)}
                  disabled={lines.length === 0 || saving}
                  className="mt-2 h-11 w-full rounded-full font-bold tracking-wide uppercase"
                >
                  <Mail /> {t("sendEmail")}
                </Button>
                <Button variant="ghost" onClick={resetQuote} className="mt-2 w-full rounded-full text-muted-foreground">
                  <RotateCcw /> {t("reset")}
                </Button>
              </CardContent>
            </Card>
          </aside>
        </main>
      </div>

      <QuotePrint
        lang={lang}
        quoteNo={number ?? "—"}
        issued={issued}
        validUntil={validUntil}
        client={{ ...client, serviceDate: serviceDate ? formatDate(serviceDate, lang) : "" }}
        serviceName={serviceName}
        frequencyName={frequencyName}
        lines={lines}
        totals={totals}
        freqPct={freq.value}
        extraPct={extraDiscount}
        taxRate={taxRate}
        notes={notes}
      />
      <SendQuoteDialog
        open={sendOpen}
        onOpenChange={setSendOpen}
        number={number}
        defaultTo={client.email}
        resolveId={idForEmail}
        onSent={markSent}
      />
    </>
  );
}

function Section({ title, icon, children }: { title: string; icon: string; children: React.ReactNode }) {
  return (
    <Card className="gap-4 py-5 shadow-sm ring-0">
      <CardHeader className="px-5">
        <CardTitle className="flex items-center gap-2 text-lg font-bold tracking-wide uppercase">
          <span>{icon}</span>
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent className="px-5">{children}</CardContent>
    </Card>
  );
}

function Field({
  id,
  label,
  value,
  onChange,
  type = "text",
  className,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  className?: string;
}) {
  return (
    <div className={cn("grid gap-1.5", className)}>
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} type={type} value={value} onChange={(e) => onChange(e.target.value)} className="h-9" />
    </div>
  );
}

function PriceInput({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  return (
    <label className="flex items-center gap-1 text-sm text-muted-foreground">
      $
      <Input
        type="number"
        min={0}
        value={value}
        onChange={(e) => onChange(Math.max(0, Number(e.target.value) || 0))}
        className="w-20 text-right text-foreground"
      />
    </label>
  );
}

function Stepper({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  return (
    <div className="flex items-center rounded-full border bg-card">
      <Button variant="ghost" size="icon" className="rounded-full text-brand-700" onClick={() => onChange(value - 1)} aria-label="-">
        <Minus />
      </Button>
      <span className="w-7 text-center font-semibold tabular-nums">{value}</span>
      <Button variant="ghost" size="icon" className="rounded-full text-brand-700" onClick={() => onChange(value + 1)} aria-label="+">
        <Plus />
      </Button>
    </div>
  );
}

function SettingInput({
  label,
  value,
  onChange,
  hint,
  max,
  step = 1,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  hint?: string;
  max?: number;
  step?: number;
}) {
  return (
    <div className="flex items-center justify-between gap-2">
      <span className="flex items-center gap-1">
        {label}
        {hint && (
          <Tooltip>
            <TooltipTrigger asChild>
              <Info className="size-3.5 text-muted-foreground" />
            </TooltipTrigger>
            <TooltipContent className="max-w-56">{hint}</TooltipContent>
          </Tooltip>
        )}
      </span>
      <Input
        type="number"
        min={0}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Math.max(0, Number(e.target.value) || 0))}
        className="h-7 w-20 text-right"
      />
    </div>
  );
}

function Row({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className={cn("flex justify-between", accent && "text-green-700")}>
      <span>{label}</span>
      <span className="tabular-nums">{value}</span>
    </div>
  );
}
