import "server-only";
import { db } from "@/lib/db";

// OAuth2 con una cuenta personal de Microsoft (Outlook.com) para enviar por Microsoft Graph.
// Ver OUTLOOK_* en .env.example y los pasos de Azure en el README.

const AUTHORITY = "https://login.microsoftonline.com/consumers/oauth2/v2.0";
const SCOPES = "offline_access User.Read Mail.Send";

/** Cookie con el `state` anti-CSRF del flujo OAuth. */
export const STATE_COOKIE = "outlook_oauth_state";

export class MailNotConnectedError extends Error {
  constructor(message = "MAIL_NOT_CONNECTED") {
    super(message);
  }
}

export function outlookConfig() {
  const user = process.env.OUTLOOK_USER?.trim().toLowerCase();
  const clientId = process.env.OUTLOOK_CLIENT_ID?.trim();
  const clientSecret = process.env.OUTLOOK_CLIENT_SECRET?.trim();
  return user && clientId && clientSecret ? { user, clientId, clientSecret } : null;
}

function requireConfig() {
  const cfg = outlookConfig();
  if (!cfg) throw new MailNotConnectedError("MAIL_NOT_CONFIGURED");
  return cfg;
}

/** URL pública de la app (APP_URL si está detrás de un proxy, si no el origin de la petición). */
export function appUrl(path: string, requestOrigin: string) {
  const base = process.env.APP_URL?.trim().replace(/\/+$/, "") || requestOrigin;
  return new URL(path, `${base}/`);
}

/** Redirect URI de OAuth. */
export function redirectUri(requestOrigin: string) {
  return appUrl("/api/outlook/callback", requestOrigin).toString();
}

export function authorizeUrl(state: string, redirect: string) {
  const cfg = requireConfig();
  const url = new URL(`${AUTHORITY}/authorize`);
  url.search = new URLSearchParams({
    client_id: cfg.clientId,
    response_type: "code",
    redirect_uri: redirect,
    response_mode: "query",
    scope: SCOPES,
    state,
    login_hint: cfg.user,
    prompt: "select_account",
  }).toString();
  return url.toString();
}

type TokenResponse = { access_token: string; refresh_token?: string };

async function tokenRequest(params: Record<string, string>): Promise<TokenResponse> {
  const cfg = requireConfig();
  const res = await fetch(`${AUTHORITY}/token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ client_id: cfg.clientId, client_secret: cfg.clientSecret, scope: SCOPES, ...params }),
    cache: "no-store",
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = (data as { error?: string; error_description?: string });
    if (err.error === "invalid_grant") throw new MailNotConnectedError("MAIL_TOKEN_EXPIRED");
    throw new Error(`Microsoft token error: ${err.error ?? res.status} ${err.error_description ?? ""}`.trim());
  }
  return data as TokenResponse;
}

/** Intercambia el code del callback, comprueba que sea la cuenta de OUTLOOK_USER y guarda el refresh token. */
export async function connectWithCode(code: string, redirect: string) {
  const cfg = requireConfig();
  const tokens = await tokenRequest({ grant_type: "authorization_code", code, redirect_uri: redirect });
  if (!tokens.refresh_token) throw new Error("Microsoft no devolvió refresh token (falta offline_access).");

  const me = await fetch("https://graph.microsoft.com/v1.0/me", {
    headers: { Authorization: `Bearer ${tokens.access_token}` },
    cache: "no-store",
  }).then((r) => r.json() as Promise<{ mail?: string | null; userPrincipalName?: string }>);
  const email = (me.mail || me.userPrincipalName || "").toLowerCase();
  if (email !== cfg.user) return { ok: false as const, email };

  await db.mailAccount.upsert({
    where: { id: 1 },
    create: { id: 1, email, refreshToken: tokens.refresh_token },
    update: { email, refreshToken: tokens.refresh_token },
  });
  return { ok: true as const, email };
}

/** Devuelve un access token vigente y guarda el refresh token nuevo que entrega Microsoft. */
export async function getAccessToken() {
  const cfg = requireConfig();
  const account = await db.mailAccount.findUnique({ where: { id: 1 } });
  if (!account || account.email !== cfg.user) throw new MailNotConnectedError();
  try {
    const tokens = await tokenRequest({ grant_type: "refresh_token", refresh_token: account.refreshToken });
    if (tokens.refresh_token && tokens.refresh_token !== account.refreshToken) {
      await db.mailAccount.update({ where: { id: 1 }, data: { refreshToken: tokens.refresh_token } });
    }
    return tokens.access_token;
  } catch (e) {
    if (e instanceof MailNotConnectedError) await db.mailAccount.delete({ where: { id: 1 } }).catch(() => {});
    throw e;
  }
}
