import { Suspense } from "react";
import type { Metadata } from "next";
import QuoteBuilder from "@/app/cotizador/QuoteBuilder";
import { getCatalog } from "@/lib/data/catalog";
import PageLoading from "../../PageLoading";

export const metadata: Metadata = { title: "Nueva cotización · Vega Maids" };

export default function NewQuotePage() {
  return (
    <Suspense fallback={<PageLoading />}>
      <NewQuote />
    </Suspense>
  );
}

async function NewQuote() {
  const catalog = await getCatalog({ includeInactive: true });
  return <QuoteBuilder catalog={catalog} />;
}
