import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { io } from "next/cache";
import { CalendarClock, CheckCircle2, Clock, DollarSign, FileText, Percent, Receipt, TrendingUp } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { QUOTE_STATUSES, STATUS_LABEL, usd } from "@/app/cotizador/catalog";
import { getDashboard } from "@/lib/data/quotes";
import { fromKey, resolveRange } from "@/lib/dates";
import StatusBadge, { STATUS_STYLE } from "../cotizaciones/StatusBadge";
import DashboardFilters from "./DashboardFilters";
import RevenueChart from "./RevenueChart";

export const metadata: Metadata = { title: "Dashboard · Vega Maids" };

export default function DashboardPage({ searchParams }: PageProps<"/dashboard">) {
  return (
    <main className="mx-auto grid max-w-6xl gap-4 px-4 py-6">
      <h1 className="text-2xl font-bold tracking-wide uppercase">Dashboard</h1>
      <Suspense fallback={<Skeleton className="h-9 w-full max-w-xl" />}>
        <DashboardFilters />
      </Suspense>
      <Suspense fallback={<DashboardSkeleton />}>
        <DashboardContent searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

const param = (v: string | string[] | undefined) => (typeof v === "string" ? v : undefined);

async function DashboardContent({ searchParams }: { searchParams: PageProps<"/dashboard">["searchParams"] }) {
  const sp = await searchParams;
  await io(); // el rango depende de la fecha actual: se calcula en cada request
  const range = resolveRange(param(sp.range), param(sp.from), param(sp.to));
  const { kpis, byStatus, series, upcoming } = await getDashboard(range);

  return (
    <>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Kpi
          title="Ingresos"
          value={usd(kpis.revenue)}
          hint={`${kpis.revenueCount} aceptadas o pagadas`}
          icon={TrendingUp}
          highlight
        />
        <Kpi title="Cobrado" value={usd(kpis.collected)} hint="Cotizaciones pagadas" icon={CheckCircle2} />
        <Kpi title="Por cobrar" value={usd(kpis.pending)} hint="Aceptadas sin pagar" icon={Clock} />
        <Kpi title="Total cotizado" value={usd(kpis.quoted)} hint="Todas menos canceladas" icon={FileText} />
        <Kpi title="Cotizaciones" value={String(kpis.count)} hint="En el periodo" icon={Receipt} />
        <Kpi title="Ticket promedio" value={usd(kpis.avgTicket)} hint="Por servicio aceptado" icon={DollarSign} />
        <Kpi
          title="Tasa de aceptación"
          value={kpis.acceptanceRate === null ? "—" : `${Math.round(kpis.acceptanceRate * 100)}%`}
          hint="Aceptadas+pagadas / no borradores"
          icon={Percent}
        />
      </div>

      <Card className="shadow-sm">
        <CardHeader>
          <CardTitle className="text-lg font-bold">Ingresos vs. cotizado</CardTitle>
        </CardHeader>
        <CardContent>
          <RevenueChart data={series} bucket={range.bucket} />
        </CardContent>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="shadow-sm">
          <CardHeader>
            <CardTitle className="text-lg font-bold">Por estado</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="divide-y">
              {QUOTE_STATUSES.map((s) => {
                const row = byStatus.find((b) => b.status === s);
                return (
                  <li key={s} className="flex items-center justify-between gap-2 py-2 text-sm">
                    <Link href={`/cotizaciones?status=${s}`} className="hover:underline">
                      <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${STATUS_STYLE[s]}`}>
                        {STATUS_LABEL[s].es}
                      </span>
                    </Link>
                    <span className="text-muted-foreground">{row?.count ?? 0}</span>
                    <span className="w-28 text-right font-semibold tabular-nums">{usd(row?.total ?? 0)}</span>
                  </li>
                );
              })}
            </ul>
          </CardContent>
        </Card>

        <Card className="shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg font-bold">
              <CalendarClock className="size-5" /> Próximos servicios
            </CardTitle>
          </CardHeader>
          <CardContent>
            {upcoming.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">No hay servicios próximos.</p>
            ) : (
              <ul className="divide-y">
                {upcoming.map((q) => (
                  <li key={q.id}>
                    <Link
                      href={`/cotizaciones/${q.id}`}
                      className="flex items-center justify-between gap-3 py-2 text-sm hover:bg-accent/50"
                    >
                      <span className="w-20 shrink-0 font-semibold text-brand-700">
                        {fromKey(q.serviceDate)!.toLocaleDateString("es-MX", { day: "numeric", month: "short" })}
                      </span>
                      <span className="min-w-0 flex-1 truncate">
                        {q.clientName || "—"} <span className="text-muted-foreground">· {q.serviceName}</span>
                      </span>
                      <StatusBadge status={q.status} />
                      <span className="w-20 text-right font-semibold tabular-nums">{usd(q.total)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </>
  );
}

function Kpi({
  title,
  value,
  hint,
  icon: Icon,
  highlight,
}: {
  title: string;
  value: string;
  hint: string;
  icon: React.ComponentType<{ className?: string }>;
  highlight?: boolean;
}) {
  return (
    <Card className={highlight ? "gap-1 bg-primary py-4 text-primary-foreground shadow-md" : "gap-1 py-4 shadow-sm"}>
      <CardHeader className="flex flex-row items-center justify-between px-4">
        <CardTitle className="text-sm font-semibold">{title}</CardTitle>
        <Icon className="size-4 opacity-70" />
      </CardHeader>
      <CardContent className="px-4">
        <div className="text-2xl font-extrabold tabular-nums">{value}</div>
        <p className={highlight ? "text-xs opacity-80" : "text-xs text-muted-foreground"}>{hint}</p>
      </CardContent>
    </Card>
  );
}

function DashboardSkeleton() {
  return (
    <>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 7 }, (_, i) => (
          <Skeleton key={i} className="h-24" />
        ))}
      </div>
      <Skeleton className="h-96" />
    </>
  );
}
