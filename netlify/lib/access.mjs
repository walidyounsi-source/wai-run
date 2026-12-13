export async function token(secret, expiry) {
  const bytes = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(secret + ":" + expiry),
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
  const expected = await token(secret, cookie[1]);
  return expected === cookie[1] + "." + cookie[2];
}
