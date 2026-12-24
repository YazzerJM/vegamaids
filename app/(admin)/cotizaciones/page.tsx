import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { FilePlus2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { QUOTE_STATUSES, type QuoteStatus } from "@/app/cotizador/catalog";
import { listQuotes } from "@/lib/data/quotes";
import QuotesFilters from "./QuotesFilters";
import QuotesTable from "./QuotesTable";
import OutlookNotice from "./OutlookNotice";

export const metadata: Metadata = { title: "Cotizaciones · Vega Maids" };

export default function QuotesPage({ searchParams }: PageProps<"/cotizaciones">) {
  return (
    <main className="mx-auto grid max-w-6xl gap-4 px-4 py-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold tracking-wide uppercase">Cotizaciones</h1>
        <Button asChild className="rounded-full font-semibold">
          <Link href="/cotizaciones/nueva">
            <FilePlus2 /> Nueva cotización
          </Link>
        </Button>
      </div>
      <Suspense>
        <OutlookNotice />
      </Suspense>
      <Suspense fallback={<Skeleton className="h-9" />}>
        <QuotesFilters />
      </Suspense>
      <Suspense fallback={<Skeleton className="h-96" />}>
        <QuotesList searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function QuotesList({ searchParams }: { searchParams: PageProps<"/cotizaciones">["searchParams"] }) {
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q : undefined;
  const status = QUOTE_STATUSES.includes(sp.status as QuoteStatus) ? (sp.status as QuoteStatus) : undefined;
  const quotes = await listQuotes({ q, status });
  return <QuotesTable data={quotes} />;
}
