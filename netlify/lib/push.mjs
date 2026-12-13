import { getStore } from "@netlify/blobs";
import { serverSecret } from "./access.mjs";
export function validReminder({ subscription, hour, days }) {
  try {
    const u = new URL(subscription.endpoint);
    return (
      u.origin === "https://web.push.apple.com" &&
      u.pathname.length > 1 &&
      !u.username &&
      !u.password &&
      !!subscription.keys.auth &&
      !!subscription.keys.p256dh &&
      Number.isInteger(hour) &&
      hour >= 0 &&
      hour <= 23 &&
      Array.isArray(days) &&
      days.length > 0 &&
      days.every((i) => Number.isInteger(i) && i >= 0 && i < 7)
    );
  } catch {
    return false;
  }
}
export async function store(value) {
  const db = getStore("wai-push");
  if (value === null) return db.delete("settings");
  const saved = value ? null : await db.get("settings", { type: "json" });
  if (!value && !saved) return;
  const secret = await serverSecret(process.env.WAI_ACCESS);
  if (!secret) throw new Error("Missing server key");
  const raw = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode("push:" + secret),
  );
  const key = await crypto.subtle.importKey("raw", raw, "AES-GCM", false, [
    "encrypt",
    "decrypt",
  ]);
  if (value) {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const body = await crypto.subtle.encrypt(
      { name: "AES-GCM", iv },
      key,
      new TextEncoder().encode(JSON.stringify(value)),
    );
    return db.setJSON("settings", {
      iv: [...iv],
      body: [...new Uint8Array(body)],
    });
  }
  return JSON.parse(
    new TextDecoder().decode(
      await crypto.subtle.decrypt(
        { name: "AES-GCM", iv: new Uint8Array(saved.iv) },
        key,
        new Uint8Array(saved.body),
      ),
    ),
  );
}
