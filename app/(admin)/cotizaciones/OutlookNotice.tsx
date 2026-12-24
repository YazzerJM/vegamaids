"use client";

import { useEffect } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";

const MESSAGES: Record<string, [ok: boolean, title: string, description?: string]> = {
  ok: [true, "Outlook conectado", "Ya puedes enviar cotizaciones por correo."],
  denied: [false, "Conexión cancelada", "No se aceptaron los permisos en Microsoft."],
  "wrong-account": [false, "Cuenta incorrecta", "Inicia sesión con la cuenta configurada en OUTLOOK_USER."],
  config: [false, "Falta configuración", "Define OUTLOOK_USER, OUTLOOK_CLIENT_ID y OUTLOOK_CLIENT_SECRET en .env."],
  error: [false, "No se pudo conectar Outlook", "Intenta de nuevo. Revisa el redirect URI y el secreto en Azure."],
};

/** Muestra el resultado de la conexión con Outlook (?outlook=…) y limpia la URL. */
export default function OutlookNotice() {
  const sp = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const result = sp.get("outlook");

  useEffect(() => {
    if (!result) return;
    const [ok, title, description] = MESSAGES[result] ?? MESSAGES.error;
    (ok ? toast.success : toast.error)(title, { description });
    const next = new URLSearchParams(sp);
    next.delete("outlook");
    router.replace(next.size ? `${pathname}?${next}` : pathname, { scroll: false });
  }, [result, sp, router, pathname]);

  return null;
}
