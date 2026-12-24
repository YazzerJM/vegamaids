"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { format } from "date-fns";
import { db } from "@/lib/db";
import { verifySession } from "@/lib/auth";
import { getCatalog } from "@/lib/data/catalog";
import { computeQuote, type CustomItem, type QuoteInput } from "@/lib/pricing";
import { fromKey, keyToDbDate } from "@/lib/dates";
import { int, num, oneOf, record, str } from "@/lib/validation";
import { QUOTE_STATUSES, type QuoteStatus } from "@/app/cotizador/catalog";
import { Prisma } from "@/lib/generated/prisma/client";
import { estimateFileName, getEstimate } from "@/lib/email/estimate";
import { renderEstimatePdf } from "@/lib/email/EstimatePdf";
import { buildEstimateEmail } from "@/lib/email/estimateEmail";
import { MailNotConnectedError, mailConfig, sendMail } from "@/lib/email/mailer";

export type SaveQuotePayload = QuoteInput & {
  status: QuoteStatus;
  client: { name: string; address: string; phone: string; email: string; sqft: string };
  serviceDate: string | null;
  validDays: number;
  notes: string;
};

export type SaveQuoteResult = { ok: true; id: string; number: string } | { ok: false; error: string };

function sanitize(p: SaveQuotePayload): SaveQuotePayload {
  const custom: CustomItem[] = (Array.isArray(p.custom) ? p.custom : []).slice(0, 100).map((c) => ({
    id: int(c?.id, { max: Number.MAX_SAFE_INTEGER }),
    desc: str(c?.desc, 200),
    qty: int(c?.qty, { min: 1, max: 999 }),
    price: num(c?.price),
  }));
  const serviceDate = str(p.serviceDate, 10);
  return {
    lang: oneOf(p.lang, ["es", "en"] as const, "es"),
    status: oneOf(p.status, QUOTE_STATUSES, "DRAFT"),
    serviceTypeId: p.serviceTypeId ? str(p.serviceTypeId, 50) : null,
    serviceName: str(p.serviceName, 120),
    multiplier: num(p.multiplier, { max: 100 }),
    frequencyId: p.frequencyId ? str(p.frequencyId, 50) : null,
    frequencyName: str(p.frequencyName, 120),
    freqPct: num(p.freqPct, { max: 100 }),
    qty: record(p.qty, (x) => int(x, { max: 99 })),
    prices: record(p.prices, (x) => num(x)),
    custom,
    extraDiscount: num(p.extraDiscount, { max: 100 }),
    minimum: num(p.minimum),
    taxRate: num(p.taxRate, { max: 100 }),
    client: {
      name: str(p.client?.name, 200),
      address: str(p.client?.address, 300),
      phone: str(p.client?.phone, 50),
      email: str(p.client?.email, 200),
      sqft: str(p.client?.sqft, 20),
    },
    serviceDate: fromKey(serviceDate) ? serviceDate : null,
    validDays: int(p.validDays, { min: 1, max: 3650 }),
    notes: str(p.notes, 5000),
  };
}

async function nextQuoteNumber() {
  const prefix = `VM-${format(new Date(), "yyyyMMdd")}-`;
  const last = await db.quote.findFirst({
    where: { number: { startsWith: prefix } },
    orderBy: { number: "desc" },
    select: { number: true },
  });
  const n = last ? Number(last.number.slice(prefix.length)) + 1 : 1;
  return `${prefix}${String(n).padStart(3, "0")}`;
}

/** Crea con el siguiente número; si otro proceso tomó el mismo número (P2002), reintenta. */
async function createWithNumber<T>(create: (number: string) => Promise<T>): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await create(await nextQuoteNumber());
    } catch (e) {
      if (attempt < 4 && e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") continue;
      throw e;
    }
  }
}

export async function saveQuote(id: string | null, raw: SaveQuotePayload): Promise<SaveQuoteResult> {
  await verifySession();
  const p = sanitize(raw);
  // Incluye inactivos: una cotización vieja puede usar items que ya se desactivaron.
  const catalog = await getCatalog({ includeInactive: true });
  const { lines, totals } = computeQuote(p, catalog.categories);
  if (lines.length === 0) return { ok: false, error: "La cotización no tiene conceptos." };

  // Evita referencias a tipos/frecuencias que ya no existan
  const serviceTypeId = catalog.serviceTypes.some((s) => s.id === p.serviceTypeId) ? p.serviceTypeId : null;
  const frequencyId = catalog.frequencies.some((f) => f.id === p.frequencyId) ? p.frequencyId : null;

  const data = {
    status: p.status,
    lang: p.lang,
    clientName: p.client.name,
    clientAddress: p.client.address,
    clientPhone: p.client.phone,
    clientEmail: p.client.email,
    sqft: p.client.sqft,
    serviceDate: p.serviceDate ? keyToDbDate(p.serviceDate) : null,
    serviceTypeId,
    serviceName: p.serviceName,
    multiplier: p.multiplier,
    frequencyId,
    frequencyName: p.frequencyName,
    freqPct: p.freqPct,
    extraDiscount: p.extraDiscount,
    minimum: p.minimum,
    taxRate: p.taxRate,
    validDays: p.validDays,
    notes: p.notes,
    ...totals,
  };
  const lineData = lines.map((l, i) => ({
    catalogItemId: l.catalogItemId,
    group: l.group,
    name: l.name,
    unit: l.unit ?? null,
    qty: l.qty,
    basePrice: l.basePrice,
    scaled: l.scaled,
    price: l.price,
    amount: l.amount,
    sortOrder: i,
  }));

  try {
    const saved = id
      ? await db.$transaction(async (tx) => {
          await tx.quoteLine.deleteMany({ where: { quoteId: id } });
          return tx.quote.update({ where: { id }, data: { ...data, lines: { create: lineData } } });
        })
      : await createWithNumber((number) =>
          db.quote.create({ data: { ...data, number, lines: { create: lineData } } }),
        );
    refresh();
    return { ok: true, id: saved.id, number: saved.number };
  } catch (e) {
    console.error("saveQuote", e);
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2025") {
      return { ok: false, error: "La cotización ya no existe." };
    }
    return { ok: false, error: "Error al guardar en la base de datos." };
  }
}

