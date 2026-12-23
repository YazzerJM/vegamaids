import "server-only";
import { io } from "next/cache";
import { db } from "@/lib/db";
import { verifySession } from "@/lib/auth";
import { REVENUE_STATUSES, type Lang, type QuoteStatus } from "@/app/cotizador/catalog";
import {
  bucketKey,
  bucketKeys,
  dbDateToKey,
  fromKey,
  keyToDbDate,
  toKey,
  type DateKey,
  type ResolvedRange,
} from "@/lib/dates";
import { addDays, startOfDay } from "date-fns";
import type { Prisma } from "@/lib/generated/prisma/client";

// ───────────── Tipos serializables (se pasan a Client Components) ─────────────

export type QuoteLineRecord = {
  id: string;
  catalogItemId: string | null;
  group: string;
  name: string;
  unit: string | null;
  qty: number;
  basePrice: number;
  scaled: boolean;
  price: number;
  amount: number;
};

export type QuoteRecord = {
  id: string;
  number: string;
  status: QuoteStatus;
  lang: Lang;
  client: { name: string; address: string; phone: string; email: string; sqft: string };
  serviceDate: DateKey | null;
  serviceTypeId: string | null;
  serviceName: string;
  multiplier: number;
  frequencyId: string | null;
  frequencyName: string;
  freqPct: number;
  extraDiscount: number;
  minimum: number;
  taxRate: number;
  validDays: number;
  notes: string;
  issuedAt: string; // ISO
  lines: QuoteLineRecord[];
  total: number;
};

export type QuoteListItem = {
  id: string;
  number: string;
  status: QuoteStatus;
  clientName: string;
  clientPhone: string;
  clientEmail: string;
  serviceDate: DateKey | null;
  serviceName: string;
  total: number;
  createdAt: string; // ISO
};

// ───────────── Consultas ─────────────

export async function getQuote(id: string): Promise<QuoteRecord | null> {
  await verifySession();
  const q = await db.quote.findUnique({ where: { id }, include: { lines: { orderBy: { sortOrder: "asc" } } } });
  if (!q) return null;
  return {
    id: q.id,
    number: q.number,
    status: q.status,
    lang: q.lang === "en" ? "en" : "es",
    client: { name: q.clientName, address: q.clientAddress, phone: q.clientPhone, email: q.clientEmail, sqft: q.sqft },
    serviceDate: q.serviceDate ? dbDateToKey(q.serviceDate) : null,
    serviceTypeId: q.serviceTypeId,
    serviceName: q.serviceName,
    multiplier: Number(q.multiplier),
    frequencyId: q.frequencyId,
    frequencyName: q.frequencyName,
    freqPct: Number(q.freqPct),
    extraDiscount: Number(q.extraDiscount),
    minimum: Number(q.minimum),
    taxRate: Number(q.taxRate),
    validDays: q.validDays,
    notes: q.notes,
    issuedAt: q.issuedAt.toISOString(),
    total: Number(q.total),
    lines: q.lines.map((l) => ({
      id: l.id,
      catalogItemId: l.catalogItemId,
      group: l.group,
      name: l.name,
      unit: l.unit,
      qty: l.qty,
      basePrice: Number(l.basePrice),
      scaled: l.scaled,
      price: Number(l.price),
      amount: Number(l.amount),
    })),
  };
}

export async function listQuotes({ q, status }: { q?: string; status?: QuoteStatus }): Promise<QuoteListItem[]> {
  await verifySession();
  const where: Prisma.QuoteWhereInput = {};
  if (status) where.status = status;
  const term = q?.trim();
  if (term) {
    where.OR = [
      { clientName: { contains: term, mode: "insensitive" } },
      { number: { contains: term, mode: "insensitive" } },
      { clientPhone: { contains: term } },
      { clientAddress: { contains: term, mode: "insensitive" } },
    ];
  }
  const rows = await db.quote.findMany({
    where,
    orderBy: { createdAt: "desc" },
    take: 500,
    select: {
      id: true,
      number: true,
      status: true,
      clientName: true,
      clientPhone: true,
      clientEmail: true,
      serviceDate: true,
      serviceName: true,
      total: true,
      createdAt: true,
    },
  });
  return rows.map((r) => ({
    ...r,
    serviceDate: r.serviceDate ? dbDateToKey(r.serviceDate) : null,
    total: Number(r.total),
    createdAt: r.createdAt.toISOString(),
  }));
}

