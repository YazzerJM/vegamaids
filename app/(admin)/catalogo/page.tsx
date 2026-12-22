import { Suspense } from "react";
import type { Metadata } from "next";
import { getCatalog } from "@/lib/data/catalog";
import PageLoading from "../PageLoading";
import CatalogPanel from "./CatalogPanel";

export const metadata: Metadata = { title: "Catálogo · Vega Maids" };

export default function CatalogPage() {
  return (
    <main className="mx-auto grid max-w-6xl gap-4 px-4 py-6">
      <h1 className="text-2xl font-bold tracking-wide uppercase">Catálogo y precios</h1>
      <Suspense fallback={<PageLoading />}>
        <CatalogData />
      </Suspense>
    </main>
  );
}

async function CatalogData() {
  const catalog = await getCatalog({ includeInactive: true });
  return <CatalogPanel catalog={catalog} />;
}
