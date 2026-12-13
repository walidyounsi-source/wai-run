import test from "node:test";
import assert from "node:assert/strict";
import gate from "../netlify/edge-functions/private.js";
import { reserveAttempt } from "../netlify/lib/short-access.mjs";
import { authorized } from "../netlify/lib/access.mjs";

class MemoryStore {
  entries = new Map();
  revision = 0;

  async getWithMetadata(key) {
    return this.entries.get(key) ?? null;
  }

  async get(key) {
    return this.entries.get(key)?.data ?? null;
  }

  async set(key, data, { onlyIfMatch, onlyIfNew }) {
    const previous = this.entries.get(key);
    if (
      (onlyIfNew && previous) ||
      (onlyIfMatch && previous?.etag !== onlyIfMatch)
    ) {
      return { modified: false };
    }
    this.entries.set(key, { data, etag: String(++this.revision) });
    return { modified: true };
  }

  setJSON(...args) {
    return this.set(...args);
  }
}

test("Connexion avec six caractères et révocation après changement de code", async () => {
  const store = new MemoryStore();
  const url = "https://example.org/";
  let code = "7Pq3Mv";
  global.Netlify = { env: { get: () => code } };
  const post = (value) =>
    gate(
      new Request(url, {
        method: "POST",
        headers: { origin: new URL(url).origin },
        body: new URLSearchParams({ access: value }),
      }),
      {},
      () => store,
    );
  assert.equal((await post("wrong!")).status, 401);
  const response = await post(code);
  assert.equal(response.status, 303);
  assert.match(await store.get("server-key"), /^[a-f0-9]{64}$/);
  const cookie = response.headers.get("set-cookie").split(";")[0];
  assert.ok(!cookie.includes(code));
  const req = new Request(url + "index.html", { headers: { cookie } });
  assert.equal(await authorized(req, code, { store }), true);
  assert.equal(await gate(req, { next: () => "app" }, () => store), "app");
  code = "A8Q2Tm";
  assert.equal((await gate(req, {}, () => store)).status, 401);
  assert.equal((await post(code)).status, 303);
});

test("Les tentatives simultanées partagent une limite et l'accès reste fermé si le stockage échoue", async () => {
  const store = new MemoryStore();
  const results = await Promise.all(
    Array.from({ length: 10 }, () => reserveAttempt(store)),
  );
  assert.equal(results.filter((seconds) => seconds === 0).length, 6);
  global.Netlify = { env: { get: () => "7Pq3Mv" } };
  const request = () =>
    new Request("https://example.org/", {
      method: "POST",
      headers: { origin: "https://example.org" },
      body: new URLSearchParams({ access: "7Pq3Mv" }),
    });
  const limited = await gate(request(), {}, () => store);
  assert.equal(limited.status, 429);
  assert.ok(Number(limited.headers.get("retry-after")) > 0);
  const unavailable = await gate(request(), {}, () => {
    throw new Error("offline");
  });
  assert.equal(unavailable.status, 503);
  assert.equal(unavailable.headers.get("set-cookie"), null);
});
