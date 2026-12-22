import { Suspense } from "react";
import QuoteBuilder from "./cotizador/QuoteBuilder";

export default function Home() {
  return (
    <Suspense
      fallback={<div className="flex min-h-screen items-center justify-center text-brand">Cargando cotizador…</div>}
    >
      <QuoteBuilder />
    </Suspense>
  );
}
