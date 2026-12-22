import { Suspense } from "react";
import Link from "next/link";
import { LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import Logo from "@/app/cotizador/Logo";
import { COMPANY } from "@/app/cotizador/catalog";
import { logout } from "@/app/login/actions";
import AdminNav, { NavLinks } from "./AdminNav";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-background">
      <div className="bg-primary px-4 py-2 text-center text-xs text-primary-foreground italic sm:text-sm print:hidden">
        ✔ 50 miles: {COMPANY.area} · 🏠 {COMPANY.city} · {COMPANY.phone}
      </div>
      <header className="bg-card shadow-sm print:hidden">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <Link href="/dashboard" aria-label="Inicio">
            <Logo className="h-14 w-auto" />
          </Link>
          <Suspense fallback={<NavLinks pathname={null} />}>
            <AdminNav />
          </Suspense>
          <form action={logout}>
            <Button type="submit" variant="ghost" size="sm" className="rounded-full text-muted-foreground">
              <LogOut /> <span className="hidden sm:inline">Salir</span>
            </Button>
          </form>
        </div>
      </header>
      {children}
    </div>
  );
}