export async function updateQuoteStatus(id: string, status: QuoteStatus) {
  await verifySession();
  await db.quote.update({ where: { id: str(id, 50) }, data: { status: oneOf(status, QUOTE_STATUSES, "DRAFT") } });
  refresh();
}

export async function deleteQuote(id: string) {
  await verifySession();
  await db.quote.delete({ where: { id: str(id, 50) } });
  refresh();
}

export async function duplicateQuote(id: string) {
  await verifySession();
  const src = await db.quote.findUnique({ where: { id: str(id, 50) }, include: { lines: true } });
  if (!src) return;
  const copy = await createWithNumber((number) =>
    db.quote.create({
      data: {
        number,
        status: "DRAFT",
        lang: src.lang,
        clientName: src.clientName,
        clientAddress: src.clientAddress,
        clientPhone: src.clientPhone,
        clientEmail: src.clientEmail,
        sqft: src.sqft,
        serviceDate: src.serviceDate,
        serviceTypeId: src.serviceTypeId,
        serviceName: src.serviceName,
        multiplier: src.multiplier,
        frequencyId: src.frequencyId,
        frequencyName: src.frequencyName,
        freqPct: src.freqPct,
        extraDiscount: src.extraDiscount,
        minimum: src.minimum,
        taxRate: src.taxRate,
        validDays: src.validDays,
        notes: src.notes,
        subtotal: src.subtotal,
        freqDiscount: src.freqDiscount,
        extraDisc: src.extraDisc,
        minimumAdj: src.minimumAdj,
        tax: src.tax,
        total: src.total,
        lines: {
          create: src.lines.map((l) => ({
            catalogItemId: l.catalogItemId,
            group: l.group,
            name: l.name,
            unit: l.unit,
            qty: l.qty,
            basePrice: l.basePrice,
            scaled: l.scaled,
            price: l.price,
            amount: l.amount,
            sortOrder: l.sortOrder,
          })),
        },
      },
    }),
  );
  redirect(`/cotizaciones/${copy.id}`);
}

/** `connect: true` indica que hay que (re)conectar la cuenta de Outlook. */
export type SendQuoteEmailResult = { ok: true; to: string } | { ok: false; error: string; connect?: boolean };

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Envía la cotización por Outlook con el PDF adjunto (correo y PDF en inglés). */
export async function sendQuoteEmail(id: string, input: { to: string; message: string }): Promise<SendQuoteEmailResult> {
  await verifySession();
  const to = str(input?.to, 200).trim();
  const message = str(input?.message, 2000);
  if (!EMAIL_RE.test(to)) return { ok: false, error: "El correo del destinatario no es válido." };

  const cfg = mailConfig();
  if (!cfg) {
    return { ok: false, error: "Falta configurar OUTLOOK_USER, OUTLOOK_CLIENT_ID y OUTLOOK_CLIENT_SECRET en el archivo .env." };
  }

  const estimate = await getEstimate(str(id, 50));
  if (!estimate) return { ok: false, error: "La cotización ya no existe." };
  if (estimate.lines.length === 0) return { ok: false, error: "La cotización no tiene conceptos." };

  try {
    const pdf = await renderEstimatePdf(estimate);
    const mail = buildEstimateEmail(estimate, { message, from: cfg.user });
    await sendMail({
      to,
      ...mail,
      attachments: [{ filename: estimateFileName(estimate), content: pdf, contentType: "application/pdf" }],
    });
  } catch (e) {
    console.error("sendQuoteEmail", e);
    if (e instanceof MailNotConnectedError) {
      return { ok: false, connect: true, error: "Conecta la cuenta de Outlook para poder enviar correos." };
    }
    return { ok: false, error: "No se pudo enviar el correo. Intenta de nuevo." };
  }

  if (estimate.status === "DRAFT") {
    await db.quote.update({ where: { id: estimate.id }, data: { status: "SENT" } });
  }
  refresh();
  return { ok: true, to };
}
