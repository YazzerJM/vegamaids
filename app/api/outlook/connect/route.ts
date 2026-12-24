import { randomBytes } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { verifySession } from "@/lib/auth";
import { appUrl, authorizeUrl, outlookConfig, redirectUri, STATE_COOKIE } from "@/lib/email/outlook";

/** Inicia la conexión de la cuenta de Outlook (OAuth2). */
export async function GET(request: NextRequest) {
  await verifySession();
  if (!outlookConfig()) {
    return NextResponse.redirect(appUrl("/cotizaciones?outlook=config", request.nextUrl.origin));
  }
  const state = randomBytes(24).toString("base64url");
  const res = NextResponse.redirect(authorizeUrl(state, redirectUri(request.nextUrl.origin)));
  res.cookies.set(STATE_COOKIE, state, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/api/outlook",
    maxAge: 600,
  });
  return res;
}
