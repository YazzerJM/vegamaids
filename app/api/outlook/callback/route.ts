import { timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { verifySession } from "@/lib/auth";
import { appUrl, connectWithCode, redirectUri, STATE_COOKIE } from "@/lib/email/outlook";

function sameState(a: string | undefined, b: string | null) {
  if (!a || !b) return false;
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

/** Microsoft redirige aquí después de iniciar sesión y aceptar permisos. */
export async function GET(request: NextRequest) {
  await verifySession();
  const sp = request.nextUrl.searchParams;
  const back = (result: string) => {
    const res = NextResponse.redirect(appUrl(`/cotizaciones?outlook=${result}`, request.nextUrl.origin));
    res.cookies.delete({ name: STATE_COOKIE, path: "/api/outlook" });
    return res;
  };

  if (!sameState(request.cookies.get(STATE_COOKIE)?.value, sp.get("state"))) return back("error");
  const code = sp.get("code");
  if (!code) return back(sp.get("error") === "access_denied" ? "denied" : "error");

  try {
    const result = await connectWithCode(code, redirectUri(request.nextUrl.origin));
    return back(result.ok ? "ok" : "wrong-account");
  } catch (e) {
    console.error("outlook callback", e);
    return back("error");
  }
}
