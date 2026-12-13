import { getStore } from "@netlify/blobs";

const windowMs = 5 * 60 * 1000;
const attemptLimit = 6;

export function shortAccessStore() {
  return getStore({ name: "wai-access", consistency: "strong" });
}

export async function reserveAttempt(store) {
  const now = Date.now();
  for (let retry = 0; retry < attemptLimit; retry++) {
    const previous = await store.getWithMetadata("attempts", { type: "json" });
    const active = previous?.data.until > now;
    const count = active ? previous.data.count : 0;
    if (count >= attemptLimit) {
      return Math.ceil((previous.data.until - now) / 1000);
    }

    const conditions = previous
      ? { onlyIfMatch: previous.etag }
      : { onlyIfNew: true };
    if (previous && !previous.etag) throw new Error("Missing attempt ETag");
    const updated = await store.setJSON(
      "attempts",
      {
        count: count + 1,
        until: active ? previous.data.until : now + windowMs,
      },
      conditions,
    );
    if (updated.modified) return 0;
  }
  return windowMs / 1000;
}

export async function shortAccessKey(store, code, initialize) {
  let secret = await store.get("server-key");
  if (!secret && initialize) {
    const candidate = Array.from(
      crypto.getRandomValues(new Uint8Array(32)),
      (byte) => byte.toString(16).padStart(2, "0"),
    ).join("");
    const result = await store.set("server-key", candidate, {
      onlyIfNew: true,
    });
    secret = result.modified ? candidate : await store.get("server-key");
  }
  if (!secret) return null;
  if (!/^[a-f0-9]{64}$/.test(secret)) throw new Error("Invalid server key");
  // Changing the access code revokes sessions issued with the previous code.
  return secret + ":" + code;
}
