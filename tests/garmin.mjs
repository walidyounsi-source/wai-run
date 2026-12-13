import test from "node:test";
import assert from "node:assert/strict";
import handle from "../netlify/functions/services.mjs";
import { token } from "../netlify/lib/access.mjs";

test("La vérification Garmin exige une session et garde les identifiants côté serveur", async () => {
  const origin = "https://example.org";
  const url = origin + "/api/garmin-status";
  const sessionSecret = crypto.randomUUID();
  const key = "test-key-not-issued-by-garmin";
  const fakeToken = "test-token-not-issued-by-garmin";
  const cookie =
    "__Host-wai=" + (await token(sessionSecret, Date.now() + 60_000));
  const context = { params: { action: "garmin-status" } };
  const oldFetch = globalThis.fetch;
  const oldAccess = process.env.WAI_ACCESS;
  const oldKey = process.env.GARMIN_API_KEY;
  const request = (headers = {}) =>
    new Request(url, {
      method: "POST",
      headers: { origin, "Content-Type": "application/json", ...headers },
      body: "{}",
    });
  let calls = 0;
  let status = 200;
  try {
    process.env.WAI_ACCESS = sessionSecret;
    delete process.env.GARMIN_API_KEY;
    globalThis.fetch = async (target, options) => {
      calls++;
      assert.equal(
        target,
        "https://personal.connectapi.garmin.com/personalapitoken-service/personal-api/personal-api-key/token",
      );
      assert.equal(options.method, "POST");
      assert.equal(options.headers.Authorization, "ApiKey " + key);
      assert.equal(options.redirect, "error");
      return Response.json({ sample: fakeToken }, { status });
    };

    assert.equal((await handle(request(), context)).status, 403);
    assert.equal(
      (
        await handle(
          request({ cookie, origin: "https://other.example" }),
          context,
        )
      ).status,
      403,
    );
    assert.equal((await handle(request({ cookie }), context)).status, 503);
    assert.equal(calls, 0);

    process.env.GARMIN_API_KEY = key;
    const accepted = await handle(request({ cookie }), context);
    assert.equal(accepted.status, 200);
    assert.equal(accepted.headers.get("cache-control"), "no-store");
    assert.deepEqual(await accepted.json(), { result: "accepted" });
    for (const [upstreamStatus, downstreamStatus, result] of [
      [401, 422, "rejected"],
      [429, 429, "rate_limited"],
      [503, 502, "unavailable"],
    ]) {
      status = upstreamStatus;
      const response = await handle(request({ cookie }), context);
      assert.equal(response.status, downstreamStatus);
      assert.deepEqual(await response.json(), { result });
    }
    assert.equal(calls, 4);
  } finally {
    globalThis.fetch = oldFetch;
    if (oldAccess === undefined) delete process.env.WAI_ACCESS;
    else process.env.WAI_ACCESS = oldAccess;
    if (oldKey === undefined) delete process.env.GARMIN_API_KEY;
    else process.env.GARMIN_API_KEY = oldKey;
  }
});
