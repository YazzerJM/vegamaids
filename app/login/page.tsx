import { Suspense } from "react";
import type { Metadata } from "next";
import { Card, CardContent } from "@/components/ui/card";
import Logo from "@/app/cotizador/Logo";
import LoginForm from "./LoginForm";

export const metadata: Metadata = { title: "Entrar · Vega Maids" };

export default function LoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-brand-bg px-4">
      <Card className="w-full max-w-sm shadow-md">
        <CardContent className="grid gap-6 p-6">
          <Logo className="mx-auto h-24 w-auto" />
          <Suspense>
            <LoginForm />
          </Suspense>
        </CardContent>
      </Card>
    </main>
  );
}
