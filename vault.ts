export async function derive(password: string, salt: Uint8Array<ArrayBuffer>) {
  const raw = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveKey"],
  );
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", hash: "SHA-256", salt, iterations: 600000 },
    raw,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}
export async function seal(
  data: unknown,
  key: CryptoKey,
  salt: Uint8Array<ArrayBuffer>,
) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const body = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    key,
    new TextEncoder().encode(JSON.stringify(data)),
  );
  return { salt, iv, body };
}
export async function open(
  record: Awaited<ReturnType<typeof seal>>,
  key: CryptoKey,
) {
  return JSON.parse(
    new TextDecoder().decode(
      await crypto.subtle.decrypt(
        { name: "AES-GCM", iv: record.iv },
        key,
        record.body,
      ),
    ),
  );
}
export function pace(km: number, min: number) {
  const s = Math.round((min * 60) / km);
  return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
}