// ───────────── Dashboard ─────────────

export type DashboardData = {
  range: ResolvedRange;
  kpis: {
    revenue: number; // aceptadas + pagadas
    collected: number; // pagadas
    pending: number; // aceptadas (por cobrar)
    quoted: number; // todo excepto canceladas
    count: number;
    revenueCount: number;
    avgTicket: number;
    acceptanceRate: number | null; // (aceptadas+pagadas) / (no borradores)
  };
  byStatus: { status: QuoteStatus; count: number; total: number }[];
  series: { key: DateKey; revenue: number; quoted: number }[];
  upcoming: QuoteListItem[];
};

export async function getDashboard(range: ResolvedRange): Promise<DashboardData> {
  await verifySession();
  await io();
  const fromLocal = fromKey(range.from)!;
  const toLocalExclusive = addDays(fromKey(range.to)!, 1);

  // Fecha efectiva = fecha del servicio; si no tiene, la fecha de creación.
  const rows = await db.quote.findMany({
    where: {
      OR: [
        { serviceDate: { gte: keyToDbDate(range.from), lte: keyToDbDate(range.to) } },
        { serviceDate: null, createdAt: { gte: fromLocal, lt: toLocalExclusive } },
      ],
    },
    select: { status: true, total: true, serviceDate: true, createdAt: true },
  });

  const isRevenue = (s: QuoteStatus) => REVENUE_STATUSES.includes(s);
  const statusMap = new Map<QuoteStatus, { count: number; total: number }>();
  const buckets = new Map(bucketKeys(range).map((k) => [k, { revenue: 0, quoted: 0 }]));
  let revenue = 0,
    collected = 0,
    pending = 0,
    quoted = 0,
    revenueCount = 0,
    drafts = 0;

  for (const r of rows) {
    const total = Number(r.total);
    const s = statusMap.get(r.status) ?? { count: 0, total: 0 };
    s.count++;
    s.total += total;
    statusMap.set(r.status, s);
    if (r.status === "DRAFT") drafts++;

    const key = r.serviceDate ? dbDateToKey(r.serviceDate) : toKey(r.createdAt);
    const b = buckets.get(bucketKey(key, range.bucket));
    if (r.status !== "CANCELLED") {
      quoted += total;
      if (b) b.quoted += total;
    }
    if (isRevenue(r.status)) {
      revenue += total;
      revenueCount++;
      if (b) b.revenue += total;
      if (r.status === "PAID") collected += total;
      else pending += total;
    }
  }

  const decided = rows.length - drafts;
  const upcomingRows = await db.quote.findMany({
    where: {
      serviceDate: { gte: keyToDbDate(toKey(startOfDay(new Date()))) },
      status: { in: ["SENT", "ACCEPTED", "PAID"] },
    },
    orderBy: { serviceDate: "asc" },
    take: 6,
    select: {
      id: true,
      number: true,
      status: true,
      clientName: true,
      clientPhone: true,
      clientEmail: true,
      serviceDate: true,
      serviceName: true,
      total: true,
      createdAt: true,
    },
  });

  return {
    range,
    kpis: {
      revenue,
      collected,
      pending,
      quoted,
      count: rows.length,
      revenueCount,
      avgTicket: revenueCount ? revenue / revenueCount : 0,
      acceptanceRate: decided > 0 ? revenueCount / decided : null,
    },
    byStatus: [...statusMap.entries()].map(([status, v]) => ({ status, ...v })),
    series: [...buckets.entries()].map(([key, v]) => ({ key, ...v })),
    upcoming: upcomingRows.map((r) => ({
      ...r,
      serviceDate: r.serviceDate ? dbDateToKey(r.serviceDate) : null,
      total: Number(r.total),
      createdAt: r.createdAt.toISOString(),
    })),
  };
}
