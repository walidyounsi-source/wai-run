async function signingKey(secret) {
  return crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"],
  );
}
export async function token(secret, expiry) {
  const bytes = await crypto.subtle.sign(
    "HMAC",
    await signingKey(secret),
    new TextEncoder().encode(String(expiry)),
  );
  return (
    expiry +
    "." +
    Array.from(new Uint8Array(bytes), (b) =>
      b.toString(16).padStart(2, "0"),
    ).join("")
  );
}
export async function authorized(req, access, options) {
  const cookie = req.headers
    .get("cookie")
    ?.match(/(?:^|; *)__Host-wai=(\d{13})\.([a-f0-9]{64})(?:;|$)/);
  if (!cookie || Number(cookie[1]) <= Date.now()) return false;
  const secret = await serverSecret(access, options);
  if (!secret) return false;
  return crypto.subtle.verify(
    "HMAC",
    await signingKey(secret),
    new Uint8Array(cookie[2].match(/../g).map((x) => parseInt(x, 16))),
    new TextEncoder().encode(cookie[1]),
  );
}
import { shortAccessKey, shortAccessStore } from "./short-access.mjs";

export function accessMode(value) {
  if (value?.length >= 32) return "long";
  if (/^[A-Za-z0-9]{6}$/.test(value ?? "")) return "short";
  return null;
}

export async function serverSecret(access, { store, initialize = false } = {}) {
  const mode = accessMode(access);
  if (mode === "long") return access;
  if (mode === "short") {
    return shortAccessKey(store ?? shortAccessStore(), access, initialize);
  }
  return null;
}
