import { Suspense } from "react";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import QuoteBuilder from "@/app/cotizador/QuoteBuilder";
import { getCatalog } from "@/lib/data/catalog";
import { getQuote } from "@/lib/data/quotes";
import PageLoading from "../../PageLoading";

export const metadata: Metadata = { title: "Cotización · Vega Maids" };

export default function EditQuotePage({ params }: PageProps<"/cotizaciones/[id]">) {
  return (
    <Suspense fallback={<PageLoading />}>
      <EditQuote params={params} />
    </Suspense>
  );
}

async function EditQuote({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [catalog, quote] = await Promise.all([getCatalog({ includeInactive: true }), getQuote(id)]);
  if (!quote) notFound();
  // key: si cambia la cotización, se reinicia el estado del cotizador
  return <QuoteBuilder key={quote.id} catalog={catalog} initial={quote} />;
}
