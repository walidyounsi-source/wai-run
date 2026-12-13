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
export async function authorized(req, secret) {
  if (!secret || secret.length < 32) return false;
  const cookie = req.headers
    .get("cookie")
    ?.match(/(?:^|; *)__Host-wai=(\d{13})\.([a-f0-9]{64})(?:;|$)/);
  if (!cookie || Number(cookie[1]) <= Date.now()) return false;
  return crypto.subtle.verify(
    "HMAC",
    await signingKey(secret),
    new Uint8Array(cookie[2].match(/../g).map((x) => parseInt(x, 16))),
    new TextEncoder().encode(cookie[1]),
  );
}
