import test from "node:test";
import assert from "node:assert/strict";
import handle from "../netlify/functions/services.mjs";
import { token } from "../netlify/lib/access.mjs";
import { listGarminActivities } from "../netlify/lib/garmin.mjs";

test("La vérification Garmin exige une session et garde les identifiants côté serveur", async (t) => {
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
  let fetchFails = false;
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
      assert.equal(options.redirect, "manual");
      if (fetchFails) throw new TypeError("fetch failed");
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
    process.env.GARMIN_API_KEY = "two\nlines";
    assert.deepEqual(
      await (await handle(request({ cookie }), context)).json(),
      {
        result: "invalid_format",
      },
    );
    assert.equal(calls, 0);

    process.env.GARMIN_API_KEY = key;
    for (status of [200, 201]) {
      const accepted = await handle(request({ cookie }), context);
      assert.equal(accepted.status, 200);
      assert.equal(accepted.headers.get("cache-control"), "no-store");
      assert.deepEqual(await accepted.json(), { result: "accepted" });
    }
    for (const [upstreamStatus, downstreamStatus, result] of [
      [302, 502, "upstream_error"],
      [401, 422, "rejected"],
      [403, 422, "access_denied"],
      [429, 429, "rate_limited"],
      [503, 502, "upstream_error"],
    ]) {
      status = upstreamStatus;
      const response = await handle(request({ cookie }), context);
      assert.equal(response.status, downstreamStatus);
      assert.deepEqual(await response.json(), {
        result,
        garminStatus: upstreamStatus,
      });
    }
    assert.equal(calls, 7);
    fetchFails = true;
    const network = await handle(request({ cookie }), context);
    assert.equal(network.status, 502);
    assert.deepEqual(await network.json(), { result: "network_error" });
    t.mock.method(AbortSignal, "timeout", () => AbortSignal.abort());
    const timeout = await handle(request({ cookie }), context);
    assert.equal(timeout.status, 504);
    assert.deepEqual(await timeout.json(), { result: "timeout" });
  } finally {
    globalThis.fetch = oldFetch;
    if (oldAccess === undefined) delete process.env.WAI_ACCESS;
    else process.env.WAI_ACCESS = oldAccess;
    if (oldKey === undefined) delete process.env.GARMIN_API_KEY;
    else process.env.GARMIN_API_KEY = oldKey;
  }
});

test("L’import Garmin ne transmet que les mesures de 30 activités récentes", async (t) => {
  const testKey = "fixture-key";
  const testToken = "fixture.access.token";
  const keyRequests = [];
  t.mock.method(globalThis, "fetch", async (target, options) => {
    const url = new URL(target);
    assert.equal(url.origin, "https://personal.connectapi.garmin.com");
    keyRequests.push(url.pathname);
    assert.equal(options.redirect, "manual");
    if (options.method === "POST") {
      assert.equal(options.headers.Authorization, "ApiKey " + testKey);
      return Response.json(
        { access_token: testToken, token_type: "Bearer" },
        { status: 201 },
      );
    }
    assert.equal(
      url.pathname,
      "/activitylist-service/activities/search/activities",
    );
    assert.equal(url.searchParams.get("start"), "0");
    assert.equal(url.searchParams.get("limit"), "30");
    assert.equal(options.headers.Authorization, "Bearer " + testToken);
    return Response.json([
      {
        activityId: 123,
        activityType: { typeKey: "trail_running" },
        startTimeGMT: "2025-01-02 23:30:00",
        startTimeLocal: "2025-01-03 00:30:00",
        duration: 1800,
        distance: 5120,
        averageHR: 145,
        maxHR: 171,
        elevationGain: 73,
        ownerFullName: "Synthetic name",
        startLatitude: 0,
        startLongitude: 0,
      },
      { activityId: 124 },
    ]);
  });
  const response = await listGarminActivities(testKey);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("cache-control"), "no-store");
  assert.deepEqual(await response.json(), {
    result: "activities",
    activities: [
      {
        garminId: "123",
        day: "2025-01-03",
        start: Date.parse("2025-01-02T23:30:00Z"),
        sport: "trail_running",
        km: 5.12,
        min: 30,
        hr: 145,
        maxHr: 171,
        ascent: 73,
        source: "Garmin Connect",
      },
    ],
    ignored: 1,
  });
  assert.equal(keyRequests.length, 2);
});
