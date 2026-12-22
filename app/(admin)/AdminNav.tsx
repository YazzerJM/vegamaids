"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, FilePlus2, Files, LayoutDashboard } from "lucide-react";
import { cn } from "@/lib/utils";

const LINKS = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/cotizaciones", label: "Cotizaciones", icon: Files, exact: true },
  { href: "/cotizaciones/nueva", label: "Nueva", icon: FilePlus2 },
  { href: "/catalogo", label: "Catálogo", icon: BookOpen },
];

export default function AdminNav() {
  return <NavLinks pathname={usePathname()} />;
}

/** Con pathname = null (mientras se resuelve la URL) se muestran los links sin marcar el activo */
export function NavLinks({ pathname }: { pathname: string | null }) {
  return (
    <nav className="flex flex-wrap items-center gap-1">
      {LINKS.map(({ href, label, icon: Icon, exact }) => {
        const active = !pathname
          ? false
          : exact
          ? pathname === href || (pathname.startsWith(href + "/") && pathname !== "/cotizaciones/nueva")
          : pathname === href || pathname.startsWith(href + "/");
        return (
          <Link
            key={href}
            href={href}
            className={cn(
              "flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-semibold transition-colors",
              active ? "bg-primary text-primary-foreground" : "text-foreground/80 hover:bg-accent",
            )}
          >
            <Icon className="size-4" />
            <span className="hidden sm:inline">{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
