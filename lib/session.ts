// Firma y verificación de la cookie de sesión. Sin dependencias de Next,
// para poder usarse tanto en proxy.ts como en el servidor.
import { jwtVerify, SignJWT } from "jose";

export const SESSION_COOKIE = "vm_session";
export const SESSION_MAX_AGE = 60 * 60 * 24 * 30; // 30 días

function key() {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 16) throw new Error("SESSION_SECRET falta o es muy corto (mín. 16 caracteres)");
  return new TextEncoder().encode(secret);
}

export async function signSession() {
  return new SignJWT({ role: "admin" })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE}s`)
    .sign(key());
}

export async function isValidSession(token: string | undefined) {
  if (!token) return false;
  try {
    const { payload } = await jwtVerify(token, key(), { algorithms: ["HS256"] });
    return payload.role === "admin";
  } catch {
    return false;
  }
}
